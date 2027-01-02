import { beforeEach, describe, expect, it, vi } from "vitest"
import { Effect } from "@/lib/effect"
import { fetchRatingsEffect } from "@/lib/fetchRatingsEffect"
import { mockMdblist } from "@/lib/tests/mockMdblist"
import type { TitleRef } from "@/types"

describe("fetchRatingsEffect", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn())
  })

  it("finds the ratings of movies and shows that share a TMDB ID", async () => {
    mockMdblist({
      movie: { 550: { tomatoes: 79, metacritic: 66, imdb: 8.8 } },
      show: { 550: { tomatoes: 96, imdb: 9.5 } },
    })

    const ratings = await fetchRatings([
      { mediaType: "movie", tmdbId: 550 },
      { mediaType: "tv", tmdbId: 550 },
    ])

    expect(ratings.get("movie-550")).toEqual({
      rottenTomatoes: { critics: 79 },
      metacritic: 66,
      imdb: { score: 8.8, votes: 1000 },
    })
    expect(ratings.get("tv-550")).toEqual({
      rottenTomatoes: { critics: 96 },
      imdb: { score: 9.5, votes: 1000 },
    })
  })

  it("gives no ratings to a title that isn't known, and ignores sources we don't use", async () => {
    mockMdblist({ movie: { 1: { letterboxd: 4.2, trakt: 80 } }, show: {} })

    const ratings = await fetchRatings([
      { mediaType: "movie", tmdbId: 1 },
      { mediaType: "movie", tmdbId: 2 },
    ])

    expect(ratings).toEqual(
      new Map([
        ["movie-1", {}],
        ["movie-2", {}],
      ]),
    )
  })

  it("asks for up to 200 titles at a time", async () => {
    mockMdblist({ movie: {}, show: {} })

    await fetchRatings(
      Array.from({ length: 201 }, (_, i) => ({ mediaType: "movie", tmdbId: i + 1 })),
    )

    const sizes = vi
      .mocked(fetch)
      .mock.calls.map(([, init]) => JSON.parse(String(init?.body)).ids.length)
    expect(sizes.sort()).toEqual([1, 200])
  })

  it("asks for nothing when there are no titles", async () => {
    expect(await fetchRatings([])).toEqual(new Map())
    expect(fetch).not.toHaveBeenCalled()
  })
})

/** Look up some titles' ratings. */
function fetchRatings(
  /** The titles. */
  titles: TitleRef[],
) {
  return Effect.runPromise(fetchRatingsEffect(titles, "mdblist-key"))
}
