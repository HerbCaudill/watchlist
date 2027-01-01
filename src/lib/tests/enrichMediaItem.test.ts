import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { enrichMediaItem } from "../enrichMediaItem"
import type { MediaItem } from "@/types"

/** A bare media item with no ratings, as returned from TMDB search. */
const bareItem: MediaItem = {
  id: "movie-550",
  tmdbId: 550,
  title: "Fight Club",
  year: 1999,
  posterUrl: "https://image.tmdb.org/t/p/w500/pB8BM7pdSp6B6Ih7QZ4DrQ3PmJK.jpg",
  mediaType: "movie",
  overview: "An insomniac and a soap salesman start an underground fight club.",
  ratings: {},
}

describe("enrichMediaItem", () => {
  beforeEach(() => {
    localStorage.clear()
    vi.stubEnv("VITE_OMDB_API_KEY", "test-omdb-key")
    vi.stubEnv("VITE_TMDB_API_KEY", "test-tmdb-key")
    vi.stubGlobal("fetch", vi.fn())
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it("adds ratings, a score, and a trailer", async () => {
    mockApis({
      externalIds: { imdb_id: "tt0137523" },
      omdb: {
        Ratings: [
          { Source: "Rotten Tomatoes", Value: "79%" },
          { Source: "Metacritic", Value: "66/100" },
        ],
        imdbRating: "8.8",
        imdbVotes: "2,200,000",
      },
      videos: [{ key: "dQw4w9WgXcQ", site: "YouTube", type: "Trailer", official: true }],
    })

    expect(await enrichMediaItem(bareItem)).toEqual({
      ...bareItem,
      ratings: {
        rottenTomatoes: { critics: 79 },
        metacritic: 66,
        imdb: { score: 8.8, votes: 2200000 },
      },
      normalizedScore: 78,
      trailerKey: "dQw4w9WgXcQ",
    })
    expect(requestedUrls()).toContain("https://www.omdbapi.com/?apikey=test-omdb-key&i=tt0137523")
  })

  it("keeps the TMDB rating alongside OMDB's", async () => {
    mockApis({
      externalIds: { imdb_id: "tt0137523" },
      omdb: {
        Ratings: [{ Source: "Rotten Tomatoes", Value: "100%" }],
        imdbRating: "N/A",
        imdbVotes: "N/A",
      },
    })

    const result = await enrichMediaItem({
      ...bareItem,
      ratings: { tmdb: { score: 7.2, votes: 192 } },
    })

    expect(result.ratings).toEqual({
      rottenTomatoes: { critics: 100 },
      tmdb: { score: 7.2, votes: 192 },
    })
    expect(result.normalizedScore).toBe(86)
  })

  it("does not mutate the original item", async () => {
    mockApis({ externalIds: { imdb_id: "tt0137523" } })
    const original = { ...bareItem }

    await enrichMediaItem(bareItem)

    expect(bareItem).toEqual(original)
  })

  it("looks up a TV show by its own IMDb ID", async () => {
    mockApis({
      externalIds: { imdb_id: "tt0903747" },
      omdb: { Ratings: [], imdbRating: "9.5", imdbVotes: "2,000,000" },
      videos: [{ key: "xyz789", site: "YouTube", type: "Trailer", official: false }],
    })

    const result = await enrichMediaItem({
      ...bareItem,
      id: "tv-1396",
      tmdbId: 1396,
      title: "Breaking Bad",
      year: 2008,
      mediaType: "tv",
    })

    expect(requestedUrls()).toContain(
      "https://api.themoviedb.org/3/tv/1396/external_ids?api_key=test-tmdb-key",
    )
    expect(requestedUrls()).toContain("https://www.omdbapi.com/?apikey=test-omdb-key&i=tt0903747")
    expect(result.ratings).toEqual({ imdb: { score: 9.5, votes: 2000000 } })
    expect(result.trailerKey).toBe("xyz789")
  })

  it("leaves a title without an IMDb ID unrated instead of guessing by name", async () => {
    mockApis({
      externalIds: { imdb_id: null },
      omdb: { Ratings: [], imdbRating: "3.7", imdbVotes: "12" },
    })

    const result = await enrichMediaItem(bareItem)

    expect(result.ratings).toEqual({})
    expect(result.normalizedScore).toBeNull()
  })
})

/** Answer TMDB and OMDB requests by URL. */
function mockApis({
  externalIds,
  omdb = { Ratings: [], imdbRating: "N/A", imdbVotes: "N/A" },
  videos = [],
}: {
  /** Body of TMDB's external IDs response. */
  externalIds: unknown
  /** Body of OMDB's response. */
  omdb?: unknown
  /** Videos in TMDB's response. */
  videos?: unknown[]
}) {
  vi.mocked(fetch).mockImplementation(async input => {
    const url = String(input)
    const body = url.includes("omdbapi.com")
      ? omdb
      : url.includes("/external_ids")
        ? externalIds
        : { results: videos }
    return { ok: true, status: 200, json: async () => body } as Response
  })
}

/** Every URL fetched so far. */
function requestedUrls() {
  return vi.mocked(fetch).mock.calls.map(([input]) => String(input))
}
