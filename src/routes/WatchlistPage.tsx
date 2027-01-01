import { useNavigate } from "react-router"
import { useOutletContext } from "react-router"
import { WatchlistView } from "@/components/WatchlistView"
import { useStreaming } from "@/hooks/useStreaming"
import type { LayoutContext } from "@/routes/Layout"

/** Route component for the Watchlist tab. Displays the user's saved items as a card grid. */
export function WatchlistPage() {
  const navigate = useNavigate()
  const { watchlist, watchlistMediaItems, mediaType } = useOutletContext<LayoutContext>()
  const items = watchlistMediaItems.filter(item => item.mediaType === mediaType)
  const streaming = useStreaming(items)

  return (
    <WatchlistView
      items={items}
      streaming={streaming}
      onRemove={item => void watchlist.remove(item)}
      onSelect={item => {
        const urlMediaType = item.mediaType === "movie" ? "movies" : "tv"
        navigate(`/${urlMediaType}/${item.tmdbId}`, { state: { item } })
      }}
    />
  )
}
