import { Effect } from "@/lib/effect"
import { calculateNormalizedScore } from "@/lib/calculateNormalizedScore"
import { dedupeDiscoverItems } from "@/lib/dedupeDiscoverItems"
import { discoverTmdb } from "@/lib/discoverTmdb"
import { getCachedEnrichedMediaItem } from "@/lib/getCachedEnrichedMediaItem"
import { getDiscoverDateWindow } from "@/lib/getDiscoverDateWindow"
import { rankDiscoverItems } from "@/lib/rankDiscoverItems"
import { readDiscoverCache } from "@/lib/readDiscoverCache"
import { writeDiscoverCache } from "@/lib/writeDiscoverCache"
import type { ApiError, ApiKeys } from "@/lib/apiTypes"
import type { MediaItem, MediaType } from "@/types"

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
    const enriched = yield* Effect.forEach(candidates, enrichCandidate(keys), {
      concurrency: CONCURRENCY,
    })
    // When OMDB's daily limit runs out, nearly every lookup fails. TMDB's rating came with the
    // candidates, so rank those titles by that alone rather than leave them out.
    const ranked = rankDiscoverItems(
      candidates.map((item, i) => enriched[i] ?? scoreCandidate(item)),
    )

    // If any lookups failed, the list will do for now, but try again next time. The titles that
    // succeeded are cached individually, so only the missing ones are looked up again.
    const isComplete = !enriched.includes(null)
    if (isComplete || ranked.length > 0) writeDiscoverCache(mediaType, ranked, { isComplete })
    return ranked
  })
}

/** How many pages of 20 titles to consider, most popular first. */
const CANDIDATE_PAGES = 10

/** How many requests or titles to work on at once. */
const CONCURRENCY = 10

/** Score a candidate by the ratings it came with. */
function scoreCandidate(
  /** The candidate, as TMDB listed it. */
  item: MediaItem,
): MediaItem {
  return { ...item, normalizedScore: calculateNormalizedScore(item.ratings) }
}

/** Build a cache-aware enrichment effect that gives null for a candidate whose lookup fails. */
function enrichCandidate(
  /** Optional explicit API keys for tests and compatibility. */
  keys?: ApiKeys,
): (item: MediaItem) => Effect.Effect<MediaItem | null, never> {
  return item =>
    Effect.catch(
      getCachedEnrichedMediaItem(item, {
        tmdbApiKey: keys?.tmdbApiKey,
        omdbApiKey: keys?.omdbApiKey,
      }),
      (_error: ApiError) => Effect.succeed(null),
    )
}
