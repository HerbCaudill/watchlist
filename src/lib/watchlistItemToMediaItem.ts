import type { PersonWatchState } from "@/schema/WatchlistItem"
import type { MediaItem, MediaType } from "@/types"

/**
 * Convert an hsync WatchlistItem record into a MediaItem for UI components.
 * Ratings and trailerKey are enriched on demand from TMDB and MDBList.
 */
export function watchlistItemToMediaItem(
  /** The synced WatchlistItem record. */
  item: WatchlistItemLike,
): MediaItem {
  return {
    id: `${item.mediaType}-${item.tmdbId}`,
    tmdbId: item.tmdbId,
    title: item.title,
    year: item.year,
    posterUrl: item.posterUrl,
    mediaType: item.mediaType,
    overview: item.overview,
    normalizedScore: item.normalizedScore,
    ratings: {},
    ...(item.byPerson ? { byPerson: item.byPerson } : {}),
  }
}

/** The subset of WatchlistItem fields needed for conversion. */
type WatchlistItemLike = {
  tmdbId: number
  title: string
  year?: number
  posterUrl?: string
  mediaType: MediaType
  overview?: string
  normalizedScore?: number | null
  byPerson?: Record<string, PersonWatchState>
}
