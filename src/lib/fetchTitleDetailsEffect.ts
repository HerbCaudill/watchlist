import { TmdbMovieDetailsResult, TmdbTvDetailsResult } from "@/schema/TmdbTitleDetailsResult"
import { Effect } from "@/lib/effect"
import { buildTmdbDetailUrl } from "@/lib/buildTmdbDetailUrl"
import { decodeJson } from "@/lib/decodeJson"
import { fetchJson } from "@/lib/fetchJson"
import { getRequiredApiKey } from "@/lib/getRequiredApiKey"
import { retryTransient } from "@/lib/retryTransient"
import type { CastMember, TitleDetails, TitleRef } from "@/types"

/** Fetch what only the detail page shows: a title's length, who made it, and who's in it. */
export function fetchTitleDetailsEffect(
  /** The title to look up. */
  {
    mediaType,
    tmdbId,
  }: TitleRef,
) {
  return Effect.gen(function* () {
    const apiKey = yield* getRequiredApiKey(undefined, import.meta.env.VITE_TMDB_API_KEY, "TMDB")
    const credits = mediaType === "movie" ? "credits" : "aggregate_credits"
    const url = `${buildTmdbDetailUrl(tmdbId, mediaType, apiKey)}&append_to_response=${credits}`
    const json = yield* retryTransient(fetchJson(url))

    if (mediaType === "movie") {
      const { runtime, credits } = yield* decodeJson(TmdbMovieDetailsResult, json)
      return {
        runtime: runtime || undefined,
        makers: credits.crew.filter(({ job }) => job === "Director").map(({ name }) => name),
        cast: credits.cast
          .slice(0, CAST_SIZE)
          .map(person => toCastMember(person, person.character)),
      } satisfies TitleDetails as TitleDetails
    }

    const { created_by, seasons, aggregate_credits } = yield* decodeJson(TmdbTvDetailsResult, json)
    const today = new Date().toISOString().slice(0, 10)
    const started = seasons.filter(
      ({ season_number, air_date }) => season_number > 0 && air_date && air_date <= today,
    )
    return {
      seasons: started.length || undefined,
      makers: created_by.map(({ name }) => name),
      cast: aggregate_credits.cast
        .slice(0, CAST_SIZE)
        .map(person => toCastMember(person, person.roles[0]?.character)),
    } satisfies TitleDetails as TitleDetails
  })
}

/** Convert a person in TMDB's credits to a cast member. */
function toCastMember(
  /** The person. */
  { id, name, profile_path }: { id: number; name: string; profile_path: string | null },
  /** Who they play. */
  character?: string,
): CastMember {
  return {
    id,
    name,
    character: character || undefined,
    photoUrl: profile_path ? `https://image.tmdb.org/t/p/w185${profile_path}` : undefined,
  }
}

/** How many of the cast to keep. Full lists run to hundreds of people, most of them in one scene. */
const CAST_SIZE = 12
