import { useEffect, useState } from "react"
import { Effect } from "@/lib/effect"
import { fetchStreamingEffect } from "@/lib/fetchStreamingEffect"
import { streamingCache } from "@/lib/streamingCache"
import type { MediaItem, StreamingByTitle, StreamingService } from "@/types"

/** Hook for finding out which services stream each title. Results arrive in batches, in the order of the list. */
export function useStreaming(
  /** The titles to look up. */
  items: MediaItem[],
): StreamingByTitle {
  const [streaming, setStreaming] = useState<StreamingByTitle>(new Map())
  const ids = items.map(item => item.id).join()

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller

    const cached = items.map((item): Result => [item.id, streamingCache.read(item)])
    setStreaming(new Map(cached.filter(isFound)))

    const missing = items.filter((_, i) => cached[i][1] === null)
    const batches = Array.from({ length: Math.ceil(missing.length / BATCH_SIZE) }, (_, i) =>
      missing.slice(i * BATCH_SIZE, (i + 1) * BATCH_SIZE),
    )
    const loadBatch = (batch: MediaItem[]) =>
      Effect.map(Effect.forEach(batch, lookUp, { concurrency: "unbounded" }), results => {
        if (!signal.aborted) {
          setStreaming(previous => new Map([...previous, ...results.filter(isFound)]))
        }
      })
    void Effect.runPromiseExit(Effect.forEach(batches, loadBatch), { signal })

    return () => controller.abort()
  }, [ids])

  return streaming
}

/** Look up one title and cache the answer. A failure leaves it unknown, to be tried again next time. */
function lookUp(
  /** The title to look up. */
  item: MediaItem,
): Effect.Effect<Result> {
  return fetchStreamingEffect(item).pipe(
    Effect.map((services): Result => {
      streamingCache.write(item, services)
      return [item.id, services]
    }),
    Effect.catch(() => Effect.succeed<Result>([item.id, null])),
  )
}

/** Whether a title's services are known. */
function isFound(
  /** A title's result. */
  result: Result,
): result is [string, StreamingService[]] {
  return result[1] !== null
}

/** How many titles to look up at once. Keeps the top of the list fast and stays under TMDB's rate limit. */
const BATCH_SIZE = 12

/** A title's ID with its services, or null if they aren't known. */
type Result = [id: string, services: StreamingService[] | null]
