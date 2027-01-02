import { Effect, Result } from "@/lib/effect"
import { getCachedEnrichedMediaItems } from "@/lib/getCachedEnrichedMediaItems"
import type { MediaItem } from "@/types"

/** Look up media items' ratings, scores, and trailers. Any that fail stay as they are. */
export async function enrichMediaItems(
  /** The media items to enrich. */
  items: MediaItem[],
): Promise<MediaItem[]> {
  const results = await Effect.runPromise(getCachedEnrichedMediaItems(items))
  return results.map((result, i) => (Result.isSuccess(result) ? result.success : items[i]))
}
