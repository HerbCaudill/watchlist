import { useEffect, useState } from "react"
import { Effect } from "@/lib/effect"
import { fetchTitleInfoEffect } from "@/lib/fetchTitleInfoEffect"
import { titleInfoCache } from "@/lib/titleInfoCache"
import type { InfoByTitle, MediaItem, TitleInfo } from "@/types"

/** Hook for looking up each title's genres, popularity, release date, and streaming services. Results arrive in batches, in the order of the list. */
export function useTitleInfo(
  /** The titles to look up. */
  items: MediaItem[],
) {
  const [info, setInfo] = useState<InfoByTitle>(new Map())
  const [isLoading, setIsLoading] = useState(true)
  const ids = items.map(item => item.id).join()

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller

    const cached = items.map((item): Result => [item.id, titleInfoCache.read(item)])
    setInfo(new Map(cached.filter(isFound)))

    const missing = items.filter((_, i) => cached[i][1] === null)
    setIsLoading(missing.length > 0)
    if (missing.length === 0) return

    const batches = Array.from({ length: Math.ceil(missing.length / BATCH_SIZE) }, (_, i) =>
      missing.slice(i * BATCH_SIZE, (i + 1) * BATCH_SIZE),
    )
    const loadBatch = (batch: MediaItem[]) =>
      Effect.map(Effect.forEach(batch, lookUp, { concurrency: "unbounded" }), results => {
        if (!signal.aborted) setInfo(previous => new Map([...previous, ...results.filter(isFound)]))
      })
    void Effect.runPromiseExit(Effect.forEach(batches, loadBatch), { signal }).then(() => {
      if (!signal.aborted) setIsLoading(false)
    })

    return () => controller.abort()
  }, [ids])

  return { info, isLoading }
}

/** Look up one title and cache the answer. A failure leaves it unknown, to be tried again next time. */
function lookUp(
  /** The title to look up. */
  item: MediaItem,
): Effect.Effect<Result> {
  return fetchTitleInfoEffect(item).pipe(
    Effect.map((info): Result => {
      titleInfoCache.write(item, info)
      return [item.id, info]
    }),
    Effect.catch(() => Effect.succeed<Result>([item.id, null])),
  )
}

/** Whether a title's info is known. */
function isFound(
  /** A title's result. */
  result: Result,
): result is [string, TitleInfo] {
  return result[1] !== null
}

/** How many titles to look up at once. Keeps the top of the list fast and stays under TMDB's rate limit. */
const BATCH_SIZE = 12

/** A title's ID with its info, or null if that isn't known. */
type Result = [id: string, info: TitleInfo | null]
