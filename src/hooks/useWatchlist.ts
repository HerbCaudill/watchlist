import { useCallback, useEffect, useMemo, useState } from "react"
import { useHsync } from "@/hsync/HsyncProvider"
import { mediaItemToWatchlistItem } from "@/lib/mediaItemToWatchlistItem"
import {
  type PersonWatchState,
  type WatchlistItem,
  watchlistRecordId,
} from "@/schema/WatchlistItem"
import type { MediaItem } from "@/types"

/**
 * Hook for managing the shared family watchlist via `@herbcaudill/hsync`.
 * Provides reactive access to items plus add, remove, and per-person watched/rating updates.
 * A title someone has watched is remembered whether or not it's on the watchlist.
 */
export function useWatchlist() {
  const { collection, personKey, status } = useHsync()
  const [records, setRecords] = useState<WatchlistItem[] | null>(null)

  useEffect(() => {
    setRecords(null)
    if (!collection) return
    let cancelled = false

    const refresh = async () => {
      const entries = await collection.list()
      if (cancelled) return
      const sorted = entries
        .map(entry => entry.data)
        .sort((a, b) => b.addedAt.localeCompare(a.addedAt))
      setRecords(sorted)
    }

    void refresh()
    const unsubscribe = collection.subscribe(() => {
      void refresh()
    })
    return () => {
      cancelled = true
      unsubscribe()
    }
  }, [collection])

  /** Titles on the watchlist, newest first. */
  const items = useMemo(
    () => (records ?? []).filter(record => record.onWatchlist !== false),
    [records],
  )

  /** IDs of every title the current person has watched, on the watchlist or not. */
  const watchedIds = useMemo(
    () =>
      new Set(
        (records ?? []).filter(record => record.byPerson?.[personKey]?.watched).map(recordId),
      ),
    [records, personKey],
  )

  /** Add a title to the shared family watchlist. */
  const add = useCallback(
    async (/** The title to add */ item: MediaItem) => {
      if (!collection) return
      const id = recordId(item)
      if (await collection.get(id)) {
        await collection.patch(id, { onWatchlist: true, addedAt: new Date().toISOString() })
      } else {
        await collection.set(id, mediaItemToWatchlistItem(item))
      }
    },
    [collection],
  )

  /** Take a title off the watchlist, remembering who has watched it. */
  const remove = useCallback(
    async (/** The title to remove */ item: TitleRef) => {
      if (!collection) return
      const id = recordId(item)
      const existing = await collection.get(id)
      if (!existing) return
      if (hasHistory(existing.byPerson)) await collection.patch(id, { onWatchlist: false })
      else await collection.delete(id)
    },
    [collection],
  )

  /** Look up a title's record if it's on the watchlist or someone has watched it. */
  const getItem = useCallback(
    (/** The title to look up */ item: TitleRef) =>
      records?.find(record => recordId(record) === recordId(item)),
    [records],
  )

  /** Check whether a title is on the watchlist. */
  const isOnWatchlist = useCallback(
    (/** The title to check */ item: TitleRef) => {
      const record = getItem(item)
      return record !== undefined && record.onWatchlist !== false
    },
    [getItem],
  )

  /** Update one person's state for a title, saving the title if it isn't already saved. */
  const updatePerson = useCallback(
    async (
      /** The title to update. */
      item: MediaItem,
      /** Key of the person whose state changes. */
      person: string,
      /** Get the person's new state from their previous one. */
      update: (previous: PersonWatchState | undefined) => PersonWatchState,
    ) => {
      if (!collection) return
      const id = recordId(item)
      const existing = await collection.get(id)
      const byPerson = { ...existing?.byPerson, [person]: update(existing?.byPerson?.[person]) }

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
    },
    [collection],
  )

  /** Set whether a person (defaults to the current device's person) has watched a title. */
  const setWatched = useCallback(
    (
      /** The title to update. */
      item: MediaItem,
      /** Whether the person has watched the title. */
      watched: boolean,
      /** Optional person key override; defaults to the current person. */
      person: string = personKey,
    ) =>
      updatePerson(item, person, previous => ({
        watched,
        ...(watched ? { watchedAt: previous?.watchedAt ?? new Date().toISOString() } : {}),
        ...(previous?.rating !== undefined ? { rating: previous.rating } : {}),
      })),
    [updatePerson, personKey],
  )

  /** Set a person's 1-5 rating for a title (automatically marks watched when rating). */
  const setRating = useCallback(
    (
      /** The title to update. */
      item: MediaItem,
      /** Rating on a 1-5 scale, or undefined to clear the rating. */
      rating: number | undefined,
      /** Optional person key override; defaults to the current person. */
      person: string = personKey,
    ) =>
      updatePerson(item, person, previous => {
        const watched = rating !== undefined || (previous?.watched ?? false)
        return {
          watched,
          ...(watched ? { watchedAt: previous?.watchedAt ?? new Date().toISOString() } : {}),
          ...(rating !== undefined ? { rating } : {}),
        }
      }),
    [updatePerson, personKey],
  )

  return useMemo(
    () => ({
      items,
      watchedIds,
      isLoading: records === null && status !== "error",
      add,
      remove,
      isOnWatchlist,
      getItem,
      setWatched,
      setRating,
      currentPersonKey: personKey,
    }),
    [
      items,
      watchedIds,
      records,
      status,
      add,
      remove,
      isOnWatchlist,
      getItem,
      setWatched,
      setRating,
      personKey,
    ],
  )
}

/** Get the record ID of a title. */
function recordId(
  /** The title. */
  {
    mediaType,
    tmdbId,
  }: TitleRef,
) {
  return watchlistRecordId(mediaType, tmdbId)
}

/** Whether anyone has watched or rated a title. */
function hasHistory(
  /** The title's per-person state. */
  byPerson: WatchlistItem["byPerson"],
) {
  return Object.values(byPerson ?? {}).some(state => state.watched || state.rating !== undefined)
}

/** What it takes to identify a title. TMDB numbers movies and TV shows separately, so an ID alone isn't enough. */
type TitleRef = Pick<MediaItem, "mediaType" | "tmdbId">
