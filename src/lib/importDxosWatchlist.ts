import { Schema } from "effect"
import { WatchlistItem, watchlistRecordId } from "@/schema/WatchlistItem"

/** Minimal write interface needed to import legacy DXOS watchlist records. */
export interface WatchlistImportTarget {
  /** Save one normalized record by ID. */
  set(id: string, record: WatchlistItem): Promise<unknown>
}

/** Result summary of a one-time DXOS watchlist import. */
export interface ImportDxosWatchlistResult {
  /** Number of items imported. */
  imported: number
  /** Number of invalid or duplicate entries skipped. */
  skipped: number
}

/**
 * Parse a legacy DXOS JSON export (array of WatchlistItem objects, or `{ items }` / `{ objects }`
 * wrapper) into validated hsync WatchlistItem records deduplicated by `mediaType-tmdbId`.
 */
export function parseDxosWatchlistExport(
  /** Parsed JSON value from a DXOS export file. */
  raw: unknown,
): { records: Array<{ id: string; data: WatchlistItem }>; skipped: number } {
  const list = extractCandidateArray(raw)
  const seen = new Set<string>()
  const records: Array<{ id: string; data: WatchlistItem }> = []
  let skipped = 0

  for (const entry of list) {
    if (!entry || typeof entry !== "object") {
      skipped++
      continue
    }
    const obj = entry as Record<string, unknown>
    const candidate: Record<string, unknown> = {
      tmdbId: obj.tmdbId,
      title: obj.title,
      mediaType: obj.mediaType,
      addedAt: typeof obj.addedAt === "string" ? obj.addedAt : new Date().toISOString(),
    }
    if (typeof obj.year === "number" && Number.isFinite(obj.year)) candidate.year = obj.year
    if (typeof obj.posterUrl === "string" && obj.posterUrl.length > 0) {
      candidate.posterUrl = obj.posterUrl
    }
    if (typeof obj.overview === "string" && obj.overview.length > 0) {
      candidate.overview = obj.overview
    }
    if (
      obj.normalizedScore === null ||
      (typeof obj.normalizedScore === "number" && Number.isFinite(obj.normalizedScore))
    ) {
      candidate.normalizedScore = obj.normalizedScore
    }
    if (obj.byPerson && typeof obj.byPerson === "object" && !Array.isArray(obj.byPerson)) {
      candidate.byPerson = obj.byPerson
    }

    try {
      const decoded = Schema.decodeUnknownSync(WatchlistItem)(candidate)
      const id = watchlistRecordId(decoded.mediaType, decoded.tmdbId)
      if (seen.has(id)) {
        skipped++
        continue
      }
      seen.add(id)
      records.push({ id, data: decoded })
    } catch {
      skipped++
    }
  }

  return { records, skipped }
}

/** Import a legacy DXOS watchlist export into an hsync collection. */
export async function importDxosWatchlist(
  /** Parsed JSON value from a DXOS export file. */
  raw: unknown,
  /** Target hsync collection. */
  target: WatchlistImportTarget,
): Promise<ImportDxosWatchlistResult> {
  const { records, skipped } = parseDxosWatchlistExport(raw)
  for (const { id, data } of records) {
    await target.set(id, data)
  }
  return { imported: records.length, skipped }
}

function extractCandidateArray(raw: unknown): unknown[] {
  if (Array.isArray(raw)) return raw
  if (raw && typeof raw === "object") {
    const obj = raw as Record<string, unknown>
    if (Array.isArray(obj.items)) return obj.items
    if (Array.isArray(obj.objects)) return obj.objects
    if (Array.isArray(obj.records)) return obj.records
  }
  throw new Error("Expected a JSON array or an object containing an `items` or `objects` array")
}
