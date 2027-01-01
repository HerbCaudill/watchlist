import {
  STREAMING_COUNTRY,
  TITLE_INFO_CACHE_TTL_MS,
  TITLE_INFO_CACHE_VERSION,
} from "@/lib/constants"
import { readCache } from "@/lib/readCache"
import { writeCache } from "@/lib/writeCache"
import type { MediaItem, TitleInfo } from "@/types"

/** Cache of what each title can be filtered and sorted by. */
export const titleInfoCache = {
  /** Get a title's info, or null if it isn't cached or is out of date. */
  read: (/** The title. */ item: TitleRef) =>
    readCache<TitleInfo>(cacheKey(item), { version: TITLE_INFO_CACHE_VERSION }),

  /** Save a title's info. */
  write: (/** The title. */ item: TitleRef, /** Its info. */ info: TitleInfo) =>
    writeCache(cacheKey(item), info, {
      version: TITLE_INFO_CACHE_VERSION,
      ttlMs: TITLE_INFO_CACHE_TTL_MS,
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
  return `info:${STREAMING_COUNTRY}:${mediaType}:${tmdbId}`
}

/** What it takes to identify a title. */
type TitleRef = Pick<MediaItem, "mediaType" | "tmdbId">
