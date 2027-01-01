import { useEffect, useState } from "react"
import { Effect } from "@/lib/effect"
import { fetchTitleDetailsEffect } from "@/lib/fetchTitleDetailsEffect"
import { titleDetailsCache } from "@/lib/titleDetailsCache"
import type { TitleDetails, TitleRef } from "@/types"

/** Hook for looking up a title's length, who made it, and who's in it. Undefined until it's known. */
export function useTitleDetails(
  /** The title to look up. */
  {
    mediaType,
    tmdbId,
  }: TitleRef,
) {
  const [details, setDetails] = useState<TitleDetails>()

  useEffect(() => {
    const title = { mediaType, tmdbId }
    const cached = titleDetailsCache.read(title)
    setDetails(cached ?? undefined)
    if (cached) return

    const controller = new AbortController()
    const { signal } = controller
    const load = Effect.map(fetchTitleDetailsEffect(title), found => {
      titleDetailsCache.write(title, found)
      if (!signal.aborted) setDetails(found)
    })
    // The page works without these, so a failure just leaves them out until the next visit.
    void Effect.runPromiseExit(load, { signal })

    return () => controller.abort()
  }, [mediaType, tmdbId])

  return details
}
