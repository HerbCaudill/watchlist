import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { MemoryRouter, Outlet, Route, Routes } from "react-router"
import { describe, expect, it, vi } from "vitest"
import { movieFixture } from "@/lib/fixtures"
import type { MediaItem } from "@/types"
import { DetailPage } from "../DetailPage"

vi.mock("@/lib/fetchTmdbDetails", () => ({ fetchTmdbDetails: async () => movieFixture }))
vi.mock("@/lib/enrichMediaItem", () => ({ enrichMediaItem: async () => movieFixture }))

const detail = { pathname: "/movies/550", state: { item: movieFixture } }

describe("DetailPage", () => {
  it("looks up the individual scores of a title opened from the watchlist, which only keeps the average", async () => {
    const item = { ...movieFixture, ratings: {} }
    renderPage(["/movies/watchlist", { pathname: "/movies/550", state: { item } }])
    expect(await screen.findByText("RT Critics")).toBeInTheDocument()
    expect(screen.getByText("Metacritic")).toBeInTheDocument()
    expect(screen.getByText("IMDb")).toBeInTheDocument()
  })

  it("returns to the watchlist when opened from the watchlist", async () => {
    await openAndGoBack(["/movies/watchlist", detail])
    expect(screen.getByText("Watchlist tab")).toBeInTheDocument()
  })

  it("returns to Discover when opened from Discover", async () => {
    await openAndGoBack(["/movies/discover", detail])
    expect(screen.getByText("Discover tab")).toBeInTheDocument()
  })

  it("goes to the watchlist when opened directly", async () => {
    await openAndGoBack(["/movies/550"])
    expect(screen.getByText("Watchlist tab")).toBeInTheDocument()
  })

  it.each([
    { button: "Add to watchlist", saves: "add", args: [] },
    { button: "Mark watched", saves: "setWatched", args: [true] },
    { button: "Not interested", saves: "setNotInterested", args: [true] },
  ] as const)("saves and closes on “$button”", async ({ button, saves, args }) => {
    const watchlist = renderPage(["/movies/discover", detail], { isOnWatchlist: () => false })
    await userEvent.click(await screen.findByRole("button", { name: button }))
    expect(watchlist[saves]).toHaveBeenCalledWith(movieFixture, ...args)
    expect(screen.getByText("Discover tab")).toBeInTheDocument()
  })

  it.each([
    { button: "Watched", state: { watched: true } },
    { button: "Not interested", state: { watched: false, notInterested: true } },
  ])("stays open when “$button” is undone", async ({ button, state }) => {
    renderPage(["/movies/discover", detail], {
      isOnWatchlist: () => false,
      getItem: () => ({ byPerson: { me: state } }),
    })
    await userEvent.click(await screen.findByRole("button", { name: button }))
    expect(screen.queryByText("Discover tab")).not.toBeInTheDocument()
  })

  it("doesn't take changes until they can be saved", async () => {
    renderPage(["/movies/discover", detail], { isOnWatchlist: () => false, canSave: false })
    for (const name of ["Add to watchlist", "Mark watched", "Not interested"])
      expect(await screen.findByRole("button", { name })).toBeDisabled()
  })
})

/** Render the detail page at the end of a browsing history, then press Back. */
async function openAndGoBack(
  /** Pages visited, ending with the detail page. */
  history: History,
) {
  renderPage(history)
  await userEvent.click(await screen.findByRole("button", { name: "Back" }))
}

/** Render the detail page at the end of a browsing history, and return the watchlist it uses. */
function renderPage(
  /** Pages visited, ending with the detail page. */
  history: History,
  /** What's different about the watchlist, which otherwise has the title on it. */
  overrides: object = {},
) {
  const watchlist = {
    isOnWatchlist: () => true,
    getItem: () => undefined,
    currentPersonKey: "me",
    canSave: true,
    add: vi.fn(),
    remove: vi.fn(),
    setWatched: vi.fn(),
    setNotInterested: vi.fn(),
    ...overrides,
  }
  render(
    <MemoryRouter initialEntries={history}>
      <Routes>
        <Route path="/:mediaType" element={<Outlet context={{ watchlist }} />}>
          <Route path="watchlist" element="Watchlist tab" />
          <Route path="discover" element="Discover tab" />
          <Route path=":tmdbId" element={<DetailPage />} />
        </Route>
      </Routes>
    </MemoryRouter>,
  )
  return watchlist
}

/** Pages visited, oldest first. */
type History = (string | { pathname: string; state: { item: MediaItem } })[]
