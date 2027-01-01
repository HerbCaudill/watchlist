import type { MediaType } from "@/types"

/** Build the cache key for a Discover result list. */
export function getDiscoverCacheKey(
  /** The media type for the Discover list. */
  mediaType: MediaType,
): string {
  return `discover:${mediaType}`
}
