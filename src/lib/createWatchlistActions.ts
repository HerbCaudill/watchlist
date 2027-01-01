import { mediaItemToWatchlistItem } from "@/lib/mediaItemToWatchlistItem"
import {
  type PersonWatchState,
  type WatchlistItem,
  watchlistRecordId,
} from "@/schema/WatchlistItem"
import type { MediaItem } from "@/types"

/**
 * Create the changes that can be made to the family's saved titles. The app and the `watchlist`
 * command both make theirs through these, so a title someone has watched or rejected is
 * remembered whether or not it's on the watchlist.
 */
export function createWatchlistActions(
  /** Where titles are saved. */
  collection: WatchlistCollection,
) {
  /** Update one person's state for a title, saving the title if it isn't already saved. */
  const updatePerson = async (
    /** The title to update. */
    item: MediaItem,
    /** Key of the person whose state changes. */
    person: string,
    /** Get the person's new state from their previous one. */
    update: (previous: PersonWatchState) => PersonWatchState,
  ) => {
    const id = watchlistRecordId(item.mediaType, item.tmdbId)
    const existing = await collection.get(id)
    const byPerson = {
      ...existing?.byPerson,
      [person]: update(existing?.byPerson?.[person] ?? { watched: false }),
    }

    if (existing && (existing.onWatchlist !== false || hasHistory(byPerson))) {
      await collection.patch(id, { byPerson })
    } else if (existing) {
      await collection.delete(id)
    } else if (hasHistory(byPerson)) {
      await collection.set(id, {
        ...mediaItemToWatchlistItem(item),
        onWatchlist: false,
        byPerson,
      })
    }
  }

  return {
    /** Add a title to the watchlist. */
    add: async (/** The title to add. */ item: MediaItem) => {
      const id = watchlistRecordId(item.mediaType, item.tmdbId)
      if (await collection.get(id)) {
        await collection.patch(id, { onWatchlist: true, addedAt: new Date().toISOString() })
      } else {
        await collection.set(id, mediaItemToWatchlistItem(item))
      }
    },

    /** Take a title off the watchlist, remembering who has watched or rejected it. */
    remove: async (/** The title to remove. */ item: TitleRef) => {
      const id = watchlistRecordId(item.mediaType, item.tmdbId)
      const existing = await collection.get(id)
      if (!existing) return
      if (hasHistory(existing.byPerson)) await collection.patch(id, { onWatchlist: false })
      else await collection.delete(id)
    },

    /** Set whether a person has watched a title. */
    setWatched: (
      /** The title to update. */
      item: MediaItem,
      /** Whether the person has watched it. */
      watched: boolean,
      /** Key of the person. */
      person: string,
    ) =>
      updatePerson(item, person, ({ watchedAt, ...previous }) => ({
        ...previous,
        watched,
        ...(watched ? { watchedAt: watchedAt ?? new Date().toISOString() } : {}),
      })),

    /** Set a person's 1-5 rating for a title, which also marks it watched. */
    setRating: (
      /** The title to update. */
      item: MediaItem,
      /** The rating, or undefined to clear it. */
      rating: number | undefined,
      /** Key of the person. */
      person: string,
    ) =>
      updatePerson(item, person, ({ watchedAt, rating: _, ...previous }) => {
        const watched = rating !== undefined || previous.watched
        return {
          ...previous,
          watched,
          ...(watched ? { watchedAt: watchedAt ?? new Date().toISOString() } : {}),
          ...(rating !== undefined ? { rating } : {}),
        }
      }),

    /** Set whether a person has rejected a title, so that it isn't suggested to them. */
    setNotInterested: (
      /** The title to update. */
      item: MediaItem,
      /** Whether the person has rejected it. */
      notInterested: boolean,
      /** Key of the person. */
      person: string,
    ) =>
      updatePerson(item, person, ({ notInterested: _, ...previous }) => ({
        ...previous,
        ...(notInterested ? { notInterested } : {}),
      })),
  }
}

/** Whether anyone has watched, rated, or rejected a title. */
function hasHistory(
  /** The title's per-person state. */
  byPerson: WatchlistItem["byPerson"],
) {
  return Object.values(byPerson ?? {}).some(
    state => state.watched || state.rating !== undefined || state.notInterested,
  )
}

/** Where titles are saved, by record ID. */
export interface WatchlistCollection {
  /** Get a saved title. */
  get: (id: string) => Promise<WatchlistItem | undefined>
  /** Save a title, replacing any saved before. */
  set: (id: string, data: WatchlistItem) => Promise<unknown>
  /** Replace some of a saved title's fields. */
  patch: (id: string, partial: Partial<WatchlistItem>) => Promise<unknown>
  /** Delete a saved title. */
  delete: (id: string) => Promise<unknown>
}

/** What it takes to identify a title. TMDB numbers movies and TV shows separately, so an ID alone isn't enough. */
export type TitleRef = Pick<MediaItem, "mediaType" | "tmdbId">
