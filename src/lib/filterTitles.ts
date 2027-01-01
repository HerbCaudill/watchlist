import { getMyServices } from "@/lib/getMyServices"
import type { InfoByTitle, MediaItem, SortOrder, TitleFilters } from "@/types"

/** Filter and sort a list of titles. A title whose info isn't known doesn't match any genre or service. */
export function filterTitles(
  /** The titles, in the order they were added. */
  items: MediaItem[],
  /** The filters and sort order. */
  { genre, service, sort }: TitleFilters,
  /** What's known about each title. */
  info: InfoByTitle,
): MediaItem[] {
  const matches = items.filter(({ id }) => {
    const { genres = [], services = [] } = info.get(id) ?? {}
    if (genre !== null && !genres.some(g => g.id === genre)) return false
    if (service === "mine") return getMyServices(services).length > 0
    return service === "any" || services.some(s => s.id === service)
  })
  return sort === "added" ? matches : matches.sort(comparers[sort](info))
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
