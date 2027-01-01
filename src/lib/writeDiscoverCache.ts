import { DISCOVER_LIST_CACHE_TTL_MS, DISCOVER_LIST_CACHE_VERSION } from "@/lib/constants"
import { getDiscoverCacheKey } from "@/lib/getDiscoverCacheKey"
import { writeCache } from "@/lib/writeCache"
import type { MediaItem, MediaType } from "@/types"

/** Write the final ranked Discover list to the Discover cache. */
export function writeDiscoverCache(
  /** The media type for the Discover list. */
  mediaType: MediaType,
  /** The ranked Discover items to cache. */
  items: MediaItem[],
  /** How good the list is. */
  { isComplete }: Options,
): void {
  writeCache(getDiscoverCacheKey(mediaType), items, {
    version: DISCOVER_LIST_CACHE_VERSION,
    ttlMs: isComplete ? DISCOVER_LIST_CACHE_TTL_MS : 0,
  })
}

/** How good a Discover list is. */
type Options = {
  /** Whether every title was looked up. If not, the list can be shown, but is due to be replaced. */
  isComplete: boolean
}
