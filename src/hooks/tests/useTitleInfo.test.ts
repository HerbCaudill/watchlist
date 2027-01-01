import { renderHook, waitFor } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { movieFixture, tvShowFixture } from "@/lib/fixtures"
import { useTitleInfo } from "../useTitleInfo"

const netflix = { provider_id: 8, provider_name: "Netflix", logo_path: "/netflix.png" }
const hulu = { provider_id: 15, provider_name: "Hulu", logo_path: "/hulu.png" }

describe("useTitleInfo", () => {
  beforeEach(() => {
    localStorage.clear()
    vi.stubEnv("VITE_TMDB_API_KEY", "tmdb-key")
    vi.stubGlobal("fetch", vi.fn())
  })

  it("finds each title's details and the services that stream it in Spain", async () => {
    mockProviders({
      "movie/550": { ES: { flatrate: [netflix], rent: [hulu] }, US: { flatrate: [hulu] } },
      "tv/1396": { US: { flatrate: [hulu] } },
    })

    const { result } = renderHook(() => useTitleInfo([movieFixture, tvShowFixture]))

    await waitFor(() => expect(result.current.info.size).toBe(2))
    expect(result.current.info.get(movieFixture.id)).toEqual({
      genres: [{ id: 18, name: "Drama" }],
      popularity: 5,
      releaseDate: "1999-10-15",
      services: [{ id: 8, name: "Netflix", logoUrl: "https://image.tmdb.org/t/p/w92/netflix.png" }],
    })
    expect(result.current.info.get(tvShowFixture.id)?.services).toEqual([])
  })

  it("leaves out a title it couldn't look up", async () => {
    mockProviders({ "tv/1396": { ES: { flatrate: [netflix] } } })

    const { result } = renderHook(() => useTitleInfo([movieFixture, tvShowFixture]))

    await waitFor(() => expect(result.current.info.has(tvShowFixture.id)).toBe(true))
    expect(result.current.info.has(movieFixture.id)).toBe(false)
    await waitFor(() => expect(result.current.isLoading).toBe(false))
  })

  it("remembers what it found for the next visit", async () => {
    mockProviders({ "movie/550": { ES: { flatrate: [netflix] } } })
    const first = renderHook(() => useTitleInfo([movieFixture]))
    await waitFor(() => expect(first.result.current.info.size).toBe(1))
    vi.mocked(fetch).mockClear()

    const second = renderHook(() => useTitleInfo([movieFixture]))

    await waitFor(() => expect(second.result.current.info.size).toBe(1))
    expect(fetch).not.toHaveBeenCalled()
  })
})

/** Have TMDB know where these titles are available, and answer 404 for any others. */
function mockProviders(
  /** Availability by country, for each title's path. */
  titles: Record<string, unknown>,
) {
  vi.mocked(fetch).mockImplementation(async input => {
    const title = String(input).match(/3\/(\w+\/\d+)\?.*watch\/providers/)?.[1] ?? ""
    const results = titles[title]
    return {
      ok: results !== undefined,
      status: results === undefined ? 404 : 200,
      json: async () => ({
        genres: [{ id: 18, name: "Drama" }],
        popularity: 5,
        release_date: "1999-10-15",
        "watch/providers": { results },
      }),
    } as Response
  })
}
