import { OmdbResult } from "@/schema/OmdbResult"
import { Effect } from "@/lib/effect"
import { buildOmdbUrl } from "@/lib/buildOmdbUrl"
import { decodeJson } from "@/lib/decodeJson"
import { fetchJson } from "@/lib/fetchJson"
import { getRequiredApiKey } from "@/lib/getRequiredApiKey"
import { retryTransient } from "@/lib/retryTransient"

/** Fetch and decode OMDB ratings through the shared Effect data layer. */
export function fetchOmdbDataEffect(
  /** The IMDb ID to look up. */
  imdbId: string,
  /** Optional OMDB API key override. */
  apiKey?: string,
) {
  return Effect.gen(function* () {
    const resolvedApiKey = yield* getRequiredApiKey(
      apiKey,
      import.meta.env.VITE_OMDB_API_KEY,
      "OMDB",
    )
    const json = yield* retryTransient(fetchJson(buildOmdbUrl(imdbId, resolvedApiKey)))
    return yield* decodeJson(OmdbResult, json)
  })
}
