import { calculateNormalizedScore } from "@/lib/calculateNormalizedScore"
import { MEDIA_ITEM_CACHE_TTL_MS, MEDIA_ITEM_CACHE_VERSION } from "@/lib/constants"
import { Effect, Result } from "@/lib/effect"
import { enrichMediaItemsEffect } from "@/lib/enrichMediaItemsEffect"
import { getMediaItemCacheKey } from "@/lib/getMediaItemCacheKey"
import { readCache } from "@/lib/readCache"
import { writeCache } from "@/lib/writeCache"
import type { ApiError, ApiKeys } from "@/lib/apiTypes"
import type { MediaItem } from "@/types"

/** Return each item's cached enrichment when fresh, and look up the rest together. If that fails, old enrichment is better than none. */
export function getCachedEnrichedMediaItems(
  /** The media items to enrich. */
  items: MediaItem[],
  /** Optional explicit API keys. */
  keys: ApiKeys = {},
): Effect.Effect<Result.Result<MediaItem, ApiError>[]> {
  return Effect.gen(function* () {
    const cached = new Map(items.map(item => [item.id, read(item)]))
    const missing = items.filter(item => !cached.get(item.id))
    const lookups = missing.length > 0 ? yield* enrichMediaItemsEffect(missing, keys) : []

    const found = new Map(
      missing.map((item, i) => {
        const lookup = lookups[i]
        if (Result.isSuccess(lookup)) write(lookup.success)
        const old = Result.isFailure(lookup) && read(item, { allowExpired: true })
        return [item.id, old ? Result.succeed(old) : lookup]
      }),
    )
    return items.map(item => found.get(item.id) ?? Result.succeed(cached.get(item.id)!))
  })
}

/** Get an item from the cache. It's scored again, so that a change to the formula applies without another lookup. */
function read(
  /** The item. */
  item: MediaItem,
  /** Whether an entry that's out of date will do. */
  options: { allowExpired?: boolean } = {},
): MediaItem | null {
  const cached = readCache<MediaItem>(getMediaItemCacheKey(item), {
    version: MEDIA_ITEM_CACHE_VERSION,
    ...options,
  })
  return cached && { ...cached, normalizedScore: calculateNormalizedScore(cached.ratings) }
}

/** Save an enriched item in the cache. */
function write(
  /** The item. */
  item: MediaItem,
) {
  writeCache(getMediaItemCacheKey(item), item, {
    version: MEDIA_ITEM_CACHE_VERSION,
    ttlMs: MEDIA_ITEM_CACHE_TTL_MS,
  })
}
