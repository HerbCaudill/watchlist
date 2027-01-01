import type { InfoByTitle, MediaItem, SortOrder, TitleFilters } from "@/types"

/** Filter and sort a list of titles. A title whose info isn't known doesn't match any genre or service. */
export function filterTitles(
  /** The titles, in the order they were added. */
  items: MediaItem[],
  /** The filters and sort order. */
  filters: TitleFilters,
  /** What's known about each title. */
  info: InfoByTitle,
): MediaItem[] {
  const matches = items.filter(({ id }) => {
    const { genres = [], services = [] } = info.get(id) ?? {}
    return hasAny(genres, filters.genres) && hasAny(services, filters.services)
  })
  return filters.sort === "added" ? matches : matches.sort(comparers[filters.sort](info))
}

/** Whether a title has any of the things chosen. Choosing nothing matches everything. */
function hasAny(
  /** What the title has. */
  things: { id: number }[],
  /** IDs of the things chosen. */
  chosen: number[],
) {
  return chosen.length === 0 || things.some(({ id }) => chosen.includes(id))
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
