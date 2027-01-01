import { useEffect, useMemo, useState } from "react"
import { IconSettings } from "@tabler/icons-react"
import { Outlet, useLocation, useNavigate, useParams } from "react-router"
import { AppShell } from "@/components/AppShell"
import { SearchCombobox } from "@/components/SearchCombobox"
import { SyncDialog } from "@/components/SyncDialog"
import { useDebounce } from "@/hooks/useDebounce"
import { useScrollMemory } from "@/hooks/useScrollMemory"
import { useSearch } from "@/hooks/useSearch"
import { useWatchlist } from "@/hooks/useWatchlist"
import { watchlistItemToMediaItem } from "@/lib/watchlistItemToMediaItem"
import type { MediaType, Tab } from "@/types"

/** Route layout component. Renders the shared chrome (search, toggle, sync dialog, tabs) and an Outlet for child routes. */
export function Layout() {
  const navigate = useNavigate()
  const location = useLocation()
  const { mediaType: mediaTypeParam } = useParams<{ mediaType: string }>()
  const [syncOpen, setSyncOpen] = useState(false)
  const [filterSlot, setFilterSlot] = useState<HTMLElement | null>(null)

  /** Derive mediaType from URL param (URL uses "movies", internal type uses "movie"). */
  const mediaType: MediaType = mediaTypeParam === "tv" ? "tv" : "movie"

  /** Derive the active tab and detail-view state from the current path segment. */
  const pathSegments = location.pathname.split("/")
  const lastSegment = pathSegments[2] ?? "watchlist"
  const isDetailView = lastSegment !== "discover" && lastSegment !== "watchlist"
  const activeTab: Tab = lastSegment === "discover" ? "discover" : "watchlist"

  const { query, setQuery, search, movieResults, tvResults, isLoading, clear } = useSearch()
  const watchlist = useWatchlist()
  const contentScroll = useScrollMemory()

  /** Debounced query for triggering search after the user stops typing. */
  const debouncedQuery = useDebounce(query, 300)

  /** Auto-search when the debounced query changes. */
  useEffect(() => {
    if (debouncedQuery.trim()) {
      search()
    } else {
      clear()
    }
  }, [debouncedQuery])

  /** Convert synced hsync WatchlistItems to MediaItems for the UI. */
  const watchlistMediaItems = useMemo(
    () => watchlist.items.map(watchlistItemToMediaItem),
    [watchlist.items],
  )

  /** Set of MediaItem IDs on the watchlist, for marking items in search results. */
  const watchlistIds = useMemo(
    () => new Set(watchlistMediaItems.map(item => item.id)),
    [watchlistMediaItems],
  )

  /** Clear the search query and results. */
  const handleSearchClear = () => {
    setQuery("")
    clear()
  }

  /** Navigate to a different media type, preserving the current tab. */
  const handleMediaTypeChange = (newMediaType: MediaType) => {
    const urlMediaType = newMediaType === "movie" ? "movies" : "tv"
    navigate(`/${urlMediaType}/${activeTab}`)
  }

  /** Navigate to a different tab, preserving the current media type. */
  const handleTabChange = (newTab: Tab) => {
    const urlMediaType = mediaType === "movie" ? "movies" : "tv"
    navigate(`/${urlMediaType}/${newTab}`)
  }

  return (
    <>
      <AppShell
        searchSlot={
          <SearchCombobox
            query={query}
            onQueryChange={setQuery}
            results={mediaType === "movie" ? movieResults : tvResults}
            isLoading={isLoading}
            watchlistIds={watchlistIds}
            onSelect={item => {
              const urlMediaType = item.mediaType === "movie" ? "movies" : "tv"
              navigate(`/${urlMediaType}/${item.tmdbId}`, { state: { item } })
            }}
            onAdd={item => void watchlist.add(item)}
            onClear={handleSearchClear}
          />
        }
        actionSlot={
          <button
            type="button"
            aria-label="Sync and devices"
            onClick={() => setSyncOpen(true)}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-white/80 transition-colors hover:bg-white/10 hover:text-white"
          >
            <IconSettings size={18} />
          </button>
        }
        filterSlotRef={setFilterSlot}
        activeTab={activeTab}
        onTabChange={handleTabChange}
        showTabs={!isDetailView}
        mediaType={mediaType}
        onMediaTypeChange={handleMediaTypeChange}
        contentRef={contentScroll.ref}
        onContentScroll={contentScroll.onScroll}
      >
        <Outlet
          context={
            {
              watchlist,
              watchlistMediaItems,
              watchlistIds,
              mediaType,
              filterSlot,
            } satisfies LayoutContext
          }
        />
      </AppShell>
      <SyncDialog open={syncOpen} onOpenChange={setSyncOpen} />
    </>
  )
}

/** Context passed from the Layout to child routes via Outlet. */
export type LayoutContext = {
  watchlist: ReturnType<typeof useWatchlist>
  watchlistMediaItems: ReturnType<typeof watchlistItemToMediaItem>[]
  watchlistIds: Set<string>
  mediaType: MediaType
  /** The place in the header for the page's filters. Null until it's on the page. */
  filterSlot: HTMLElement | null
}
