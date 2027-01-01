import { useRef } from "react"
import { FilterRow } from "@/components/FilterRow"
import { MediaGrid } from "@/components/MediaGrid"
import { useTitleFilters } from "@/hooks/useTitleFilters"
import { useTitleInfo } from "@/hooks/useTitleInfo"
import { filterTitles } from "@/lib/filterTitles"
import type { Genre, InfoByTitle, MediaType, SortOrder, Tab, TitleFilters } from "@/types"

/** A tab's grid of titles, with a row of controls for filtering and sorting them. */
export function FilteredGrid({ tab, mediaType, items, isLoading, error, ...gridProps }: Props) {
  const top = useRef<HTMLDivElement>(null)
  const { filters, setFilters } = useTitleFilters(tab, mediaType)
  const { info, isLoading: isInfoLoading } = useTitleInfo(items)

  if (isLoading || error || items.length === 0) {
    return <MediaGrid {...gridProps} items={items} isLoading={isLoading} error={error} />
  }

  const isFiltered = filters.genre !== null || filters.service !== "any"
  const needsInfo = isFiltered || filters.sort === "popular" || filters.sort === "newest"
  const matches = filterTitles(items, filters, info)

  /** Change the filters, and go back to the top of what is now a different list. */
  const handleChange = (changes: Partial<TitleFilters>) => {
    setFilters(changes)
    top.current?.scrollIntoView?.()
  }

  return (
    <>
      <div ref={top} className="scroll-mt-4" />
      <div className="sticky -top-4 z-20 -mx-4 -mt-4 mb-1 bg-white px-4 py-3">
        <FilterRow
          filters={filters}
          genres={listGenres(info, filters.genre)}
          sortOrders={SORT_ORDERS[tab]}
          onChange={handleChange}
        />
      </div>
      {isFiltered && !isInfoLoading && matches.length === 0 ? (
        <div className="text-muted-foreground flex flex-col items-center gap-3 py-8 text-sm">
          <p>Nothing matches these filters</p>
          <button
            type="button"
            onClick={() => handleChange({ genre: null, service: "any" })}
            className="text-foreground border-border hover:bg-muted h-8 rounded-full border px-3 font-medium transition-colors"
          >
            Clear filters
          </button>
        </div>
      ) : (
        // Until everything needed is known, titles would be missing or jump around.
        <MediaGrid
          {...gridProps}
          items={matches}
          info={info}
          isLoading={needsInfo && isInfoLoading}
        />
      )}
    </>
  )
}

/** List the genres that titles have, by name, plus the chosen one so that it can still be seen. */
function listGenres(
  /** What's known about each title. */
  info: InfoByTitle,
  /** ID of the chosen genre, if any. */
  chosen: number | null,
): Genre[] {
  const genres = new Map([...info.values()].flatMap(({ genres }) => genres).map(g => [g.id, g]))
  if (chosen !== null && !genres.has(chosen)) genres.set(chosen, { id: chosen, name: "Genre" })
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
} & Omit<React.ComponentProps<typeof MediaGrid>, "info">
