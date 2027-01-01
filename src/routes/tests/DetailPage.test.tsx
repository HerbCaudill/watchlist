import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { MemoryRouter, Outlet, Route, Routes } from "react-router"
import { describe, expect, it, vi } from "vitest"
import { movieFixture } from "@/lib/fixtures"
import { DetailPage } from "../DetailPage"

vi.mock("@/lib/fetchTmdbDetails", () => ({ fetchTmdbDetails: async () => movieFixture }))
vi.mock("@/lib/enrichMediaItem", () => ({ enrichMediaItem: async () => movieFixture }))

const detail = { pathname: "/movies/550", state: { item: movieFixture } }

describe("DetailPage", () => {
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
})

/** Render the detail page at the end of a browsing history, then press Back. */
async function openAndGoBack(
  /** Pages visited, ending with the detail page. */
  history: (string | typeof detail)[],
) {
  const watchlist = { isOnWatchlist: () => true, getItem: () => undefined, currentPersonKey: "me" }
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
  await userEvent.click(await screen.findByRole("button", { name: "Back" }))
}
