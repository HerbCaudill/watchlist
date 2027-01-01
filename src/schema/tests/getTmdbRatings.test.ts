import { describe, expect, it } from "vitest"
import { getTmdbRatings } from "@/schema/getTmdbRatings"

describe("getTmdbRatings", () => {
  it("rounds the user rating to one decimal", () => {
    expect(getTmdbRatings({ vote_average: 8.433, vote_count: 26280 })).toEqual({
      tmdb: { score: 8.4, votes: 26280 },
    })
  })

  it("leaves out a rating from too few votes", () => {
    expect(getTmdbRatings({ vote_average: 10, vote_count: 49 })).toEqual({})
    expect(getTmdbRatings({ vote_average: 10, vote_count: 50 })).toEqual({
      tmdb: { score: 10, votes: 50 },
    })
  })

  it("leaves out a rating TMDB didn't send", () => {
    expect(getTmdbRatings({})).toEqual({})
  })
})
