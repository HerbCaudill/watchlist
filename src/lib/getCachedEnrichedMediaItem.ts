import { Effect } from "@/lib/effect"
import { calculateNormalizedScore } from "@/lib/calculateNormalizedScore"
import { MEDIA_ITEM_CACHE_TTL_MS, MEDIA_ITEM_CACHE_VERSION } from "@/lib/constants"
import { enrichMediaItemEffect } from "@/lib/enrichMediaItemEffect"
import { getMediaItemCacheKey } from "@/lib/getMediaItemCacheKey"
import { readCache } from "@/lib/readCache"
import { writeCache } from "@/lib/writeCache"
import type { ApiKeys } from "@/lib/apiTypes"
import type { MediaItem } from "@/types"

/** Return cached enrichment when fresh, otherwise enrich and refresh the media-item cache. */
export function getCachedEnrichedMediaItem(
  /** The media item to enrich. */
  item: MediaItem,
  /** Optional explicit API keys. */
  keys: ApiKeys = {},
) {
  return Effect.gen(function* () {
    const cacheKey = getMediaItemCacheKey(item)
    const cached = readCache<MediaItem>(cacheKey, { version: MEDIA_ITEM_CACHE_VERSION })
    if (cached) {
      // TMDB's rating comes free with every list, so the item passed in has the latest one. Scoring
      // here also means a change to the formula applies without looking everything up on OMDB again.
      const ratings = { ...cached.ratings, ...item.ratings }
      const rescored: MediaItem = {
        ...cached,
        ratings,
        normalizedScore: calculateNormalizedScore(ratings),
      }
      return rescored
    }

    const enriched = yield* enrichMediaItemEffect(item, keys)
    writeCache(cacheKey, enriched, {
      version: MEDIA_ITEM_CACHE_VERSION,
      ttlMs: MEDIA_ITEM_CACHE_TTL_MS,
    })
    return enriched
  })
}
