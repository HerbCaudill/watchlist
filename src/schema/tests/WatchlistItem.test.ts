import { Schema } from "effect"
import { describe, expect, it } from "vitest"
import { exportJsonSchema } from "@herbcaudill/hsync"
import { WatchlistItem, watchlistRecordId } from "../WatchlistItem"

describe("WatchlistItem", () => {
  it("exports a Draft 2020-12 JSON Schema with field descriptions", () => {
    const jsonSchema = exportJsonSchema(WatchlistItem)
    expect(jsonSchema.$schema).toBe("https://json-schema.org/draft/2020-12/schema")
    expect(jsonSchema.title).toBe("WatchlistItem")
    expect(jsonSchema.properties?.title?.description).toBeTruthy()
    expect(jsonSchema.properties?.byPerson?.description).toBeTruthy()
  })

  it("decodes a valid movie item with per-person watch state", () => {
    const input = {
      tmdbId: 550,
      title: "Fight Club",
      year: 1999,
      posterUrl: "https://image.tmdb.org/t/p/w500/poster.jpg",
      mediaType: "movie" as const,
      overview:
        "An insomniac office worker and a devil-may-care soap maker form an underground fight club.",
      normalizedScore: 84,
      addedAt: "2025-01-15T12:00:00.000Z",
      byPerson: {
        herb: { watched: true, watchedAt: "2025-01-20T20:00:00.000Z", rating: 5 },
        lynne: { watched: false },
      },
    }

    const decoded = Schema.decodeUnknownSync(WatchlistItem)(input)
    expect(decoded.tmdbId).toBe(550)
    expect(decoded.title).toBe("Fight Club")
    expect(decoded.year).toBe(1999)
    expect(decoded.mediaType).toBe("movie")
    expect(decoded.normalizedScore).toBe(84)
    expect(decoded.byPerson?.herb?.watched).toBe(true)
    expect(decoded.byPerson?.herb?.rating).toBe(5)
    expect(decoded.byPerson?.lynne?.watched).toBe(false)
  })

  it("allows optional fields to be omitted and normalizedScore to be null", () => {
    const decoded = Schema.decodeUnknownSync(WatchlistItem)({
      tmdbId: 100,
      title: "No Score Movie",
      mediaType: "movie",
      normalizedScore: null,
      addedAt: "2025-04-01T00:00:00.000Z",
    })
    expect(decoded.normalizedScore).toBeNull()
    expect(decoded.year).toBeUndefined()
    expect(decoded.byPerson).toBeUndefined()
  })

  it("rejects invalid mediaType, non-numeric tmdbId, and missing required fields", () => {
    expect(() =>
      Schema.decodeUnknownSync(WatchlistItem)({
        tmdbId: 1,
        title: "Bad Type",
        mediaType: "documentary",
        addedAt: "2025-01-01T00:00:00.000Z",
      }),
    ).toThrow()

    expect(() =>
      Schema.decodeUnknownSync(WatchlistItem)({
        tmdbId: "not-a-number",
        title: "Bad ID",
        mediaType: "movie",
        addedAt: "2025-01-01T00:00:00.000Z",
      }),
    ).toThrow()

    expect(() =>
      Schema.decodeUnknownSync(WatchlistItem)({
        tmdbId: 1,
        mediaType: "movie",
        addedAt: "2025-01-01T00:00:00.000Z",
      }),
    ).toThrow()
  })

  it("builds stable record IDs", () => {
    expect(watchlistRecordId("movie", 550)).toBe("movie-550")
    expect(watchlistRecordId("tv", 1396)).toBe("tv-1396")
  })
})
