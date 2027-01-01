import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { longTitleFixture, movieFixture, tvShowFixture } from "@/lib/fixtures"
import type { MediaItem, MediaType } from "@/types"

const remove = vi.fn()

let mediaType: MediaType
let items: MediaItem[]

vi.mock("react-router", async () => {
  const actual = await vi.importActual<typeof import("react-router")>("react-router")
  return {
    ...actual,
    useNavigate: () => vi.fn(),
    useOutletContext: () => ({
      mediaType,
      watchlist: { remove, isLoading: false },
      watchlistIds: new Set(items.map(item => item.id)),
      watchlistMediaItems: items,
      filterSlot: document.body,
    }),
  }
})

vi.mock("@/hooks/useTitleInfo", () => ({
  useTitleInfo: () => ({ info: new Map(), isLoading: false }),
}))

import { WatchlistPage } from "../WatchlistPage"

describe("WatchlistPage", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.clear()
    mediaType = "movie"
    items = [movieFixture, tvShowFixture]
  })

  it("shows only movies when Movies is selected", () => {
    render(<WatchlistPage />)
    expect(screen.getByText(movieFixture.title)).toBeInTheDocument()
    expect(screen.queryByText(tvShowFixture.title)).not.toBeInTheDocument()
  })

  it("shows only TV shows when TV is selected", () => {
    mediaType = "tv"
    render(<WatchlistPage />)
    expect(screen.getByText(tvShowFixture.title)).toBeInTheDocument()
    expect(screen.queryByText(movieFixture.title)).not.toBeInTheDocument()
  })

  it("starts with the most recently added, and can be sorted by score instead", async () => {
    items = [movieFixture, longTitleFixture]
    render(<WatchlistPage />)

    const sort = screen.getByRole("combobox", { name: "Sort by" })
    expect(sort).toHaveTextContent("Recently added")
    expect(screen.getAllByRole("article")[0]).toHaveTextContent(movieFixture.title)

    await userEvent.click(sort)
    await userEvent.click(screen.getByRole("option", { name: "Top rated" }))
    expect(screen.getAllByRole("article")[0]).toHaveTextContent(longTitleFixture.title)
  })

  it("removes a title", async () => {
    render(<WatchlistPage />)
    await userEvent.click(screen.getByRole("button", { name: "Remove from watchlist" }))
    expect(remove).toHaveBeenCalledWith(movieFixture)
  })

  it("says when it's empty", () => {
    items = []
    render(<WatchlistPage />)
    expect(screen.getByText("Your watchlist is empty")).toBeInTheDocument()
  })
})
