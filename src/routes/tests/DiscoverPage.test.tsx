import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import {
  movieFixture,
  netflixFixture,
  noPosterFixture,
  noRatingsFixture,
  tvShowFixture,
} from "@/lib/fixtures"
import type { MediaItem, TitleInfo } from "@/types"

const comedy = { id: 35, name: "Comedy" }
const drama = { id: 18, name: "Drama" }

const navigate = vi.fn()
const add = vi.fn()
const remove = vi.fn()
const setWatched = vi.fn()
const setNotInterested = vi.fn()

let discovered: MediaItem[]
let watchedIds: Set<string>
let notInterestedIds: Set<string>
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
      watchlist: {
        add,
        remove,
        setWatched,
        setNotInterested,
        watchedIds,
        notInterestedIds,
        isLoading: isWatchlistLoading,
      },
      watchlistMediaItems: [],
      watchlistIds,
      filterSlot: document.body,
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
    notInterestedIds = new Set()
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

  it("rejects a title and offers to undo it", async () => {
    const user = userEvent.setup()
    render(<DiscoverPage />)

    await user.click(screen.getByRole("button", { name: "Not interested" }))
    expect(setNotInterested).toHaveBeenLastCalledWith(movieFixture, true)
    expect(navigate).not.toHaveBeenCalled()

    await user.click(screen.getByRole("button", { name: "Undo" }))
    expect(setNotInterested).toHaveBeenLastCalledWith(movieFixture, false)
  })

  it("leaves out titles that are watched, rejected, or on the watchlist", () => {
    discovered = [movieFixture, tvShowFixture, noRatingsFixture, noPosterFixture]
    notInterestedIds = new Set([noPosterFixture.id])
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

  it("hides titles with an unchecked genre, and offers to clear filters that leave nothing", async () => {
    const user = userEvent.setup()
    discovered = [movieFixture, noRatingsFixture]
    info = new Map([
      [movieFixture.id, { genres: [drama], popularity: 1, services: [netflixFixture] }],
      [noRatingsFixture.id, { genres: [comedy], popularity: 1, services: [] }],
    ])
    render(<DiscoverPage />)

    await user.click(screen.getByRole("button", { name: "Genre" }))
    for (const checkbox of screen.getAllByRole("checkbox")) expect(checkbox).toBeChecked()
    await user.click(screen.getByRole("checkbox", { name: "Drama" }))
    expect(screen.getAllByRole("article")).toHaveLength(1)
    expect(screen.getByText(noRatingsFixture.title)).toBeInTheDocument()

    await user.keyboard("{Escape}")
    await user.click(screen.getByRole("button", { name: "Service" }))
    await user.click(screen.getByRole("checkbox", { name: "Netflix" }))
    expect(screen.queryByRole("article")).not.toBeInTheDocument()
    await user.keyboard("{Escape}")

    await user.click(screen.getByRole("button", { name: "Clear filters" }))
    expect(screen.getAllByRole("article")).toHaveLength(2)
  })

  it("offers only the genres on the list", async () => {
    info = new Map([[movieFixture.id, { genres: [drama], popularity: 1, services: [] }]])
    render(<DiscoverPage />)
    await userEvent.click(screen.getByRole("button", { name: "Genre" }))
    expect(screen.getByRole("checkbox", { name: "Drama" })).toBeInTheDocument()
    expect(screen.queryByRole("checkbox", { name: "Comedy" })).not.toBeInTheDocument()
  })

  it("unchecks every genre at once, to choose from scratch", async () => {
    const user = userEvent.setup()
    discovered = [movieFixture, noRatingsFixture]
    info = new Map([
      [movieFixture.id, { genres: [drama], popularity: 1, services: [] }],
      [noRatingsFixture.id, { genres: [comedy], popularity: 1, services: [] }],
    ])
    render(<DiscoverPage />)

    await user.click(screen.getByRole("button", { name: "Genre" }))
    await user.click(screen.getByRole("checkbox", { name: "All genres" }))
    expect(screen.queryByRole("article")).not.toBeInTheDocument()

    await user.click(screen.getByRole("checkbox", { name: "Comedy" }))
    expect(screen.getAllByRole("article")).toHaveLength(1)
    expect(screen.getByText(noRatingsFixture.title)).toBeInTheDocument()
    await user.keyboard("{Escape}")
    expect(screen.getByRole("button", { name: "Genre: Comedy" })).toBeInTheDocument()
  })

  it("remembers the filters and sort order", async () => {
    const user = userEvent.setup()
    const first = render(<DiscoverPage />)
    await user.click(screen.getByRole("button", { name: "Service" }))
    await user.click(screen.getByRole("checkbox", { name: "Netflix" }))
    await user.click(screen.getByRole("checkbox", { name: "Disney+" }))
    await user.keyboard("{Escape}")
    await user.click(screen.getByRole("combobox", { name: "Sort by" }))
    await user.click(screen.getByRole("option", { name: "Newest" }))
    first.unmount()

    render(<DiscoverPage />)
    expect(screen.getByRole("combobox", { name: "Sort by" })).toHaveTextContent("Newest")
    await user.click(screen.getByRole("button", { name: "Service: 2 services" }))
    expect(screen.getByRole("checkbox", { name: "Netflix" })).toBeChecked()
    expect(screen.getByRole("checkbox", { name: "Disney+" })).toBeChecked()
    expect(screen.getByRole("checkbox", { name: "HBO Max" })).not.toBeChecked()
  })

  it("checks or clears all our services at once", async () => {
    const user = userEvent.setup()
    render(<DiscoverPage />)
    await user.click(screen.getByRole("button", { name: "Service" }))

    await user.click(screen.getByRole("checkbox", { name: "My services" }))
    for (const checkbox of screen.getAllByRole("checkbox")) expect(checkbox).toBeChecked()

    await user.click(screen.getByRole("checkbox", { name: "My services" }))
    for (const checkbox of screen.getAllByRole("checkbox")) expect(checkbox).not.toBeChecked()
  })

  it("doesn't say nothing matches while still finding out what's streaming", async () => {
    const user = userEvent.setup()
    isInfoLoading = true
    render(<DiscoverPage />)

    await user.click(screen.getByRole("button", { name: "Service" }))
    await user.click(screen.getByRole("checkbox", { name: "Netflix" }))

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
