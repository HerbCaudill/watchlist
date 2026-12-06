import { readFileSync } from "node:fs"
import { PeerClient, exportJsonSchema } from "@herbcaudill/hsync/node"
import { parseDxosWatchlistExport } from "@/lib/importDxosWatchlist"
import { WatchlistItem } from "@/schema/WatchlistItem"

/**
 * One-time CLI importer: reads a DXOS Watchlist JSON export file and writes
 * each item into the local `hsync` peer's `watchlist.items` family collection.
 *
 * Usage:
 *   pnpm tsx scripts/importDxosWatchlist.ts <path-to-dxos-export.json> [--data-dir <dir>]
 */
async function main() {
  const args = process.argv.slice(2)
  const filePath = args.find(arg => !arg.startsWith("--"))
  const dataDirIdx = args.indexOf("--data-dir")
  const dataDir = dataDirIdx >= 0 ? args[dataDirIdx + 1] : undefined

  if (!filePath) {
    console.error("Usage: pnpm tsx scripts/importDxosWatchlist.ts <export.json> [--data-dir <dir>]")
    process.exit(1)
  }

  const raw = JSON.parse(readFileSync(filePath, "utf8"))
  const { records, skipped } = parseDxosWatchlistExport(raw)

  const peer = new PeerClient({ dataDir })
  await peer.call("collection.register", {
    appId: "watchlist",
    appName: "Watchlist",
    appDescription: "Movies and TV shows to watch together",
    name: "items",
    description: "Shared family watchlist with per-person watched and rating state",
    audience: "family",
    storage: "inline",
    schema: exportJsonSchema(WatchlistItem),
  })

  for (const { id, data } of records) {
    await peer.call("records.set", {
      appId: "watchlist",
      collection: "items",
      id,
      data,
    })
  }
  await peer.call("sync")

  console.log(`Imported ${records.length} watchlist items into hsync (${skipped} skipped).`)
}

void main().catch(err => {
  console.error(err instanceof Error ? err.message : String(err))
  process.exit(1)
})
