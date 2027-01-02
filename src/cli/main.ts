import { PeerClient, loadIdentityConfig, type CatchUpResult } from "@herbcaudill/hsync/node"
import { createPeerCollection } from "@/cli/createPeerCollection"
import { runWatchlistCli } from "@/cli/runWatchlistCli"
import { Effect, Result } from "@/lib/effect"
import { calculateNormalizedScore } from "@/lib/calculateNormalizedScore"
import { enrichMediaItemsEffect } from "@/lib/enrichMediaItemsEffect"
import { fetchRatingsEffect } from "@/lib/fetchRatingsEffect"
import { fetchTmdbDetailsEffect } from "@/lib/fetchTmdbDetailsEffect"
import { resolvePersonKey } from "@/lib/resolvePersonKey"
import { searchTmdbEffect } from "@/lib/searchTmdbEffect"
import type { MediaType, TitleRef } from "@/types"
import help from "./help.txt?raw"

/** Run the `watchlist` command against this machine's hsync peer and return its exit code. */
export async function main(
  /** Command-line arguments, starting with the command. */
  args: string[],
) {
  if (args.length === 0 || args[0] === "help" || args.includes("--help")) {
    await print(help)
    return 0
  }

  try {
    const peer = new PeerClient()
    const identity = loadIdentityConfig(peer.paths)
    if (!identity) {
      throw new Error("This machine isn't enrolled. It needs a device link from the Watchlist app.")
    }

    const { freshness } = await peer.call<{ freshness: CatchUpResult }>("sync", {
      appId: "watchlist",
      collection: "items",
      timeoutMs: CATCH_UP_TIMEOUT_MS,
    })
    const result = await runWatchlistCli(args, {
      collection: createPeerCollection(peer),
      personKey: resolvePersonKey(identity),
      search: (query, mediaType) => run(searchTmdbEffect(query, mediaType)),
      lookUp,
      getScores,
    })
    await print(`${JSON.stringify({ freshness, result }, null, 2)}\n`)
    return 0
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`)
    return 1
  }
}

/** Print some text, and wait until all of it has been read. The process exits right after, which would cut off the rest. */
function print(
  /** The text to print. */
  text: string,
) {
  return new Promise<void>((resolve, reject) => {
    process.stdout.write(text, error => (error ? reject(error) : resolve()))
  })
}

/** Look up a title on TMDB, with its score if that's available. */
async function lookUp(
  /** Whether it's a movie or a TV show. */
  mediaType: MediaType,
  /** Its TMDB ID. */
  tmdbId: number,
) {
  const title = await run(fetchTmdbDetailsEffect(tmdbId, mediaType))
  const [enriched] = await run(enrichMediaItemsEffect([title]))
  return Result.isSuccess(enriched) ? enriched.success : title
}

/** Look up titles' current scores. */
async function getScores(
  /** The titles. */
  titles: TitleRef[],
) {
  const ratings = await run(fetchRatingsEffect(titles))
  return new Map([...ratings].map(([id, found]) => [id, calculateNormalizedScore(found)]))
}

/** Run an API request, turning its typed failure into an ordinary error. */
function run<T>(
  /** The request to make. */
  effect: Effect.Effect<T, { message: string }>,
): Promise<T> {
  return Effect.runPromise(
    Effect.mapError(effect, ({ message }) => new Error(`Lookup failed: ${message}`)),
  )
}

/** How long to wait to hear from the sync server. Starting a peer and catching up takes about 2 seconds. */
const CATCH_UP_TIMEOUT_MS = 8_000
