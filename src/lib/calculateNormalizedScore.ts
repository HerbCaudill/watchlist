import type { Ratings } from "@/types"

/**
 * Average the available scores (RT critics, Metacritic, IMDb, and TMDB) on a 0-100 scale, rounded.
 * Returns `null` if there aren't any.
 */
export function calculateNormalizedScore(
  /** Aggregated ratings from multiple review sources. */
  {
    rottenTomatoes,
    metacritic,
    imdb,
    tmdb,
  }: Ratings,
): number | null {
  const scores = [
    rottenTomatoes?.critics,
    metacritic,
    imdb && imdb.score * 10,
    tmdb && tmdb.score * 10,
  ].filter(score => score != null)

  if (scores.length === 0) return null

  // One source alone can be extreme on thin evidence, such as 100% on Rotten Tomatoes from a few
  // lukewarm reviews, so count a typical score alongside it until a second source backs it up.
  if (scores.length === 1) scores.push(TYPICAL_SCORE)

  return Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
}

/** Roughly what popular recent titles average across the four sources. */
const TYPICAL_SCORE = 70
