import { vi } from "vitest"

/** Have a stubbed `fetch` answer MDBList requests with these ratings, and any others with `other`. */
export function mockMdblist(
  /** Each known title's ratings by source, by TMDB ID. */
  titles: Record<"movie" | "show", Record<number, Record<string, number | null>>>,
  /** The body of the response to anything else, by URL. */
  other: (url: string) => unknown = () => ({ results: [] }),
) {
  vi.mocked(fetch).mockImplementation(async (input, init) => {
    const url = String(input)
    const body = url.includes("mdblist") ? answer(url, String(init?.body)) : other(url)
    return { ok: true, status: 200, json: async () => body } as Response
  })

  /** Answer a batch request the way MDBList does, leaving out titles it doesn't know. */
  const answer = (
    /** The request's URL. */ url: string,
    /** The request's body. */ body: string,
  ) => {
    const known = titles[url.includes("/show") ? "show" : "movie"]
    return (JSON.parse(body) as { ids: number[] }).ids
      .filter(id => known[id])
      .map(id => ({
        ids: { tmdb: id },
        ratings: Object.entries(known[id]).map(([source, value]) => ({
          source,
          value,
          votes: value === null ? null : 1000,
        })),
      }))
  }
}
