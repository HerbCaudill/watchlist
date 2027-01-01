import { Schema } from "effect"
import { useState } from "react"
import { MY_STREAMING_SERVICES } from "@/lib/constants"
import type { MediaType, SortOrder, Tab, TitleFilters } from "@/types"

/** Hook for a tab's filters and sort order, remembered on this device. Movies and TV shows have different genres, so each keeps its own. */
export function useTitleFilters(
  /** The tab the filters are for. */
  tab: Tab,
  /** The media type being shown. */
  mediaType: MediaType,
) {
  const [saved, setSaved] = useState(() => load(tab))

  const filters: TitleFilters = {
    genre: saved.genres[mediaType],
    service: saved.service,
    sort: saved.sort,
  }

  const setFilters = (/** The filters to change. */ changes: Partial<TitleFilters>) => {
    const { genre, service, sort } = { ...filters, ...changes }
    const next: Saved = { genres: { ...saved.genres, [mediaType]: genre }, service, sort }
    setSaved(next)
    try {
      localStorage.setItem(storageKey(tab), JSON.stringify(next))
    } catch {
      // The filters still work if they can't be saved.
    }
  }

  return { filters, setFilters }
}

/** Load a tab's saved filters, or its defaults if there are none or they no longer make sense. */
function load(
  /** The tab. */
  tab: Tab,
): Saved {
  const defaults: Saved = {
    genres: { movie: null, tv: null },
    service: "any",
    sort: DEFAULT_SORT[tab],
  }
  try {
    const saved = Schema.decodeUnknownSync(Saved)(
      JSON.parse(localStorage.getItem(storageKey(tab)) ?? ""),
    )
    const isKnownService =
      typeof saved.service === "string" || MY_STREAMING_SERVICES.some(s => s.id === saved.service)
    return isKnownService ? saved : { ...saved, service: "any" }
  } catch {
    return defaults
  }
}

/** Build the storage key for a tab's filters. */
function storageKey(
  /** The tab. */
  tab: Tab,
) {
  return `filters:${tab}`
}

/** The order each tab starts out in. */
const DEFAULT_SORT: Record<Tab, SortOrder> = { discover: "score", watchlist: "added" }

/** Schema for saved filters. */
const Saved = Schema.Struct({
  genres: Schema.Struct({
    movie: Schema.NullOr(Schema.Finite),
    tv: Schema.NullOr(Schema.Finite),
  }),
  service: Schema.Union([Schema.Literals(["any", "mine"]), Schema.Finite]),
  sort: Schema.Literals(["added", "score", "popular", "newest", "title"]),
})

/** Saved filters. */
type Saved = typeof Saved.Type
