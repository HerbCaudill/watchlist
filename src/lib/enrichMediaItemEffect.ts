import { Effect } from "@/lib/effect"
import { calculateNormalizedScore } from "@/lib/calculateNormalizedScore"
import { fetchRatingsEffect } from "@/lib/fetchRatingsEffect"
import { fetchTmdbTrailerEffect } from "@/lib/fetchTmdbTrailerEffect"
import type { ApiKeys } from "@/lib/apiTypes"
import type { MediaItem } from "@/types"

/** Enrich a media item with OMDB ratings, normalized score, and trailer key. */
export function enrichMediaItemEffect(
  /** The media item to enrich. */
  item: MediaItem,
  /** Optional explicit API keys. */
  keys: ApiKeys = {},
) {
  return Effect.gen(function* () {
    const { omdbRatings, trailerKey } = yield* Effect.all(
      {
        omdbRatings: fetchRatingsEffect(item, keys),
        trailerKey: fetchTmdbTrailerEffect(item.tmdbId, item.mediaType, keys.tmdbApiKey),
      },
      { concurrency: "unbounded" },
    )
    const ratings = { ...item.ratings, ...omdbRatings }
    return { ...item, ratings, normalizedScore: calculateNormalizedScore(ratings), trailerKey }
  })
}
