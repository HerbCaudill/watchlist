import { useNavigate, useOutletContext } from "react-router"
import { FilteredGrid } from "@/components/FilteredGrid"
import type { LayoutContext } from "@/routes/Layout"

/** Route component for the Watchlist tab. Displays the user's saved items as a card grid. */
export function WatchlistPage() {
  const navigate = useNavigate()
  const { watchlist, watchlistIds, watchlistMediaItems, mediaType, filterSlot } =
    useOutletContext<LayoutContext>()

  return (
    <FilteredGrid
      tab="watchlist"
      mediaType={mediaType}
      filterSlot={filterSlot}
      items={watchlistMediaItems.filter(item => item.mediaType === mediaType)}
      watchlistIds={watchlistIds}
      isLoading={watchlist.isLoading}
      emptyMessage="Your watchlist is empty"
      onAction={item => void watchlist.remove(item)}
      onSelect={item => {
        const urlMediaType = item.mediaType === "movie" ? "movies" : "tv"
        navigate(`/${urlMediaType}/${item.tmdbId}`, { state: { item } })
      }}
    />
  )
}
