import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { movieFixture, netflixFixture, noRatingsFixture, tvShowFixture } from "@/lib/fixtures"
import type { MediaItem, TitleInfo } from "@/types"

const comedy = { id: 35, name: "Comedy" }
const drama = { id: 18, name: "Drama" }

const navigate = vi.fn()
const add = vi.fn()
const remove = vi.fn()
const setWatched = vi.fn()

let discovered: MediaItem[]
let watchedIds: Set<string>
let watchlistIds: Set<string>
let isWatchlistLoading: boolean
let info: Map<string, TitleInfo>
let isInfoLoading: boolean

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

vi.mock("@/hooks/useTitleInfo", () => ({
  useTitleInfo: () => ({ info, isLoading: isInfoLoading }),
}))

import { DiscoverPage } from "../DiscoverPage"

describe("DiscoverPage", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    discovered = [movieFixture]
    watchedIds = new Set()
    watchlistIds = new Set()
    isWatchlistLoading = false
    isInfoLoading = false
    info = new Map()
    localStorage.clear()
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

  it("filters by genre, and offers to clear filters that leave nothing", async () => {
    const user = userEvent.setup()
    discovered = [movieFixture, noRatingsFixture]
    info = new Map([
      [movieFixture.id, { genres: [drama], popularity: 1, services: [netflixFixture] }],
      [noRatingsFixture.id, { genres: [comedy], popularity: 1, services: [] }],
    ])
    render(<DiscoverPage />)

    await user.selectOptions(screen.getByRole("combobox", { name: "Genre" }), "Comedy")
    expect(screen.getAllByRole("article")).toHaveLength(1)
    expect(screen.getByText(noRatingsFixture.title)).toBeInTheDocument()

    await user.selectOptions(screen.getByRole("combobox", { name: "Service" }), "Netflix")
    expect(screen.queryByRole("article")).not.toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Clear filters" }))
    expect(screen.getAllByRole("article")).toHaveLength(2)
  })

  it("offers only the genres on the list", () => {
    info = new Map([[movieFixture.id, { genres: [drama], popularity: 1, services: [] }]])
    render(<DiscoverPage />)
    const options = within(screen.getByRole("combobox", { name: "Genre" })).getAllByRole("option")
    expect(options.map(option => option.textContent)).toEqual(["All genres", "Drama"])
  })

  it("remembers the filters and sort order", async () => {
    const user = userEvent.setup()
    const first = render(<DiscoverPage />)
    await user.selectOptions(screen.getByRole("combobox", { name: "Service" }), "My services")
    await user.selectOptions(screen.getByRole("combobox", { name: "Sort by" }), "Newest")
    first.unmount()

    render(<DiscoverPage />)
    expect(screen.getByRole("combobox", { name: "Service" })).toHaveDisplayValue("My services")
    expect(screen.getByRole("combobox", { name: "Sort by" })).toHaveDisplayValue("Newest")
  })

  it("doesn't say nothing matches while still finding out what's streaming", async () => {
    const user = userEvent.setup()
    isInfoLoading = true
    render(<DiscoverPage />)

    await user.selectOptions(screen.getByRole("combobox", { name: "Service" }), "Netflix")

    expect(screen.getByText("Loading...")).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Clear filters" })).not.toBeInTheDocument()
  })

  it("waits to find out what has been watched before showing titles", () => {
    isWatchlistLoading = true

    render(<DiscoverPage />)

    expect(screen.queryByText(movieFixture.title)).not.toBeInTheDocument()
    expect(screen.getByText("Loading...")).toBeInTheDocument()
  })
})
