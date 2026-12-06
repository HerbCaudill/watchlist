import { describe, expect, it, vi } from "vitest"
import { importDxosWatchlist, parseDxosWatchlistExport } from "@/lib/importDxosWatchlist"

describe("importDxosWatchlist", () => {
  it("parses, deduplicates, and imports legacy DXOS watchlist records", async () => {
    const raw = {
      items: [
        {
          id: "dxos-1",
          tmdbId: 550,
          title: "Fight Club",
          year: 1999,
          mediaType: "movie",
          normalizedScore: 84,
          addedAt: "2025-01-15T12:00:00.000Z",
        },
        {
          // Duplicate TMDB movie should be skipped
          id: "dxos-dup",
          tmdbId: 550,
          title: "Fight Club",
          mediaType: "movie",
          addedAt: "2025-01-16T12:00:00.000Z",
        },
        {
          // Invalid entry missing required title should be skipped
          id: "dxos-bad",
          tmdbId: 999,
          mediaType: "movie",
        },
        {
          id: "dxos-2",
          tmdbId: 1396,
          title: "Breaking Bad",
          year: 2008,
          mediaType: "tv",
          addedAt: "2025-02-01T08:30:00.000Z",
        },
      ],
    }

    const parsed = parseDxosWatchlistExport(raw)
    expect(parsed.records).toHaveLength(2)
    expect(parsed.skipped).toBe(2)
    expect(parsed.records.map(r => r.id)).toEqual(["movie-550", "tv-1396"])

    const set = vi.fn(async () => {})
    const result = await importDxosWatchlist(raw, { set })
    expect(result).toEqual({ imported: 2, skipped: 2 })
    expect(set).toHaveBeenCalledTimes(2)
  })
})
