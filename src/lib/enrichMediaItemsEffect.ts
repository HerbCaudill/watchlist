import { calculateNormalizedScore } from "@/lib/calculateNormalizedScore"
import { Effect } from "@/lib/effect"
import { fetchRatingsEffect } from "@/lib/fetchRatingsEffect"
import { fetchTmdbTrailerEffect } from "@/lib/fetchTmdbTrailerEffect"
import type { ApiError, ApiKeys } from "@/lib/apiTypes"
import { watchlistRecordId } from "@/schema/WatchlistItem"
import type { MediaItem } from "@/types"

/** Look up media items' ratings, scores, and trailers. Each one succeeds or fails by itself. */
export function enrichMediaItemsEffect(
  /** The media items to enrich. */
  items: MediaItem[],
  /** Optional explicit API keys. */
  keys: ApiKeys = {},
) {
  return Effect.gen(function* () {
    // Everyone's ratings come at once, so if they fail, so does everyone.
    const lookup = yield* Effect.result(fetchRatingsEffect(items, keys.mdblistApiKey))

    /** Enrich one item. */
    const enrich = (/** The item. */ item: MediaItem): Effect.Effect<MediaItem, ApiError> =>
      Effect.gen(function* () {
        const allRatings = yield* Effect.fromResult(lookup)
        const ratings = allRatings.get(watchlistRecordId(item.mediaType, item.tmdbId)) ?? {}
        const trailerKey = yield* fetchTmdbTrailerEffect(
          item.tmdbId,
          item.mediaType,
          keys.tmdbApiKey,
        )
        return { ...item, ratings, normalizedScore: calculateNormalizedScore(ratings), trailerKey }
      })

    return yield* Effect.forEach(items, item => Effect.result(enrich(item)), {
      concurrency: CONCURRENCY,
    })
  })
}

/** How many trailers to look up at once. */
const CONCURRENCY = 10
