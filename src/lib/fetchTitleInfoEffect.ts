import { TmdbTitleInfoResult } from "@/schema/TmdbTitleInfoResult"
import { Effect } from "@/lib/effect"
import { buildTmdbDetailUrl } from "@/lib/buildTmdbDetailUrl"
import { STREAMING_COUNTRY } from "@/lib/constants"
import { decodeJson } from "@/lib/decodeJson"
import { fetchJson } from "@/lib/fetchJson"
import { getRequiredApiKey } from "@/lib/getRequiredApiKey"
import { retryTransient } from "@/lib/retryTransient"
import type { MediaItem, TitleInfo } from "@/types"

/** Fetch what a title can be filtered and sorted by, including every subscription service that streams it in our country. */
export function fetchTitleInfoEffect(
  /** The title to look up. */
  {
    mediaType,
    tmdbId,
  }: Pick<MediaItem, "mediaType" | "tmdbId">,
) {
  return Effect.gen(function* () {
    const apiKey = yield* getRequiredApiKey(undefined, import.meta.env.VITE_TMDB_API_KEY, "TMDB")
    const url = `${buildTmdbDetailUrl(tmdbId, mediaType, apiKey)}&append_to_response=watch/providers`
    const json = yield* retryTransient(fetchJson(url))
    const result = yield* decodeJson(TmdbTitleInfoResult, json)
    const providers = result["watch/providers"].results[STREAMING_COUNTRY]?.flatrate ?? []

    return {
      genres: [...result.genres],
      popularity: result.popularity,
      releaseDate: result.release_date || result.first_air_date || undefined,
      services: providers.map(provider => ({
        id: provider.provider_id,
        name: provider.provider_name,
        logoUrl: `https://image.tmdb.org/t/p/w92${provider.logo_path}`,
      })),
    } satisfies TitleInfo as TitleInfo
  })
}
