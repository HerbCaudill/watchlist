import { Effect, Result } from "@/lib/effect"
import { dedupeDiscoverItems } from "@/lib/dedupeDiscoverItems"
import { discoverTmdb } from "@/lib/discoverTmdb"
import { getCachedEnrichedMediaItem } from "@/lib/getCachedEnrichedMediaItem"
import { getDiscoverDateWindow } from "@/lib/getDiscoverDateWindow"
import { rankDiscoverItems } from "@/lib/rankDiscoverItems"
import { readDiscoverCache } from "@/lib/readDiscoverCache"
import { writeDiscoverCache } from "@/lib/writeDiscoverCache"
import type { ApiKeys } from "@/lib/apiTypes"
import type { MediaType } from "@/types"

/** Load the ranked Discover list from cache or from fresh TMDB candidates plus enrichment. */
export function loadDiscoverItems(
  /** The media type to discover. */
  mediaType: MediaType,
  /** Optional explicit API keys for tests and compatibility. */
  keys?: ApiKeys,
) {
  return Effect.gen(function* () {
    const cached = readDiscoverCache(mediaType)
    if (cached) return cached

    const window = getDiscoverDateWindow()
    const pages = yield* Effect.forEach(
      Array.from({ length: CANDIDATE_PAGES }, (_, i) => i + 1),
      page => discoverTmdb(mediaType, { apiKey: keys?.tmdbApiKey, page, ...window }),
      { concurrency: CONCURRENCY },
    )
    const candidates = dedupeDiscoverItems(pages.flat())
    const lookups = yield* Effect.forEach(
      candidates,
      item => Effect.result(getCachedEnrichedMediaItem(item, keys)),
      { concurrency: CONCURRENCY },
    )
    const ranked = rankDiscoverItems(lookups.filter(Result.isSuccess).map(({ success }) => success))

    // Once OMDB's daily limit runs out, every lookup fails. An empty list would say nothing's new.
    const failed = lookups.find(Result.isFailure)
    if (failed && ranked.length === 0) return yield* Effect.fail(failed.failure)

    // If any lookups failed, the list will do for now, but try again next time. The titles that
    // succeeded are cached individually, so only the missing ones are looked up again.
    writeDiscoverCache(mediaType, ranked, { isComplete: !failed })
    return ranked
  })
}

/** How many pages of 20 titles to consider, most popular first. */
const CANDIDATE_PAGES = 10

/** How many requests or titles to work on at once. */
const CONCURRENCY = 10
