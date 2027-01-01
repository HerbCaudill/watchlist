import { render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { movieFixture, tvShowFixture } from "@/lib/fixtures"
import type { MediaType } from "@/types"

let mediaType: MediaType

vi.mock("react-router", async () => {
  const actual = await vi.importActual<typeof import("react-router")>("react-router")
  return {
    ...actual,
    useNavigate: () => vi.fn(),
    useOutletContext: () => ({
      mediaType,
      watchlist: { remove: vi.fn() },
      watchlistMediaItems: [movieFixture, tvShowFixture],
    }),
  }
})

import { WatchlistPage } from "../WatchlistPage"

describe("WatchlistPage", () => {
  it("shows only movies when Movies is selected", () => {
    mediaType = "movie"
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
})
