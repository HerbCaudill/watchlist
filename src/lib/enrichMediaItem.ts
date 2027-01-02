import { Effect } from "@/lib/effect"
import { getCachedEnrichedMediaItems } from "@/lib/getCachedEnrichedMediaItems"
import type { MediaItem } from "@/types"

/** Look up a media item's ratings, score, and trailer. Rejects if that fails. */
export async function enrichMediaItem(
  /** The media item to enrich. */
  item: MediaItem,
): Promise<MediaItem> {
  const [result] = await Effect.runPromise(getCachedEnrichedMediaItems([item]))
  return Effect.runPromise(Effect.fromResult(result))
}
