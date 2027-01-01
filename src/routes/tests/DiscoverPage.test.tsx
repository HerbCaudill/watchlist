import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { movieFixture, noRatingsFixture, tvShowFixture } from "@/lib/fixtures"
import type { MediaItem } from "@/types"

const navigate = vi.fn()
const add = vi.fn()
const remove = vi.fn()
const setWatched = vi.fn()

let discovered: MediaItem[]
let watchedIds: Set<string>
let watchlistIds: Set<string>
let isWatchlistLoading: boolean

vi.mock("react-router", async () => {
  const actual = await vi.importActual<typeof import("react-router")>("react-router")
  return {
    ...actual,
    useNavigate: () => navigate,
    useOutletContext: () => ({
      mediaType: "movie",
      watchlist: { add, remove, setWatched, watchedIds, isLoading: isWatchlistLoading },
      watchlistMediaItems: [],
      watchlistIds,
    }),
  }
})

vi.mock("@/hooks/useDiscover", () => ({
  useDiscover: () => ({ items: discovered, isLoading: false, error: null }),
}))

import { DiscoverPage } from "../DiscoverPage"

describe("DiscoverPage", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    discovered = [movieFixture]
    watchedIds = new Set()
    watchlistIds = new Set()
    isWatchlistLoading = false
  })

  it("adds a title to the watchlist and offers to undo it", async () => {
    const user = userEvent.setup()

    render(<DiscoverPage />)

    expect(screen.getByText(movieFixture.title)).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: /add/i }))
    expect(add).toHaveBeenCalledWith(movieFixture)

    await user.click(screen.getByRole("button", { name: "Undo" }))
    expect(remove).toHaveBeenCalledWith(movieFixture)
  })

  it("navigates to detail with the enriched item in router state", async () => {
    const user = userEvent.setup()

    render(<DiscoverPage />)

    await user.click(screen.getByRole("article"))
    expect(navigate).toHaveBeenCalledWith("/movies/550", { state: { item: movieFixture } })
  })

  it("marks a title watched and offers to undo it", async () => {
    const user = userEvent.setup()
    render(<DiscoverPage />)

    await user.click(screen.getByRole("button", { name: "Mark watched" }))
    expect(setWatched).toHaveBeenLastCalledWith(movieFixture, true)
    expect(navigate).not.toHaveBeenCalled()

    await user.click(screen.getByRole("button", { name: "Undo" }))
    expect(setWatched).toHaveBeenLastCalledWith(movieFixture, false)
    expect(screen.queryByRole("button", { name: "Undo" })).not.toBeInTheDocument()
  })

  it("leaves out titles that are watched or on the watchlist", () => {
    discovered = [movieFixture, tvShowFixture, noRatingsFixture]
    watchedIds = new Set([movieFixture.id])
    watchlistIds = new Set([tvShowFixture.id])

    render(<DiscoverPage />)

    expect(screen.getAllByRole("article")).toHaveLength(1)
    expect(screen.getByText(noRatingsFixture.title)).toBeInTheDocument()
  })

  it("says so when nothing is new", () => {
    watchedIds = new Set([movieFixture.id])

    render(<DiscoverPage />)

    expect(screen.getByText("Nothing new here right now")).toBeInTheDocument()
  })

  it("waits to find out what has been watched before showing titles", () => {
    isWatchlistLoading = true

    render(<DiscoverPage />)

    expect(screen.queryByText(movieFixture.title)).not.toBeInTheDocument()
    expect(screen.getByText("Loading...")).toBeInTheDocument()
  })
})
