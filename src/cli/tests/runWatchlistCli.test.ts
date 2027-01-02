import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { runWatchlistCli } from "@/cli/runWatchlistCli"
import type { WatchlistCliContext } from "@/cli/types"
import { movieFixture, tvShowFixture } from "@/lib/fixtures"
import type { WatchlistItem } from "@/schema/WatchlistItem"

const MOVIE = movieFixture.id
const SHOW = tvShowFixture.id

describe("runWatchlistCli", () => {
  let store: Map<string, WatchlistItem>
  let context: WatchlistCliContext

  beforeEach(() => {
    vi.useFakeTimers()
    store = new Map()
    context = {
      collection: {
        list: async () => [...store].map(([id, data]) => ({ id, data })),
        get: async id => store.get(id),
        set: async (id, data) => void store.set(id, data),
        patch: async (id, partial) => void store.set(id, { ...store.get(id)!, ...partial }),
        delete: async id => store.delete(id),
      },
      personKey: "herb",
      search: async (_query, mediaType) => [mediaType === "movie" ? movieFixture : tvShowFixture],
      lookUp: async (mediaType, tmdbId) => {
        const title = [movieFixture, tvShowFixture].find(item => item.tmdbId === tmdbId)
        if (title?.mediaType !== mediaType) throw new Error("HTTP 404")
        return title
      },
      getScores: async () =>
        new Map([
          [MOVIE, 91],
          [SHOW, null],
        ]),
    }
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  /** Run a command given as one string, a second after the one before. */
  const run = (command: string) => {
    vi.advanceTimersByTime(1000)
    return runWatchlistCli(command.split(" "), context)
  }

  it("adds titles and lists what's on the watchlist, newest first", async () => {
    await run(`add ${MOVIE}`)
    await run(`add ${SHOW}`)

    expect(await run("list")).toMatchObject([{ id: SHOW }, { id: MOVIE }])
    expect(await run("list --type tv")).toMatchObject([{ id: SHOW, title: tvShowFixture.title }])
  })

  it("lists only titles a person hasn't watched", async () => {
    await run(`add ${MOVIE}`)
    await run(`add ${SHOW}`)
    await run(`watched ${MOVIE} --person Lynne`)
    await run(`add ${MOVIE}`)

    expect(await run("list --unwatched --person lynne")).toMatchObject([{ id: SHOW }])
    expect(await run("list --unwatched")).toHaveLength(2)
  })

  it("marks a title unwatched for one person without touching the other's state", async () => {
    await run(`add ${MOVIE}`)
    await run(`watched ${MOVIE} --person lynne`)
    await run(`watched ${MOVIE}`)
    await run(`unwatched ${MOVIE}`)

    expect(store.get(MOVIE)?.byPerson).toMatchObject({
      herb: { watched: false },
      lynne: { watched: true },
    })
  })

  it("takes a watched title off the watchlist but remembers it", async () => {
    await run(`add ${MOVIE}`)
    await run(`watched ${MOVIE}`)

    expect(await run("list")).toEqual([])
    expect(await run("list --all")).toMatchObject([{ id: MOVIE, onWatchlist: false }])
  })

  it("marks a title watched that was never on the watchlist, and undoes it", async () => {
    await run(`watched ${MOVIE}`)
    expect(await run("list --all")).toMatchObject([{ id: MOVIE, onWatchlist: false }])

    await run(`unwatched ${MOVIE}`)
    expect(await run("list --all")).toEqual([])
  })

  it("searches one or both media types, saying which titles are already saved", async () => {
    await run(`add ${MOVIE}`)

    expect(await run("search something good")).toMatchObject([
      { id: MOVIE, onWatchlist: true },
      { id: SHOW, onWatchlist: false },
    ])
    expect(await run("search something --type tv")).toMatchObject([{ id: SHOW }])
  })

  it("updates saved scores, keeping the old one when there's no new one", async () => {
    await run(`add ${MOVIE}`)
    await run(`watched ${MOVIE}`)
    await run(`add ${SHOW}`)
    const before = { movie: store.get(MOVIE)!, show: store.get(SHOW)! }

    expect(await run("rescore")).toEqual([
      { id: MOVIE, title: movieFixture.title, from: before.movie.normalizedScore, to: 91 },
    ])
    expect(store.get(MOVIE)).toEqual({ ...before.movie, normalizedScore: 91 })
    expect(store.get(SHOW)).toEqual(before.show)

    expect(await run("rescore")).toEqual([])
  })

  it.each([
    ["frobnicate", /Unknown command/],
    ["add Arrival", /movie-329865/],
    ["add movie-999999999", /404/],
    [`remove ${MOVIE}`, /isn't on the watchlist/],
    ["list --type film", /movie or tv/],
    ["list --persno lynne", /persno/],
  ])("rejects `%s`", async (command, message) => {
    await expect(run(command)).rejects.toThrow(message)
    expect(store.size).toBe(0)
  })
})
