import type { Ratings } from "@/types"

/** Get the user rating from a TMDB result, if enough people have voted for it to mean something. */
export function getTmdbRatings(
  /** The rating fields of a TMDB result. */
  {
    vote_average: score,
    vote_count: votes,
  }: TmdbVotes,
): Ratings {
  if (score === undefined || votes === undefined || votes < MIN_VOTES) return {}
  return { tmdb: { score: Math.round(score * 10) / 10, votes } }
}

/** The fewest votes to count. With only a handful, TMDB averages are often 9 or 10. */
const MIN_VOTES = 50

/** The rating fields that TMDB includes in search, discover, and detail results. */
type TmdbVotes = {
  /** Average user rating from 0 to 10. */
  vote_average?: number
  /** How many people voted. */
  vote_count?: number
}
