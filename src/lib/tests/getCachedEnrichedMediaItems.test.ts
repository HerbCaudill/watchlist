import { beforeEach, describe, expect, it, vi } from "vitest"
import { MEDIA_ITEM_CACHE_VERSION } from "@/lib/constants"
import { Effect, Result } from "@/lib/effect"
import { getCachedEnrichedMediaItems } from "@/lib/getCachedEnrichedMediaItems"
import { getMediaItemCacheKey } from "@/lib/getMediaItemCacheKey"
import { mockMdblist } from "@/lib/tests/mockMdblist"
import { writeCache } from "@/lib/writeCache"
import type { MediaItem, Ratings } from "@/types"

const movie: MediaItem = {
  id: "movie-550",
  tmdbId: 550,
  title: "Fight Club",
  mediaType: "movie",
  ratings: {},
}
const show: MediaItem = {
  id: "tv-1396",
  tmdbId: 1396,
  title: "Breaking Bad",
  mediaType: "tv",
  ratings: {},
}

describe("getCachedEnrichedMediaItems", () => {
  beforeEach(() => {
    localStorage.clear()
    vi.stubGlobal("fetch", vi.fn())
  })

  it("adds ratings, a score, and a trailer, and remembers them", async () => {
    mockMdblist(
      {
        movie: { 550: { tomatoes: 79, metacritic: 66, imdb: 8.8 } },
        show: { 1396: { tomatoes: 96, imdb: 9.5 } },
      },
      () => ({ results: [{ key: "abc123", site: "YouTube", type: "Trailer", official: true }] }),
    )

    const [first, second] = await enrich([movie, show])
    expect(first).toEqual({
      ...movie,
      ratings: {
        rottenTomatoes: { critics: 79 },
        metacritic: 66,
        imdb: { score: 8.8, votes: 1000 },
      },
      normalizedScore: 78,
      trailerKey: "abc123",
    })
    expect(second).toMatchObject({ normalizedScore: 96, trailerKey: "abc123" })

    vi.mocked(fetch).mockClear()
    expect(await enrich([movie, show])).toEqual([first, second])
    expect(fetch).not.toHaveBeenCalled()
  })

  it("rescores a cached title without looking it up again", async () => {
    cache(movie, { rottenTomatoes: { critics: 100 } }, 60_000)

    expect(await enrich([movie])).toMatchObject([{ normalizedScore: 85 }])
    expect(fetch).not.toHaveBeenCalled()
  })

  it("falls back on a title's old ratings when it can't be looked up again", async () => {
    cache(movie, { rottenTomatoes: { critics: 100 } }, 0)
    vi.mocked(fetch).mockResolvedValue({ ok: false, status: 401 } as Response)

    const [known, unknown] = await enrich([movie, show])
    expect(known).toMatchObject({ ratings: { rottenTomatoes: { critics: 100 } } })
    expect(unknown).toMatchObject({ _tag: "StatusError" })
  })
})

/** Enrich some titles, giving the error in place of any that fail. */
async function enrich(
  /** The titles. */
  items: MediaItem[],
) {
  const keys = { mdblistApiKey: "mdblist-key", tmdbApiKey: "tmdb-key" }
  const results = await Effect.runPromise(getCachedEnrichedMediaItems(items, keys))
  return results.map(result => (Result.isSuccess(result) ? result.success : result.failure))
}

/** Save a title's ratings in the cache. */
function cache(
  /** The title. */
  item: MediaItem,
  /** Its ratings. */
  ratings: Ratings,
  /** How long they're good for. */
  ttlMs: number,
) {
  writeCache(
    getMediaItemCacheKey(item),
    { ...item, ratings },
    { version: MEDIA_ITEM_CACHE_VERSION, ttlMs },
  )
}
