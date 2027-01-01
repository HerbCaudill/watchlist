import type { WatchlistItem } from "@/schema/WatchlistItem"
import type { MediaItem } from "@/types"

/** Build a new watchlist record from a media item. */
export function mediaItemToWatchlistItem(
  /** The media item to save. */
  item: MediaItem,
): WatchlistItem {
  return {
    tmdbId: item.tmdbId,
    title: item.title,
    ...(item.year !== undefined ? { year: item.year } : {}),
    ...(item.posterUrl !== undefined ? { posterUrl: item.posterUrl } : {}),
    mediaType: item.mediaType,
    ...(item.overview !== undefined ? { overview: item.overview } : {}),
    ...(item.normalizedScore !== undefined ? { normalizedScore: item.normalizedScore } : {}),
    addedAt: new Date().toISOString(),
    byPerson: item.byPerson ?? {},
  }
}
