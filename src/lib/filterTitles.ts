import type { InfoByTitle, MediaItem, SortOrder, TitleFilters } from "@/types"

/** Filter and sort a list of titles. A title whose info isn't known only shows when nothing is filtered. */
export function filterTitles(
  /** The titles, in the order they were added. */
  items: MediaItem[],
  /** The filters and sort order. */
  filters: TitleFilters,
  /** What's known about each title. */
  info: InfoByTitle,
): MediaItem[] {
  const { hiddenGenres, services } = filters
  const isFiltered = hiddenGenres.length > 0 || services.length > 0
  const matches = items.filter(({ id }) => {
    if (!isFiltered) return true
    const title = info.get(id)
    if (!title || hasAny(title.genres, hiddenGenres)) return false
    return services.length === 0 || hasAny(title.services, services)
  })
  return filters.sort === "added" ? matches : matches.sort(comparers[filters.sort](info))
}

/** Whether a title has any of the things in a list. */
function hasAny(
  /** What the title has. */
  things: { id: number }[],
  /** IDs of the things to look for. */
  ids: number[],
) {
  return things.some(({ id }) => ids.includes(id))
}

/** Ways to compare two titles, for every sort order that isn't the list's own. Unknown values go last. */
const comparers: Record<Exclude<SortOrder, "added">, (info: InfoByTitle) => Comparer> = {
  score: () => (a, b) => (b.normalizedScore ?? -1) - (a.normalizedScore ?? -1),
  popular: info => (a, b) =>
    (info.get(b.id)?.popularity ?? -1) - (info.get(a.id)?.popularity ?? -1),
  newest: info => (a, b) =>
    (info.get(b.id)?.releaseDate ?? "").localeCompare(info.get(a.id)?.releaseDate ?? ""),
  title: () => (a, b) => a.title.localeCompare(b.title),
}

/** Compares two titles for sorting. */
type Comparer = (a: MediaItem, b: MediaItem) => number
