import { TmdbExternalIdsResult } from "@/schema/TmdbExternalIdsResult"
import { Effect } from "@/lib/effect"
import { buildTmdbExternalIdsUrl } from "@/lib/buildTmdbExternalIdsUrl"
import { decodeJson } from "@/lib/decodeJson"
import { fetchJson } from "@/lib/fetchJson"
import { getRequiredApiKey } from "@/lib/getRequiredApiKey"
import { retryTransient } from "@/lib/retryTransient"
import type { MediaType } from "@/types"

/** Fetch a media item's IMDb ID from TMDB, or `undefined` if TMDB doesn't have one. */
export function fetchImdbIdEffect(
  /** The TMDB ID of the media item. */
  tmdbId: number,
  /** Whether the item is a movie or TV show. */
  mediaType: MediaType,
  /** Optional TMDB API key override. */
  apiKey?: string,
) {
  return Effect.gen(function* () {
    const resolvedApiKey = yield* getRequiredApiKey(
      apiKey,
      import.meta.env.VITE_TMDB_API_KEY,
      "TMDB",
    )
    const json = yield* retryTransient(
      fetchJson(buildTmdbExternalIdsUrl(tmdbId, mediaType, resolvedApiKey)),
    )
    const { imdb_id } = yield* decodeJson(TmdbExternalIdsResult, json)
    return imdb_id || undefined
  })
}
