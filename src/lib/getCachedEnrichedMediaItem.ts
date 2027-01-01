import { Effect } from "@/lib/effect"
import { calculateNormalizedScore } from "@/lib/calculateNormalizedScore"
import { MEDIA_ITEM_CACHE_TTL_MS, MEDIA_ITEM_CACHE_VERSION } from "@/lib/constants"
import { enrichMediaItemEffect } from "@/lib/enrichMediaItemEffect"
import { getMediaItemCacheKey } from "@/lib/getMediaItemCacheKey"
import { readCache } from "@/lib/readCache"
import { writeCache } from "@/lib/writeCache"
import type { ApiError, ApiKeys } from "@/lib/apiTypes"
import type { MediaItem } from "@/types"

/** Return cached enrichment when fresh, otherwise enrich and refresh the media-item cache. If that fails, old enrichment is better than none. */
export function getCachedEnrichedMediaItem(
  /** The media item to enrich. */
  item: MediaItem,
  /** Optional explicit API keys. */
  keys: ApiKeys = {},
): Effect.Effect<MediaItem, ApiError> {
  const cacheKey = getMediaItemCacheKey(item)

  const cached = readCache<MediaItem>(cacheKey, { version: MEDIA_ITEM_CACHE_VERSION })
  if (cached) return Effect.succeed(rescore(cached))

  return enrichMediaItemEffect(item, keys).pipe(
    Effect.tap(enriched =>
      Effect.sync(() =>
        writeCache(cacheKey, enriched, {
          version: MEDIA_ITEM_CACHE_VERSION,
          ttlMs: MEDIA_ITEM_CACHE_TTL_MS,
        }),
      ),
    ),
    Effect.catch(error => {
      const expired = readCache<MediaItem>(cacheKey, {
        version: MEDIA_ITEM_CACHE_VERSION,
        allowExpired: true,
      })
      return expired ? Effect.succeed(rescore(expired)) : Effect.fail(error)
    }),
  )
}

/** Score a cached title again, so that a change to the formula applies without another lookup. */
function rescore(
  /** The cached title. */
  item: MediaItem,
): MediaItem {
  return { ...item, normalizedScore: calculateNormalizedScore(item.ratings) }
}
