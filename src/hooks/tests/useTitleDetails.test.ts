import { renderHook, waitFor } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { movieFixture, tvShowFixture } from "@/lib/fixtures"
import { useTitleDetails } from "../useTitleDetails"

describe("useTitleDetails", () => {
  beforeEach(() => {
    localStorage.clear()
    vi.stubEnv("VITE_TMDB_API_KEY", "tmdb-key")
    vi.stubGlobal("fetch", vi.fn())
  })

  it("finds a movie's length, directors, and cast", async () => {
    mockResponse({
      runtime: 139,
      credits: {
        cast: [
          { id: 819, name: "Edward Norton", character: "Narrator", profile_path: "/norton.jpg" },
          { id: 7470, name: "Meat Loaf", character: "", profile_path: null },
        ],
        crew: [
          { name: "Jim Uhls", job: "Screenplay" },
          { name: "David Fincher", job: "Director" },
        ],
      },
    })

    const { result } = renderHook(() => useTitleDetails(movieFixture))

    await waitFor(() =>
      expect(result.current).toEqual({
        runtime: 139,
        makers: ["David Fincher"],
        cast: [
          {
            id: 819,
            name: "Edward Norton",
            character: "Narrator",
            photoUrl: "https://image.tmdb.org/t/p/w185/norton.jpg",
          },
          { id: 7470, name: "Meat Loaf" },
        ],
      }),
    )
  })

  it("finds a show's creators and cast, and counts only the seasons that have started", async () => {
    mockResponse({
      created_by: [{ name: "Vince Gilligan" }],
      seasons: [
        { season_number: 0, air_date: "2009-02-17" },
        { season_number: 1, air_date: "2008-01-20" },
        { season_number: 2, air_date: "2009-03-08" },
        { season_number: 3, air_date: "2999-01-01" },
        { season_number: 4, air_date: null },
      ],
      aggregate_credits: {
        cast: [
          {
            id: 17419,
            name: "Bryan Cranston",
            profile_path: null,
            roles: [{ character: "Walter White" }, { character: "Heisenberg" }],
          },
        ],
      },
    })

    const { result } = renderHook(() => useTitleDetails(tvShowFixture))

    await waitFor(() =>
      expect(result.current).toEqual({
        seasons: 2,
        makers: ["Vince Gilligan"],
        cast: [{ id: 17419, name: "Bryan Cranston", character: "Walter White" }],
      }),
    )
  })

  it("remembers what it found for the next visit", async () => {
    mockResponse({ runtime: 139, credits: { cast: [], crew: [] } })
    const first = renderHook(() => useTitleDetails(movieFixture))
    await waitFor(() => expect(first.result.current).toBeDefined())
    vi.mocked(fetch).mockClear()

    const second = renderHook(() => useTitleDetails(movieFixture))

    await waitFor(() => expect(second.result.current?.runtime).toBe(139))
    expect(fetch).not.toHaveBeenCalled()
  })
})

/** Have TMDB answer every request with this. */
function mockResponse(
  /** The response body. */
  body: unknown,
) {
  vi.mocked(fetch).mockResolvedValue({ ok: true, status: 200, json: async () => body } as Response)
}
