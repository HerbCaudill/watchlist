import { useEffect, useState } from "react"
import { Effect } from "@/lib/effect"
import { fetchSeasonRatingsEffect } from "@/lib/fetchSeasonRatingsEffect"
import { seasonRatingsCache } from "@/lib/seasonRatingsCache"
import type { SeasonRating, TitleRef } from "@/types"

/** Hook for looking up how each of a show's seasons is rated. What was known last time is used while it's looked up again. */
export function useSeasonRatings(
  /** The title to look up. */
  { mediaType, tmdbId }: TitleRef,
  /** How many seasons it has. Undefined for a movie, or while it isn't known. */
  seasons = 0,
) {
  const [ratings, setRatings] = useState<SeasonRating[]>([])

  useEffect(() => {
    // A lone season's rating would only repeat the show's own.
    if (seasons < 2) {
      setRatings([])
      return
    }

    const show = { mediaType, tmdbId }
    setRatings(seasonRatingsCache.read(show, { allowExpired: true })?.ratings ?? [])
    if (seasonRatingsCache.read(show)?.seasons === seasons) return

    const controller = new AbortController()
    const { signal } = controller
    const load = Effect.map(fetchSeasonRatingsEffect(show, seasons), found => {
      seasonRatingsCache.write(show, { seasons, ratings: found })
      if (!signal.aborted) setRatings(found)
    })
    // The page works without these, so a failure keeps what we have until the next visit.
    void Effect.runPromiseExit(load, { signal })

    return () => controller.abort()
  }, [mediaType, tmdbId, seasons])

  return ratings
}
