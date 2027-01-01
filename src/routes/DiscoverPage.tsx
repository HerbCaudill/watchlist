import { useCallback, useState } from "react"
import { useNavigate, useOutletContext } from "react-router"
import { FilteredGrid } from "@/components/FilteredGrid"
import { UndoToast } from "@/components/UndoToast"
import { useDiscover } from "@/hooks/useDiscover"
import type { LayoutContext } from "@/routes/Layout"
import type { MediaItem } from "@/types"

/** Route component for the Discover tab. Displays recent titles that are new to you, best first. */
export function DiscoverPage() {
  const navigate = useNavigate()
  const { mediaType, filterSlot, watchlist, watchlistIds } = useOutletContext<LayoutContext>()
  const { items, isLoading, error } = useDiscover(mediaType)
  const [lastAdded, setLastAdded] = useState<MediaItem | null>(null)
  const clearLastAdded = useCallback(() => setLastAdded(null), [])

  const newItems = items.filter(
    item =>
      !watchlistIds.has(item.id) &&
      !watchlist.watchedIds.has(item.id) &&
      !watchlist.notInterestedIds.has(item.id),
  )

  return (
    <>
      <FilteredGrid
        tab="discover"
        mediaType={mediaType}
        filterSlot={filterSlot}
        items={newItems}
        watchlistIds={watchlistIds}
        // Without the watchlist, titles that belong to it would show up and then vanish.
        isLoading={isLoading || watchlist.isLoading}
        error={error ? "Couldn’t load discover results" : null}
        emptyMessage={items.length > 0 ? "Nothing new here right now" : undefined}
        onAction={item => {
          void watchlist.add(item)
          setLastAdded(item)
        }}
        onSelect={item => {
          const urlMediaType = item.mediaType === "movie" ? "movies" : "tv"
          navigate(`/${urlMediaType}/${item.tmdbId}`, { state: { item } })
        }}
      />
      {lastAdded && (
        <UndoToast
          key={lastAdded.id}
          message={`Added ${lastAdded.title} to your watchlist`}
          onUndo={() => {
            void watchlist.remove(lastAdded)
            clearLastAdded()
          }}
          onExpire={clearLastAdded}
        />
      )}
    </>
  )
}
