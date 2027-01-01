import { MediaCard } from "@/components/MediaCard"
import type { InfoByTitle, MediaItem } from "@/types"

/** Responsive grid of MediaCards with consistent loading, error, empty, action, and selection behavior. */
export function MediaGrid({
  items,
  watchlistIds,
  info,
  onAction,
  onMarkWatched,
  onNotInterested,
  onSelect,
  isLoading = false,
  error,
  emptyMessage = "No results",
  loadingMessage = "Loading...",
}: Props) {
  if (isLoading) {
    return <p className="text-muted-foreground py-8 text-center text-sm">{loadingMessage}</p>
  }

  if (error) {
    return <p className="text-muted-foreground py-8 text-center text-sm">{error}</p>
  }

  if (items.length === 0) {
    return <p className="text-muted-foreground py-8 text-center text-sm">{emptyMessage}</p>
  }

  return (
    <div className="grid grid-cols-3 gap-4 sm:grid-cols-[repeat(auto-fill,minmax(8rem,1fr))] lg:grid-cols-[repeat(auto-fill,minmax(10rem,1fr))]">
      {items.map(item => (
        <div
          key={item.id}
          className={onSelect ? "cursor-pointer" : undefined}
          onClick={event => {
            if ((event.target as HTMLElement).closest("button")) return
            onSelect?.(item)
          }}
          role="article"
        >
          <MediaCard
            item={item}
            services={info?.get(item.id)?.services}
            isOnWatchlist={watchlistIds.has(item.id)}
            onAction={onAction}
            onMarkWatched={onMarkWatched}
            onNotInterested={onNotInterested}
          />
        </div>
      ))}
    </div>
  )
}

/** Props for the MediaGrid component. */
type Props = {
  /** The media items to display in the grid. */
  items: MediaItem[]
  /** Set of media item IDs that are already on the user's watchlist. */
  watchlistIds: Set<string>
  /** What's known about each item, including the services that stream it. */
  info?: InfoByTitle
  /** Callback when the add/remove button is clicked on a card. */
  onAction?: (item: MediaItem) => void
  /** Callback when the "Mark watched" button is clicked on a card. The button is hidden when not provided. */
  onMarkWatched?: (item: MediaItem) => void
  /** Callback when the "Not interested" button is clicked on a card. The button is hidden when not provided. */
  onNotInterested?: (item: MediaItem) => void
  /** Callback when a card is clicked, excluding action-button clicks. */
  onSelect?: (item: MediaItem) => void
  /** Whether the grid is currently loading. */
  isLoading?: boolean
  /** Error message to display instead of the grid. */
  error?: string | null
  /** Message to display when no items are available. */
  emptyMessage?: string
  /** Message to display while loading. */
  loadingMessage?: string
}
