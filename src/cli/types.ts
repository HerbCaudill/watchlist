import type { WatchlistCollection } from "@/lib/createWatchlistActions"
import type { WatchlistItem } from "@/schema/WatchlistItem"
import type { MediaItem, MediaType, TitleRef } from "@/types"

/** What the watchlist command works with. */
export interface WatchlistCliContext {
  /** The family's saved titles. */
  collection: WatchlistCollection & {
    /** List every saved title. */
    list: () => Promise<{ id: string; data: WatchlistItem }[]>
  }
  /** Key of the person the command acts for unless told otherwise. */
  personKey: string
  /** Search for titles by name. */
  search: (query: string, mediaType: MediaType) => Promise<MediaItem[]>
  /** Look up one title, with its score. */
  lookUp: (mediaType: MediaType, tmdbId: number) => Promise<MediaItem>
  /** Look up titles' current scores, by ID. Null for a title without any ratings. */
  getScores: (titles: TitleRef[]) => Promise<ReadonlyMap<string, number | null>>
}
