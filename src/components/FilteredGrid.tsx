import { useRef } from "react"
import { createPortal } from "react-dom"
import { FilterRow } from "@/components/FilterRow"
import { MediaGrid } from "@/components/MediaGrid"
import { useTitleFilters } from "@/hooks/useTitleFilters"
import { useTitleInfo } from "@/hooks/useTitleInfo"
import { filterTitles } from "@/lib/filterTitles"
import type { Genre, InfoByTitle, MediaType, SortOrder, Tab, TitleFilters } from "@/types"

/** A tab's grid of titles, with controls in the app's header for filtering and sorting them. */
export function FilteredGrid({ tab, mediaType, filterSlot, items, ...gridProps }: Props) {
  const top = useRef<HTMLDivElement>(null)
  const { filters, setFilters } = useTitleFilters(tab, mediaType)
  const { info, isLoading: isInfoLoading } = useTitleInfo(items)

  const isFiltered = filters.hiddenGenres.length > 0 || filters.services.length > 0
  const needsInfo = isFiltered || filters.sort === "popular" || filters.sort === "newest"
  const matches = filterTitles(items, filters, info)
  // Until everything needed is known, titles would be missing or jump around.
  const isLoading = gridProps.isLoading || (items.length > 0 && needsInfo && isInfoLoading)
  const isNothingLeft = items.length > 0 && matches.length === 0

  /** Change the filters, and go back to the top of what is now a different list. */
  const handleChange = (changes: Partial<TitleFilters>) => {
    setFilters(changes)
    top.current?.scrollIntoView()
  }

  return (
    <div ref={top} className="scroll-mt-4">
      {filterSlot &&
        createPortal(
          <FilterRow
            filters={filters}
            genres={listGenres(info)}
            sortOrders={SORT_ORDERS[tab]}
            onChange={handleChange}
          />,
          filterSlot,
        )}
      {isNothingLeft && !isLoading && !gridProps.error ? (
        <div className="text-muted-foreground flex flex-col items-center gap-3 py-8 text-sm">
          <p>Nothing matches these filters</p>
          <button
            type="button"
            onClick={() => handleChange({ hiddenGenres: [], services: [] })}
            className="text-foreground border-border hover:bg-muted h-8 rounded-md border px-3 font-medium transition-colors"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <MediaGrid {...gridProps} items={matches} info={info} isLoading={isLoading} />
      )}
    </div>
  )
}

/** List the genres that titles have, by name. */
function listGenres(
  /** What's known about each title. */
  info: InfoByTitle,
): Genre[] {
  const genres = new Map([...info.values()].flatMap(({ genres }) => genres).map(g => [g.id, g]))
  return [...genres.values()].sort((a, b) => a.name.localeCompare(b.name))
}

/** The sort orders each tab offers. Nothing on Discover has been added to anything yet. */
const SORT_ORDERS: Record<Tab, SortOrder[]> = {
  discover: ["score", "popular", "newest", "title"],
  watchlist: ["added", "score", "popular", "newest", "title"],
}

/** Props for the FilteredGrid component. */
type Props = {
  /** The tab the grid is on. */
  tab: Tab
  /** The media type being shown. */
  mediaType: MediaType
  /** The place in the app's header for the filters. Null until it's on the page. */
  filterSlot: HTMLElement | null
} & Omit<React.ComponentProps<typeof MediaGrid>, "info">
