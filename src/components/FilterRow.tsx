import { PillSelect } from "@/components/PillSelect"
import { MY_STREAMING_SERVICES } from "@/lib/constants"
import type { Genre, SortOrder, TitleFilters } from "@/types"

/** Row of controls for filtering titles by genre and streaming service, and for sorting them. */
export function FilterRow({ filters, genres, sortOrders, onChange }: Props) {
  return (
    <div role="group" aria-label="Filters" className="flex items-center gap-1.5 sm:gap-2">
      <PillSelect
        label="Genre"
        value={String(filters.genre ?? "all")}
        options={[
          { value: "all", label: "All genres" },
          ...genres.map(genre => ({ value: String(genre.id), label: genre.name })),
        ]}
        isActive={filters.genre !== null}
        onChange={value => onChange({ genre: value === "all" ? null : Number(value) })}
      />
      <PillSelect
        label="Service"
        value={String(filters.service)}
        options={[
          { value: "any", label: "Any service" },
          { value: "mine", label: "My services" },
          ...MY_STREAMING_SERVICES.map(({ id, name }) => ({ value: String(id), label: name })),
        ]}
        isActive={filters.service !== "any"}
        onChange={value =>
          onChange({ service: value === "any" || value === "mine" ? value : Number(value) })
        }
      />
      <div className="ml-auto flex min-w-0">
        <PillSelect
          label="Sort by"
          value={filters.sort}
          options={sortOrders.map(value => ({ value, label: SORT_LABELS[value] }))}
          onChange={value => onChange({ sort: value as SortOrder })}
        />
      </div>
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
