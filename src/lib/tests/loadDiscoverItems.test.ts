import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { Effect, Result } from "@/lib/effect"
import { readDiscoverCache } from "@/lib/readDiscoverCache"
import { writeDiscoverCache } from "@/lib/writeDiscoverCache"
import { movieFixture, tvShowFixture } from "@/lib/fixtures"
import type { ApiError } from "@/lib/apiTypes"
import type { MediaItem } from "@/types"

vi.mock("@/lib/discoverTmdb", () => ({
  discoverTmdb: vi.fn(),
}))

vi.mock("@/lib/getCachedEnrichedMediaItems", () => ({
  getCachedEnrichedMediaItems: vi.fn(),
}))

import { discoverTmdb } from "@/lib/discoverTmdb"
import { getCachedEnrichedMediaItems } from "@/lib/getCachedEnrichedMediaItems"
import { loadDiscoverItems } from "@/lib/loadDiscoverItems"

/** A typed network error used to simulate failed enrichment. */
const networkError: ApiError = { _tag: "NetworkError", message: "offline" }

describe("loadDiscoverItems", () => {
  beforeEach(() => {
    localStorage.clear()
  })

  afterEach(() => {
    vi.clearAllMocks()
    vi.restoreAllMocks()
  })

  it("returns fresh Discover-list cache without calling TMDB", async () => {
    writeDiscoverCache("movie", [movieFixture], { isComplete: true })

    await expect(Effect.runPromise(loadDiscoverItems("movie"))).resolves.toEqual([movieFixture])
    expect(discoverTmdb).not.toHaveBeenCalled()
  })

  it("ranks every candidate and caches the list", async () => {
    mockCandidates([movieFixture], [tvShowFixture])
    vi.mocked(getCachedEnrichedMediaItems).mockImplementation(items =>
      Effect.succeed(items.map(item => Result.succeed(item))),
    )

    const ranked = [tvShowFixture, movieFixture]
    await expect(Effect.runPromise(loadDiscoverItems("movie"))).resolves.toEqual(ranked)

    vi.clearAllMocks()
    await expect(Effect.runPromise(loadDiscoverItems("movie"))).resolves.toEqual(ranked)
    expect(discoverTmdb).not.toHaveBeenCalled()
  })

  it("skips titles whose enrichment failed, and tries them again on the next load", async () => {
    mockCandidates([movieFixture], [tvShowFixture])
    vi.mocked(getCachedEnrichedMediaItems).mockImplementation(items =>
      Effect.succeed(
        items.map(item =>
          item.id === tvShowFixture.id ? Result.fail(networkError) : Result.succeed(item),
        ),
      ),
    )

    await expect(Effect.runPromise(loadDiscoverItems("movie"))).resolves.toEqual([movieFixture])
    // It's good enough to show in the meantime.
    expect(readDiscoverCache("movie", { allowExpired: true })).toEqual([movieFixture])

    vi.mocked(getCachedEnrichedMediaItems).mockImplementation(items =>
      Effect.succeed(items.map(item => Result.succeed(item))),
    )

    await expect(Effect.runPromise(loadDiscoverItems("movie"))).resolves.toEqual([
      tvShowFixture,
      movieFixture,
    ])
  })

  it("fails rather than give an empty list when nothing could be looked up", async () => {
    writeDiscoverCache("movie", [movieFixture], { isComplete: false })
    mockCandidates([movieFixture])
    vi.mocked(getCachedEnrichedMediaItems).mockImplementation(items =>
      Effect.succeed(items.map(() => Result.fail(networkError))),
    )

    await expect(Effect.runPromise(Effect.flip(loadDiscoverItems("movie")))).resolves.toEqual(
      networkError,
    )
    expect(readDiscoverCache("movie", { allowExpired: true })).toEqual([movieFixture])
  })
})

/** Have TMDB return these pages of candidates, and nothing after them. */
function mockCandidates(
  /** The candidates on each page. */
  ...pages: MediaItem[][]
) {
  vi.mocked(discoverTmdb).mockImplementation((_mediaType, options) =>
    Effect.succeed(pages[(options?.page ?? 1) - 1] ?? []),
  )
}
