import { IconArrowsSort } from "@tabler/icons-react"
import { CheckboxFilter } from "@/components/CheckboxFilter"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { MY_STREAMING_SERVICES } from "@/lib/constants"
import { filterTriggerClasses } from "@/lib/filterTriggerClasses"
import { cx } from "@/lib/utils"
import type { Genre, SortOrder, TitleFilters } from "@/types"

/** Row of controls for filtering titles by genre and streaming service, and for sorting them. */
export function FilterRow({ filters, genres, sortOrders, onChange }: Props) {
  const genreIds = genres.map(({ id }) => id)

  return (
    <div role="group" aria-label="Filters" className="flex items-center gap-2">
      <CheckboxFilter
        label="Genre"
        options={genres}
        checked={genreIds.filter(id => !filters.hiddenGenres.includes(id))}
        allLabel="All genres"
        isAllByDefault
        onChange={checked =>
          onChange({
            hiddenGenres: [
              // Genres that no title has right now aren't offered, but stay hidden.
              ...filters.hiddenGenres.filter(id => !genreIds.includes(id)),
              ...genreIds.filter(id => !checked.includes(id)),
            ],
          })
        }
      />
      <CheckboxFilter
        label="Service"
        options={MY_STREAMING_SERVICES}
        checked={filters.services}
        allLabel="My services"
        onChange={services => onChange({ services })}
      />
      <Select value={filters.sort} onValueChange={value => onChange({ sort: value as SortOrder })}>
        <SelectTrigger
          size="sm"
          aria-label="Sort by"
          className={cx(
            filterTriggerClasses(),
            "ml-auto lg:ml-0 [&_svg]:text-white!",
            // Phones don't have room for the chevron as well as the sort icon.
            "max-[399px]:[&>svg:last-child]:hidden",
          )}
        >
          <IconArrowsSort className="size-3.5" aria-hidden />
          <SelectValue />
        </SelectTrigger>
        <SelectContent position="popper" align="end" collisionPadding={8}>
          {sortOrders.map(value => (
            <SelectItem key={value} value={value} className="py-2">
              {SORT_LABELS[value]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

/** Display text for each sort order. */
const SORT_LABELS: Record<SortOrder, string> = {
  added: "Recently added",
  score: "Top rated",
  popular: "Most popular",
  newest: "Newest",
  title: "Title",
}

/** Props for the FilterRow component. */
type Props = {
  /** The current filters and sort order. */
  filters: TitleFilters
  /** The genres to choose from. */
  genres: Genre[]
  /** The sort orders to choose from. */
  sortOrders: SortOrder[]
  /** Called with the filters that changed. */
  onChange: (changes: Partial<TitleFilters>) => void
}
