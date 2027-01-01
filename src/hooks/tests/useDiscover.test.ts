import { act, renderHook, waitFor } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { Effect } from "@/lib/effect"
import { movieFixture, noRatingsFixture, tvShowFixture } from "@/lib/fixtures"
import { writeDiscoverCache } from "@/lib/writeDiscoverCache"
import type { ApiError } from "@/lib/apiTypes"
import type { MediaType } from "@/types"

vi.mock("@/lib/loadDiscoverItems", () => ({
  loadDiscoverItems: vi.fn(),
}))

import { loadDiscoverItems } from "@/lib/loadDiscoverItems"
import { useDiscover } from "../useDiscover"

describe("useDiscover", () => {
  beforeEach(() => {
    vi.resetAllMocks()
    localStorage.clear()
  })

  it("loads discover items automatically", async () => {
    vi.mocked(loadDiscoverItems).mockReturnValue(Effect.succeed([movieFixture]))

    const { result } = renderHook(() => useDiscover("movie"))

    expect(result.current.isLoading).toBe(true)
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.items).toEqual([movieFixture])
    expect(result.current.error).toBeNull()
  })

  it("exposes an error when loading fails", async () => {
    const error: ApiError = { _tag: "NetworkError", message: "offline" }
    vi.mocked(loadDiscoverItems).mockReturnValue(Effect.fail(error))

    const { result } = renderHook(() => useDiscover("movie"))

    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.items).toEqual([])
    expect(result.current.error).toBe(error)
  })

  it("shows an out-of-date list right away, and replaces it when the new one is ready", async () => {
    writeDiscoverCache("movie", [movieFixture], { isComplete: false })
    vi.mocked(loadDiscoverItems).mockReturnValue(
      Effect.delay(Effect.succeed([noRatingsFixture]), "50 millis"),
    )

    const { result } = renderHook(() => useDiscover("movie"))

    expect(result.current).toEqual({ items: [movieFixture], isLoading: false, error: null })
    await waitFor(() => expect(result.current.items).toEqual([noRatingsFixture]))
  })

  it("keeps showing an out-of-date list when it can't be replaced", async () => {
    writeDiscoverCache("movie", [movieFixture], { isComplete: false })
    const error: ApiError = { _tag: "NetworkError", message: "offline" }
    vi.mocked(loadDiscoverItems).mockReturnValue(Effect.fail(error))

    const { result } = renderHook(() => useDiscover("movie"))
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 20))
    })

    expect(result.current).toEqual({ items: [movieFixture], isLoading: false, error: null })
  })

  it("never shows one media type's list for the other", async () => {
    writeDiscoverCache("tv", [tvShowFixture], { isComplete: false })
    vi.mocked(loadDiscoverItems).mockImplementation(mediaType =>
      mediaType === "movie" ? Effect.succeed([movieFixture]) : Effect.never,
    )
    const { result, rerender } = renderHook(
      ({ mediaType }: { mediaType: MediaType }) => useDiscover(mediaType),
      { initialProps: { mediaType: "movie" } },
    )
    await waitFor(() => expect(result.current.items).toEqual([movieFixture]))

    rerender({ mediaType: "tv" })

    expect(result.current.items).toEqual([tvShowFixture])
    expect(result.current.isLoading).toBe(false)
  })

  it("refetches when media type changes", async () => {
    vi.mocked(loadDiscoverItems).mockReturnValue(Effect.succeed([]))

    const { rerender } = renderHook(
      ({ mediaType }: { mediaType: MediaType }) => useDiscover(mediaType),
      {
        initialProps: { mediaType: "movie" },
      },
    )

    await waitFor(() => expect(loadDiscoverItems).toHaveBeenCalledWith("movie", undefined))

    await act(async () => {
      rerender({ mediaType: "tv" })
    })

    await waitFor(() => expect(loadDiscoverItems).toHaveBeenCalledWith("tv", undefined))
  })
})
