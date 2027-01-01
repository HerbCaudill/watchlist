import type { MediaItem } from "@/types"

/** Filter Discover items to scored titles, and sort by normalized score, best first. */
export function rankDiscoverItems(
  /** The enriched Discover candidates to rank. */
  items: MediaItem[],
): MediaItem[] {
  return [...items]
    .filter(item => item.normalizedScore != null)
    .sort((a, b) => b.normalizedScore! - a.normalizedScore!)
}
