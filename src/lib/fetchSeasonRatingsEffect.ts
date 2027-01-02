import { OmdbSeasonResult } from "@/schema/OmdbSeasonResult"
import { Effect } from "@/lib/effect"
import { buildOmdbUrl } from "@/lib/buildOmdbUrl"
import { decodeJson } from "@/lib/decodeJson"
import { fetchImdbIdEffect } from "@/lib/fetchImdbIdEffect"
import { fetchJson } from "@/lib/fetchJson"
import { getRequiredApiKey } from "@/lib/getRequiredApiKey"
import { retryTransient } from "@/lib/retryTransient"
import type { SeasonRating, TitleRef } from "@/types"

/** Fetch the average IMDb score of each season's episodes. Takes one OMDB request per season. */
export function fetchSeasonRatingsEffect(
  /** The show to look up. */
  { mediaType, tmdbId }: TitleRef,
  /** How many seasons it has. */
  seasons: number,
) {
  return Effect.gen(function* () {
    const apiKey = yield* getRequiredApiKey(undefined, import.meta.env.VITE_OMDB_API_KEY, "OMDB")
    const imdbId = yield* fetchImdbIdEffect(tmdbId, mediaType)
    if (!imdbId) return []

    const ratings = yield* Effect.forEach(
      Array.from({ length: seasons }, (_, i) => i + 1),
      season =>
        Effect.gen(function* () {
          const json = yield* retryTransient(fetchJson(buildOmdbUrl(imdbId, apiKey, season)))
          const { Episodes = [] } = yield* decodeJson(OmdbSeasonResult, json)
          const scores = Episodes.map(({ imdbRating }) => Number(imdbRating)).filter(
            Number.isFinite,
          )
          return { season, score: average(scores) }
        }),
      { concurrency: 5 },
    )
    return ratings.filter((rating): rating is SeasonRating => rating.score !== undefined)
  })
}

/** Average some scores, rounded to one decimal. Undefined if there aren't any. */
function average(
  /** The scores. */
  scores: number[],
) {
  if (scores.length === 0) return undefined
  return Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10
}
