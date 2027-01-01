import { STREAMING_CACHE_TTL_MS, STREAMING_CACHE_VERSION, STREAMING_COUNTRY } from "@/lib/constants"
import { readCache } from "@/lib/readCache"
import { writeCache } from "@/lib/writeCache"
import type { MediaItem, StreamingService } from "@/types"

/** Cache of the services that stream each title. */
export const streamingCache = {
  /** Get a title's services, or null if they aren't cached or are out of date. */
  read: (/** The title. */ item: TitleRef) =>
    readCache<StreamingService[]>(cacheKey(item), { version: STREAMING_CACHE_VERSION }),

  /** Save a title's services. */
  write: (/** The title. */ item: TitleRef, /** Its services. */ services: StreamingService[]) =>
    writeCache(cacheKey(item), services, {
      version: STREAMING_CACHE_VERSION,
      ttlMs: STREAMING_CACHE_TTL_MS,
    }),
}

/** Build the cache key for a title. */
function cacheKey(
  /** The title. */
  {
    mediaType,
    tmdbId,
  }: TitleRef,
) {
  return `streaming:${STREAMING_COUNTRY}:${mediaType}:${tmdbId}`
}

/** What it takes to identify a title. */
type TitleRef = Pick<MediaItem, "mediaType" | "tmdbId">
