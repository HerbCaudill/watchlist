# AGENTS.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What is this?

Watchlist is a local-first app for tracking movies and TV shows. It uses TMDB and OMDB APIs for
search and enrichment, `@herbcaudill/hsync` (automerge-repo v3, Keyhive, and Subduction) for
encrypted family sync and persistence, and Effect Schema for API data decoding and registry export.
The implementation plan is in `plans/001.initial.md`.

## Commands

```bash
pnpm dev                  # Dev server on port 5179 (auto-opens browser)
pnpm build                # TypeScript check + Vite production build
pnpm test                 # Vitest in watch mode
pnpm test run             # Vitest single run (no watch)
pnpm test:pw              # Playwright E2E tests (Chromium only)
pnpm test:pw:headed       # Playwright in headed browser
pnpm test:pw:ui           # Playwright UI mode
pnpm test:pw:pwa          # Build, then check app updates with a real service worker
pnpm test:all             # Full suite: typecheck + vitest + playwright
pnpm typecheck            # TypeScript type checking only
pnpm format               # oxfmt formatting
pnpm storybook            # Storybook dev server on port 6006
pnpm build:storybook      # Build static Storybook site
```

Run a single Vitest test: `pnpm test run src/lib/tests/foo.test.ts`

Run a single Playwright test: `pnpm test:pw e2e/foo.spec.ts`

## Tech stack

- **React 19** + **TypeScript** (strict mode) + **Vite 7**
- **Tailwind CSS v4** (CSS-first config in `src/index.css`, `@tailwindcss/vite` plugin)
- **Shadcn UI** (New York style) + **Radix UI** primitives + **Tabler icons**
- **IBM Plex** fonts (Sans, Serif, Mono)
- **PWA** via `vite-plugin-pwa` with auto-update service worker
- **Storybook 8** for component development and visual testing
- **Vitest** (jsdom) for unit tests, **Playwright** for E2E
- **React Router v7** for URL-based routing
- **Effect Schema v4** for API response decoding and hsync Registry JSON Schema export
- **`@herbcaudill/hsync`** for end-to-end encrypted family sync (`HsyncProvider` wraps `RouterProvider` in `main.tsx`)

## Path alias

`@/` maps to `./src/` — use `@/components/Foo` instead of relative paths.

## Architecture

The app follows a phased implementation plan:

1. **Presentational components** — Storybook-driven, each in `src/components/`
2. **Data layer** — Effect-returning API functions in `src/lib/` with typed `ApiError` failures, retry for transient network/5xx errors, and Effect Schema decoders in `src/schema/`
3. **API services** — Promise compatibility wrappers for TMDB search/detail/discover, OMDB enrichment, and trailer lookup in `src/lib/`
4. **hsync integration** — `WatchlistItem` Effect Schema (`audience: "family"` with per-person watched/rating state), `HsyncProvider`, `SyncDialog`, and one-time DXOS import (`scripts/importDxosWatchlist.ts`)
5. **Wire together** — Hooks (`useSearch`, `useWatchlist`) connecting data to UI

Key types are in `src/types.ts`. Fixtures for stories/tests go in `src/lib/fixtures.ts`.

### Routing

URL-based routing via React Router v7 (`src/main.tsx`). Routes:

```
/                         → redirect to /movies/watchlist
/:mediaType/discover      → discover view (DiscoverPage)
/:mediaType/watchlist     → watchlist filtered by media type (WatchlistPage)
/:mediaType/:tmdbId       → detail view for a specific item (DetailPage)
```

`mediaType` is `movies` or `tv` in the URL. The `Layout` component (`src/routes/Layout.tsx`)
renders the shared chrome (search, toggle, tabs) and derives `mediaType`/`activeTab` from the URL.
Search state (`useSearch`) lives in the Layout as ephemeral UI state. `DetailPage` accepts items
via router state (instant) or fetches from TMDB API (for direct URL access/deep links).

The page itself never scrolls. `AppShell` keeps the search area and tabs in place and scrolls its content area, and `useScrollMemory` restores that area's position when going back.

### Ratings

OMDB ratings are looked up by the IMDb ID that TMDB gives for a title, never by title and year, because OMDB's title search often returns a namesake. A title without an IMDb ID gets no OMDB ratings.

A title's score is the average of Rotten Tomatoes critics, Metacritic, and IMDb. TMDB's own user rating isn't used, because it put a lot of bad titles at the top of Discover. If only one of them has a score, it's averaged with a typical score of 70, so that a few lukewarm reviews can't put a title at the top of Discover. Scores are recalculated when a title is read from the cache, so changing the formula only needs a new `DISCOVER_LIST_CACHE_VERSION`, not new OMDB requests. Scores saved in the watchlist stay as they were when the title was added.

### Watched and rejected titles, and Discover

The `watchlist.items` collection also keeps titles someone has watched, rated, or rejected that aren't on the watchlist, marked `onWatchlist: false`. Taking a title off the watchlist keeps its record if anyone has done any of those. Rejecting a title (`notInterested`) only hides it from that person's Discover. Use `useWatchlist`'s `items` for the watchlist and `watchedIds` and `notInterestedIds` for what the current person has watched or rejected.

Discover takes TMDB's 200 most popular titles from the past 12 months, ranks them by score, and leaves out anything on the watchlist, or watched or rejected by the current person. Each new title costs one OMDB request, and OMDB's free plan allows 1,000 a day, so titles are cached for 30 days and the ranked list for one. When a title's lookup fails, usually because that limit ran out, its last known ratings are used. A title that has none is left out, and looked up again on the next load.

Discover shows the last list it had right away, however old, and replaces it once a new one is ready. A list with failed lookups is saved too, but already expired, so it's shown next time while the missing titles are looked up. `useTitleInfo` does the same with each title's genres and services, so that filters don't have to wait either.

### Filters and streaming services

Both tabs show their titles in a `FilteredGrid`, which filters by genre and streaming service, sorts, and remembers the choices on the device. Every genre starts out checked, and unchecking one hides all titles that have it, even under other genres. Services start out unchecked, and checking several shows titles on any of them. The controls belong to the grid but appear in the header above the card: `AppShell` has an empty slot there, and the grid renders into it with a portal. `useTitleInfo` looks up what that needs – genres, popularity, release date, and streaming services – with one TMDB request per title, so none of it is stored in hsync. It's cached for a day, apart from the 30-day media item cache, because titles come and go from streaming services.

The family's services and country (Spain) are in `src/lib/constants.ts`. The streaming data is JustWatch's, by way of TMDB. TMDB asks apps to credit JustWatch, but Herb chose to leave the credit out because this app is only for personal use.

### The detail page

`useTitleDetails` looks up what only the detail page shows: length or number of seasons, directors or creators, and the main cast. It's separate from `useTitleInfo` because credits are large and the grids look up 200 titles at once. A show's cast comes from TMDB's `aggregate_credits`, since plain `credits` only cover the latest season, and only seasons that have started are counted.

### Invitations

`SyncDialog` shows an invitation link as a QR code and can scan one with the camera (the `qr` package does both). An iPhone's home screen app and Safari keep separate data, so each is its own device. Scanning with the Camera app enrolls Safari; the installed app has to use its own scanner. hsync keeps links under 450 characters so the code stays easy to scan.

### App updates

`UpdateNotice` installs new versions when nobody is using the page: while it's hidden, or as it starts or returns after a long absence. Because that reloads the page, anything a reload would lose must call `useHoldUpdates` or add to `updateHolds`. Starting up, adding a device, and saving a change all do. `pnpm test:pw:pwa` checks updates with a real service worker.

A device can still run an older version for a while. hsync lets it open the watchlist as long as newer versions only add optional fields to `WatchlistItem`.

### The `watchlist` command

`bin/watchlist.mjs` lets agents read and change the watchlist from a machine enrolled with `hsync join`, through that machine's hsync peer. Vite runs it from source, so it uses the same `.env` and needs no build, but it does need hsync's `dist` to be built. Its code is in `src/cli/`, which has its own `tsconfig.cli.json` because it runs in Node, and `src/cli/help.txt` documents it.

The rules for changing saved titles are in `createWatchlistActions`, which the app and the command share. Put new rules there, not in `useWatchlist` or the command.

The command is installed by the dotfiles repository, whose `watchlist` skill tells agents how to use it. Update the skill when the command changes.

## Environment variables

API keys are loaded via Vite's `import.meta.env`:

- `VITE_TMDB_API_KEY` — The Movie Database API key
- `VITE_OMDB_API_KEY` — Open Movie Database API key
- `VITE_HSYNC_SERVER_URL` — Optional Subduction sync server WebSocket URL (e.g. `ws://127.0.0.1:8080` or `wss://sync.herbcaudill.com`)
- `VITE_HSYNC_SERVER_KEY` — Optional 32-byte verifying key of the Subduction sync server

## Deployment

Pushing to `main` deploys to https://watchlist.herbcaudill.com through Vercel. `@herbcaudill/hsync` is linked from the sibling `../hsync` folder, so the `installCommand` in `vercel.json` clones and builds hsync's `main` branch there first. Push hsync changes before the watchlist changes that need them. A change pushed only to hsync doesn't redeploy watchlist.

## Known issues

- **Effect version pinned to 3.14.21**: The `effect` dependency is pinned to match `@dxos/echo`'s
  exact version. A version mismatch causes `[TypeId]` unique symbol conflicts that break type
  compatibility between DXOS schema types and Effect Schema types in `tsc -b` composite builds.
  When upgrading DXOS, check `node_modules/@dxos/echo/package.json` for its `effect` version and
  keep the project's `effect` dependency in sync.
- **DXOS object creation**: Use `Obj.make()` from `@dxos/echo` (not `live()` from
  `@dxos/react-client/echo`) to create typed ECHO objects. `Obj.make` properly omits the `[KindId]`
  symbol from creation props; `live()` uses a different `CreationProps` type that doesn't.
- **DXOS shell + React 19**: `@dxos/shell@0.8.3` bundles React 18 jsx-runtime that references
  `ReactCurrentDispatcher`, removed in React 19. The `shell` prop on `ClientProvider` is omitted
  in `main.tsx` until DXOS is upgraded to a React 19-compatible version.
- **DXOS React 18 dep**: `@dxos/echo-signals` depends on `react@18.2.0` directly. The Vite config
  uses `resolve.alias` to force all imports to the project's React 19 to avoid dual instances.
- **Rollup TDZ bug with DXOS SpaceProxy**: Rollup places `let _inspectCustom` declarations after
  the class body that uses them as computed property keys, causing a temporal dead zone error in
  production builds. The `fixRollupTdzPlugin()` in `vite.config.ts` patches these declarations
  from `let` to `var` in the generated output (both main bundle and worker). This is needed until
  Rollup fixes the variable ordering for class computed property keys.

## oxfmt config

No semicolons, double quotes, trailing commas, 100 char width, Tailwind class sorting.

## Landing the Plane (Session Completion)

**When ending a work session**, you MUST complete ALL steps below. Work is NOT complete until `git push` succeeds.

**MANDATORY WORKFLOW:**

1. **File issues for remaining work** - Create issues for anything that needs follow-up
2. **Run quality gates** (if code changed) - Tests, linters, builds
3. **Update issue status** - Close finished work, update in-progress items
4. **PUSH TO REMOTE** - This is MANDATORY:
   ```bash
   git pull --rebase
   bd sync
   git push
   git status  # MUST show "up to date with origin"
   ```
5. **Clean up** - Clear stashes, prune remote branches
6. **Verify** - All changes committed AND pushed
7. **Hand off** - Provide context for next session

**CRITICAL RULES:**

- Work is NOT complete until `git push` succeeds
- NEVER stop before pushing - that leaves work stranded locally
- NEVER say "ready to push when you are" - YOU must push
- If push fails, resolve and retry until it succeeds
