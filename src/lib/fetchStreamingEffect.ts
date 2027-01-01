import { TmdbWatchProvidersResult } from "@/schema/TmdbWatchProvidersResult"
import { Effect } from "@/lib/effect"
import { buildTmdbWatchProvidersUrl } from "@/lib/buildTmdbWatchProvidersUrl"
import { STREAMING_COUNTRY } from "@/lib/constants"
import { decodeJson } from "@/lib/decodeJson"
import { fetchJson } from "@/lib/fetchJson"
import { getRequiredApiKey } from "@/lib/getRequiredApiKey"
import { retryTransient } from "@/lib/retryTransient"
import type { MediaItem, StreamingService } from "@/types"

/** Fetch every subscription service that streams a title in our country. TMDB gets this from JustWatch. */
export function fetchStreamingEffect(
  /** The title to look up. */
  {
    mediaType,
    tmdbId,
  }: Pick<MediaItem, "mediaType" | "tmdbId">,
) {
  return Effect.gen(function* () {
    const apiKey = yield* getRequiredApiKey(undefined, import.meta.env.VITE_TMDB_API_KEY, "TMDB")
    const json = yield* retryTransient(
      fetchJson(buildTmdbWatchProvidersUrl(tmdbId, mediaType, apiKey)),
    )
    const { results } = yield* decodeJson(TmdbWatchProvidersResult, json)
    return (results[STREAMING_COUNTRY]?.flatrate ?? []).map(
      (provider): StreamingService => ({
        id: provider.provider_id,
        name: provider.provider_name,
        logoUrl: `https://image.tmdb.org/t/p/w92${provider.logo_path}`,
      }),
    )
  })
}
