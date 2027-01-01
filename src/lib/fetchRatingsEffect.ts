import { Effect } from "@/lib/effect"
import { fetchImdbIdEffect } from "@/lib/fetchImdbIdEffect"
import { fetchOmdbDataEffect } from "@/lib/fetchOmdbDataEffect"
import type { ApiKeys } from "@/lib/apiTypes"
import type { MediaItem, Ratings } from "@/types"

/** Fetch a media item's ratings from OMDB, matched by IMDb ID. */
export function fetchRatingsEffect(
  /** The media item to look up. */
  item: MediaItem,
  /** Optional explicit API keys. */
  keys: ApiKeys = {},
) {
  return Effect.gen(function* () {
    const imdbId = yield* fetchImdbIdEffect(item.tmdbId, item.mediaType, keys.tmdbApiKey)

    // OMDB can also search by title and year, but it returns whichever title it likes best, so a
    // remake or a namesake's ratings show up as this one's. No rating is better than a wrong one.
    if (!imdbId) return {} as Ratings
    return yield* fetchOmdbDataEffect(imdbId, keys.omdbApiKey)
  })
}
