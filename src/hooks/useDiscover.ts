import { useEffect, useMemo, useState } from "react"
import { Cause } from "effect"
import { Effect } from "@/lib/effect"
import { loadDiscoverItems } from "@/lib/loadDiscoverItems"
import { readDiscoverCache } from "@/lib/readDiscoverCache"
import type { ApiError, ApiKeys } from "@/lib/apiTypes"
import type { MediaItem, MediaType } from "@/types"

/** Hook for loading recent, highly rated Discover items for the selected media type. Shows the last list while it loads a new one. */
export function useDiscover(
  /** The media type to discover. */
  mediaType: MediaType,
  /** Optional explicit API keys for tests and compatibility. */
  options?: ApiKeys,
): DiscoverState {
  const lastItems = useMemo(() => readDiscoverCache(mediaType, { allowExpired: true }), [mediaType])
  const [latest, setLatest] = useState<Result | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller

    setLatest(null)

    Effect.runPromiseExit(loadDiscoverItems(mediaType, options), { signal }).then(exit => {
      if (signal.aborted) return

      if (exit._tag === "Success") {
        setLatest({ mediaType, items: exit.value, error: null })
      } else {
        const failReason = exit.cause.reasons.find(Cause.isFailReason)
        setLatest({ mediaType, items: null, error: failReason ? failReason.error : null })
      }
    })

    // Stop an abandoned load, so that it doesn't compete with the next one for the APIs' limits.
    return () => controller.abort()
  }, [mediaType, options])

  // Just after the media type changes, the latest result is still the other one's.
  const result = latest?.mediaType === mediaType ? latest : null
  const items = result?.items ?? lastItems

  return {
    items: items ?? NO_ITEMS,
    isLoading: !items && !result,
    error: items ? null : (result?.error ?? null),
  }
}

/** An empty list that stays the same between renders. */
const NO_ITEMS: MediaItem[] = []

/** How a load turned out. */
type Result = {
  /** The media type that was loaded. */
  mediaType: MediaType
  /** The items, or null if the load failed. */
  items: MediaItem[] | null
  /** Why the load failed, if it did and that's known. */
  error: ApiError | null
}

/** State returned by useDiscover. */
type DiscoverState = {
  /** The Discover items to show. */
  items: MediaItem[]
  /** Whether Discover is loading with nothing to show in the meantime. */
  isLoading: boolean
  /** The typed API error from the failed Discover request, if there's nothing to show instead. */
  error: ApiError | null
}
