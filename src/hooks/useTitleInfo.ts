import { useEffect, useRef, useState } from "react"
import { Effect } from "@/lib/effect"
import { fetchTitleInfoEffect } from "@/lib/fetchTitleInfoEffect"
import { titleInfoCache } from "@/lib/titleInfoCache"
import type { InfoByTitle, MediaItem, TitleInfo } from "@/types"

/** Hook for looking up each title's genres, popularity, release date, and streaming services. Results arrive in batches, in the order of the list. What was known last time is used while it's looked up again. */
export function useTitleInfo(
  /** The titles to look up. */
  items: MediaItem[],
) {
  const [info, setInfo] = useState<InfoByTitle>(new Map())
  const [isLoading, setIsLoading] = useState(true)
  /** IDs of the titles in the last list that was fully looked up. */
  const finished = useRef(new Set<string>())
  const ids = items.map(item => item.id).join()

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller

    const cached = items.map(
      (item): Result => [item.id, titleInfoCache.read(item, { allowExpired: true })],
    )
    setInfo(new Map(cached.filter(isFound)))

    const missing = items.filter((_, i) => cached[i][1] === null)
    const outdated = items.filter((item, i) => cached[i][1] && !titleInfoCache.read(item))

    // When a list we've already looked up changes, the titles that are new to it can fill in.
    const isSameList = items.some(item => finished.current.has(item.id))
    setIsLoading(missing.length > 0 && !isSameList)

    /** Add results to what's known. */
    const addInfo = (/** The results to add. */ results: Result[]) => {
      if (!signal.aborted) setInfo(previous => new Map([...previous, ...results.filter(isFound)]))
    }

    /** Note that every title in the list has been looked up. */
    const finish = () => {
      if (signal.aborted) return
      finished.current = new Set(items.map(item => item.id))
      setIsLoading(false)
    }

    const load = Effect.gen(function* () {
      yield* Effect.forEach(toBatches(missing), batch => Effect.map(lookUpBatch(batch), addInfo))
      finish()
      // These already have something to show, so update them together to move titles around only once.
      const updates = yield* Effect.forEach(toBatches(outdated), lookUpBatch)
      if (outdated.length > 0) addInfo(updates.flat())
    })
    void Effect.runPromiseExit(load, { signal })

    return () => controller.abort()
  }, [ids])

  return { info, isLoading }
}

/** Split a list of titles into batches. */
function toBatches(
  /** The titles. */
  items: MediaItem[],
): MediaItem[][] {
  return Array.from({ length: Math.ceil(items.length / BATCH_SIZE) }, (_, i) =>
    items.slice(i * BATCH_SIZE, (i + 1) * BATCH_SIZE),
  )
}

/** Look up a batch of titles at once. */
function lookUpBatch(
  /** The titles to look up. */
  batch: MediaItem[],
) {
  return Effect.forEach(batch, lookUp, { concurrency: "unbounded" })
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
