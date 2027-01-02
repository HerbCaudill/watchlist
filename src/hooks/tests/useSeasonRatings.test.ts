import { renderHook, waitFor } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { movieFixture, tvShowFixture } from "@/lib/fixtures"
import { useSeasonRatings } from "../useSeasonRatings"

describe("useSeasonRatings", () => {
  beforeEach(() => {
    localStorage.clear()
    vi.stubEnv("VITE_TMDB_API_KEY", "tmdb-key")
    vi.stubEnv("VITE_OMDB_API_KEY", "omdb-key")
    vi.stubGlobal("fetch", vi.fn())
  })

  it("averages each season's episodes, leaving out episodes and seasons without ratings", async () => {
    mockSeasons({ 1: ["9.0", "8.1"], 2: ["7.0", "N/A", "8.0"], 3: ["N/A"] })

    const { result } = renderHook(() => useSeasonRatings(tvShowFixture, 4))

    await waitFor(() =>
      expect(result.current).toEqual([
        { season: 1, score: 8.6 },
        { season: 2, score: 7.5 },
      ]),
    )
  })

  it("remembers the ratings until another season starts", async () => {
    mockSeasons({ 1: ["9.0"], 2: ["8.0"], 3: ["7.0"] })
    const first = renderHook(() => useSeasonRatings(tvShowFixture, 2))
    await waitFor(() => expect(first.result.current).toHaveLength(2))
    vi.mocked(fetch).mockClear()

    const second = renderHook(() => useSeasonRatings(tvShowFixture, 2))
    await waitFor(() => expect(second.result.current).toHaveLength(2))
    expect(fetch).not.toHaveBeenCalled()

    const third = renderHook(() => useSeasonRatings(tvShowFixture, 3))
    await waitFor(() => expect(third.result.current).toHaveLength(3))
  })

  it("keeps showing the last known ratings when they can't be looked up again", async () => {
    mockSeasons({ 1: ["9.0"], 2: ["8.0"] })
    const first = renderHook(() => useSeasonRatings(tvShowFixture, 2))
    await waitFor(() => expect(first.result.current).toHaveLength(2))

    // This is how OMDB answers once the day's requests have run out.
    const refused = { ok: false, status: 401, json: async () => ({}) } as Response
    vi.mocked(fetch).mockReset().mockResolvedValue(refused)
    const second = renderHook(() => useSeasonRatings(tvShowFixture, 3))

    await waitFor(() => expect(fetch).toHaveBeenCalled())
    expect(second.result.current).toHaveLength(2)
  })

  it.each([
    ["a movie", movieFixture, undefined],
    ["a show with one season, whose rating would be the show's", tvShowFixture, 1],
  ])("looks nothing up for %s", (_, title, seasons) => {
    const { result } = renderHook(() => useSeasonRatings(title, seasons))
    expect(result.current).toEqual([])
    expect(fetch).not.toHaveBeenCalled()
  })
})

/** Have OMDB know these seasons, and TMDB know the show's IMDb ID. */
function mockSeasons(
  /** Each season's episode ratings. */
  seasons: Record<string, string[]>,
) {
  vi.mocked(fetch).mockImplementation(async input => {
    const season = new URL(String(input)).searchParams.get("Season")
    const episodes = season && seasons[season]?.map(imdbRating => ({ imdbRating }))
    const body = !season
      ? { imdb_id: "tt0903747" }
      : episodes
        ? { Response: "True", Episodes: episodes }
        : { Response: "False", Error: "Series or season not found!" }
    return { ok: true, status: 200, json: async () => body } as Response
  })
}
