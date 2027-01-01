import { DISCOVER_LIST_CACHE_VERSION } from "@/lib/constants"
import { getDiscoverCacheKey } from "@/lib/getDiscoverCacheKey"
import { readCache } from "@/lib/readCache"
import type { ReadCacheOptions } from "@/lib/apiTypes"
import type { MediaItem, MediaType } from "@/types"

/** Read the cached Discover list for the media type. */
export function readDiscoverCache(
  /** The media type for the Discover list. */
  mediaType: MediaType,
  /** Whether a list that's due to be replaced will do. */
  options: Pick<ReadCacheOptions, "allowExpired"> = {},
): MediaItem[] | null {
  return readCache<MediaItem[]>(getDiscoverCacheKey(mediaType), {
    version: DISCOVER_LIST_CACHE_VERSION,
    ...options,
  })
}
