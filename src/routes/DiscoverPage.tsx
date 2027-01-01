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
  const [lastAction, setLastAction] = useState<Action | null>(null)
  const clearLastAction = useCallback(() => setLastAction(null), [])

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
          setLastAction({ kind: "added", item })
        }}
        onMarkWatched={item => {
          void watchlist.setWatched(item, true)
          setLastAction({ kind: "watched", item })
        }}
        onNotInterested={item => {
          void watchlist.setNotInterested(item, true)
          setLastAction({ kind: "rejected", item })
        }}
        onSelect={item => {
          const urlMediaType = item.mediaType === "movie" ? "movies" : "tv"
          navigate(`/${urlMediaType}/${item.tmdbId}`, { state: { item } })
        }}
      />
      {lastAction && (
        <UndoToast
          key={`${lastAction.kind}-${lastAction.item.id}`}
          message={MESSAGES[lastAction.kind](lastAction.item.title)}
          onUndo={() => {
            const { kind, item } = lastAction
            if (kind === "added") void watchlist.remove(item)
            else if (kind === "watched") void watchlist.setWatched(item, false)
            else void watchlist.setNotInterested(item, false)
            clearLastAction()
          }}
          onExpire={clearLastAction}
        />
      )}
    </>
  )
}

/** What to say after each kind of action. */
const MESSAGES: Record<Action["kind"], (title: string) => string> = {
  added: title => `Added ${title} to your watchlist`,
  watched: title => `Marked ${title} as watched`,
  rejected: title => `Won’t suggest ${title} again`,
}

/** Something that took a title out of Discover. */
type Action = {
  /** What was done. */
  kind: "added" | "watched" | "rejected"
  /** The title it was done to. */
  item: MediaItem
}
