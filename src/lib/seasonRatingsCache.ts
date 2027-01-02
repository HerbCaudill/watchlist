import { SEASON_RATINGS_CACHE_TTL_MS, SEASON_RATINGS_CACHE_VERSION } from "@/lib/constants"
import { createTitleCache } from "@/lib/createTitleCache"
import type { SeasonRating } from "@/types"

/** Cache of each show's season ratings. */
export const seasonRatingsCache = createTitleCache<CachedSeasonRatings>({
  prefix: "seasons",
  version: SEASON_RATINGS_CACHE_VERSION,
  ttlMs: SEASON_RATINGS_CACHE_TTL_MS,
})

/** A show's season ratings, as cached. */
type CachedSeasonRatings = {
  /** How many seasons the show had when they were looked up. */
  seasons: number
  /** The ratings that were found. */
  ratings: SeasonRating[]
}
