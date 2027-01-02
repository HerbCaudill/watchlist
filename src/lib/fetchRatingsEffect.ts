import { MdblistResult } from "@/schema/MdblistResult"
import { watchlistRecordId } from "@/schema/WatchlistItem"
import { buildMdblistUrl } from "@/lib/buildMdblistUrl"
import { decodeJson } from "@/lib/decodeJson"
import { Effect } from "@/lib/effect"
import { fetchJson } from "@/lib/fetchJson"
import { getRequiredApiKey } from "@/lib/getRequiredApiKey"
import { retryTransient } from "@/lib/retryTransient"
import type { MediaType, Ratings, TitleRef } from "@/types"

/** Fetch titles' ratings from MDBList, by media item ID. Takes one request per 200 movies or shows. */
export function fetchRatingsEffect(
  /** The titles to look up. */
  titles: TitleRef[],
  /** Optional MDBList API key override. */
  apiKey?: string,
) {
  return Effect.gen(function* () {
    const key = yield* getRequiredApiKey(apiKey, import.meta.env.VITE_MDBLIST_API_KEY, "MDBList")
    const batches = MEDIA_TYPES.flatMap(mediaType => {
      const ids = titles.filter(title => title.mediaType === mediaType).map(title => title.tmdbId)
      return toBatches(ids).map(ids => ({ mediaType, ids }))
    })

    const found = yield* Effect.forEach(
      batches,
      ({ mediaType, ids }) =>
        Effect.gen(function* () {
          const json = yield* retryTransient(
            fetchJson(buildMdblistUrl(mediaType, key), {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ ids }),
            }),
          )
          const results = yield* decodeJson(MdblistResult, json)
          const ratings = new Map(results.map(({ ids, ratings }) => [ids.tmdb, ratings]))
          return ids.map(
            id => [watchlistRecordId(mediaType, id), toRatings(ratings.get(id))] as const,
          )
        }),
      { concurrency: "unbounded" },
    )
    return new Map(found.flat())
  })
}

/** Split a list of IDs into batches. */
function toBatches(
  /** The IDs. */
  ids: number[],
): number[][] {
  return Array.from({ length: Math.ceil(ids.length / BATCH_SIZE) }, (_, i) =>
    ids.slice(i * BATCH_SIZE, (i + 1) * BATCH_SIZE),
  )
}

/** Pick out the ratings we use. */
function toRatings(
  /** A title's rating from each source, or nothing if the title isn't known. */
  sources: (typeof MdblistResult.Type)[number]["ratings"] = [],
): Ratings {
  const find = (/** The source's name. */ name: string) =>
    sources.find(({ source, value }) => source === name && value !== null)
  const critics = find("tomatoes")?.value
  const metacritic = find("metacritic")?.value
  const imdb = find("imdb")
  return {
    ...(critics != null && { rottenTomatoes: { critics } }),
    ...(metacritic != null && { metacritic }),
    ...(imdb?.value != null && { imdb: { score: imdb.value, votes: imdb.votes ?? 0 } }),
  }
}

/** The most titles MDBList looks up at once. */
const BATCH_SIZE = 200

const MEDIA_TYPES: MediaType[] = ["movie", "tv"]
