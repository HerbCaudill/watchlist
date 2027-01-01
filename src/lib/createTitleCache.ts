import { readCache } from "@/lib/readCache"
import { writeCache } from "@/lib/writeCache"
import type { ReadCacheOptions } from "@/lib/apiTypes"
import type { TitleRef } from "@/types"

/** Create a cache that holds one kind of data about each title. */
export function createTitleCache<T>(
  /** How the cache is kept. */
  {
    prefix,
    version,
    ttlMs,
  }: Options,
) {
  /** Build the cache key for a title. */
  const cacheKey = (/** The title. */ { mediaType, tmdbId }: TitleRef) =>
    `${prefix}:${mediaType}:${tmdbId}`

  return {
    /** Get a title's data, or null if it isn't cached or, unless that's allowed, is out of date. */
    read: (
      /** The title. */
      title: TitleRef,
      /** Whether data that's out of date will do. */
      options: Pick<ReadCacheOptions, "allowExpired"> = {},
    ) => readCache<T>(cacheKey(title), { version, ...options }),

    /** Save a title's data. */
    write: (/** The title. */ title: TitleRef, /** Its data. */ value: T) =>
      writeCache(cacheKey(title), value, { version, ttlMs }),
  }
}

/** How a title cache is kept. */
type Options = {
  /** What its keys start with. */
  prefix: string
  /** The version of the data's format. Entries with another version are ignored. */
  version: number
  /** How long an entry lasts, in milliseconds. */
  ttlMs: number
}
