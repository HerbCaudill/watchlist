import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { Effect } from "@/lib/effect"
import { discoverTmdb } from "@/lib/discoverTmdb"
import { fetchImdbIdEffect } from "@/lib/fetchImdbIdEffect"
import { isRetryableApiError } from "@/lib/isRetryableApiError"

describe("Effect data layer", () => {
  beforeEach(() => {
    localStorage.clear()
    vi.stubGlobal("fetch", vi.fn())
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it("constructs TMDB movie and TV discover URLs with media-specific date filters", async () => {
    vi.mocked(fetch).mockResolvedValue({
      ok: true,
      status: 200,
      json: () => Promise.resolve({ page: 1, results: [], total_pages: 1, total_results: 0 }),
    } as Response)

    await Effect.runPromise(
      discoverTmdb("movie", {
        apiKey: "tmdb-key",
        page: 2,
        fromDate: "2026-01-01",
        toDate: "2026-12-31",
      }),
    )
    await Effect.runPromise(
      discoverTmdb("tv", {
        apiKey: "tmdb-key",
        page: 3,
        fromDate: "2026-01-01",
        toDate: "2026-12-31",
      }),
    )

    expect(fetch).toHaveBeenNthCalledWith(
      1,
      "https://api.themoviedb.org/3/discover/movie?api_key=tmdb-key&page=2&sort_by=popularity.desc&vote_count.gte=100&include_adult=false&language=en-US&include_video=false&primary_release_date.gte=2026-01-01&primary_release_date.lte=2026-12-31",
    )
    expect(fetch).toHaveBeenNthCalledWith(
      2,
      "https://api.themoviedb.org/3/discover/tv?api_key=tmdb-key&page=3&sort_by=popularity.desc&vote_count.gte=50&include_adult=false&language=en-US&first_air_date.gte=2026-01-01&first_air_date.lte=2026-12-31",
    )
  })

  it("ignores whitespace around an API key", async () => {
    vi.mocked(fetch).mockResolvedValue({
      ok: true,
      status: 200,
      json: () => Promise.resolve({ imdb_id: "tt0137523" }),
    } as Response)

    await Effect.runPromise(fetchImdbIdEffect(550, "movie", "tmdb-key\n"))

    expect(fetch).toHaveBeenCalledWith(
      "https://api.themoviedb.org/3/movie/550/external_ids?api_key=tmdb-key",
    )
  })

  it("waits and tries again when it's asking too fast", async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce({ ok: false, status: 429 } as Response)
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: () => Promise.resolve({ imdb_id: "tt0137523" }),
      } as Response)

    await expect(Effect.runPromise(fetchImdbIdEffect(550, "movie", "tmdb-key"))).resolves.toBe(
      "tt0137523",
    )
  })

  it("classifies transient failures as retryable and config/schema failures as non-retryable", () => {
    expect(isRetryableApiError({ _tag: "NetworkError", message: "offline" })).toBe(true)
    expect(isRetryableApiError({ _tag: "StatusError", status: 503, message: "unavailable" })).toBe(
      true,
    )
    expect(isRetryableApiError({ _tag: "StatusError", status: 404, message: "missing" })).toBe(
      false,
    )
    expect(isRetryableApiError({ _tag: "ConfigError", message: "missing key" })).toBe(false)
    expect(isRetryableApiError({ _tag: "SchemaError", message: "bad shape" })).toBe(false)
  })

  it("retries transient status failures before succeeding", async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce({
        ok: false,
        status: 503,
        json: () => Promise.resolve({}),
      } as Response)
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: () => Promise.resolve({ page: 1, results: [], total_pages: 1, total_results: 0 }),
      } as Response)

    await expect(Effect.runPromise(discoverTmdb("movie", { apiKey: "tmdb-key" }))).resolves.toEqual(
      [],
    )
    expect(fetch).toHaveBeenCalledTimes(2)
  })

  it("fails with a typed schema error when decoded JSON has the wrong shape", async () => {
    vi.mocked(fetch).mockResolvedValue({
      ok: true,
      status: 200,
      json: () => Promise.resolve({ bad: "data" }),
    } as Response)

    await expect(
      Effect.runPromise(Effect.flip(discoverTmdb("movie", { apiKey: "tmdb-key" }))),
    ).resolves.toMatchObject({ _tag: "SchemaError" })
  })
})
