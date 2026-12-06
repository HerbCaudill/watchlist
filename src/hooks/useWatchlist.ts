import { useCallback, useEffect, useMemo, useState } from "react"
import { useHsync } from "@/hsync/HsyncProvider"
import {
  type PersonWatchState,
  type WatchlistItem,
  watchlistRecordId,
} from "@/schema/WatchlistItem"
import type { MediaItem } from "@/types"

/**
 * Hook for managing the shared family watchlist via `@herbcaudill/hsync`.
 * Provides reactive access to items plus add, remove, and per-person watched/rating updates.
 */
export function useWatchlist() {
  const { collection, personKey } = useHsync()
  const [items, setItems] = useState<WatchlistItem[]>([])

  useEffect(() => {
    if (!collection) {
      setItems([])
      return
    }
    let cancelled = false

    const refresh = async () => {
      const entries = await collection.list()
      if (cancelled) return
      const sorted = entries
        .map(entry => entry.data)
        .sort((a, b) => b.addedAt.localeCompare(a.addedAt))
      setItems(sorted)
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

  /** Add a MediaItem to the shared family watchlist. */
  const add = useCallback(
    (/** The media item to add */ item: MediaItem) => {
      if (!collection) return
      const id = watchlistRecordId(item.mediaType, item.tmdbId)
      const record: WatchlistItem = {
        tmdbId: item.tmdbId,
        title: item.title,
        ...(item.year !== undefined ? { year: item.year } : {}),
        ...(item.posterUrl !== undefined ? { posterUrl: item.posterUrl } : {}),
        mediaType: item.mediaType,
        ...(item.overview !== undefined ? { overview: item.overview } : {}),
        ...(item.normalizedScore !== undefined ? { normalizedScore: item.normalizedScore } : {}),
        addedAt: new Date().toISOString(),
        byPerson: item.byPerson ?? {},
      }
      void collection.set(id, record)
    },
    [collection],
  )

  /** Remove a watchlist item by its TMDB ID. */
  const remove = useCallback(
    (/** The TMDB ID of the item to remove */ tmdbId: number) => {
      if (!collection) return
      const existing = items.find(i => i.tmdbId === tmdbId)
      if (!existing) return
      const id = watchlistRecordId(existing.mediaType, existing.tmdbId)
      void collection.delete(id)
    },
    [collection, items],
  )

  /** Check whether an item with the given TMDB ID is on the watchlist. */
  const isOnWatchlist = useCallback(
    (/** The TMDB ID to check */ tmdbId: number) => items.some(i => i.tmdbId === tmdbId),
    [items],
  )

  /** Look up a synced WatchlistItem by its TMDB ID. */
  const getItem = useCallback(
    (/** The TMDB ID to look up */ tmdbId: number) => items.find(i => i.tmdbId === tmdbId),
    [items],
  )

  /** Set whether a person (defaults to the current device's person) has watched an item. */
  const setWatched = useCallback(
    async (
      /** TMDB ID of the watchlist item. */
      tmdbId: number,
      /** Whether the person has watched the title. */
      watched: boolean,
      /** Optional person key override; defaults to the current person. */
      targetPerson: string = personKey,
    ) => {
      if (!collection) return
      const existing = items.find(i => i.tmdbId === tmdbId)
      if (!existing) return
      const id = watchlistRecordId(existing.mediaType, existing.tmdbId)
      const latest = (await collection.get(id)) ?? existing
      const prev = latest.byPerson?.[targetPerson]
      const nextPersonState: PersonWatchState = {
        watched,
        ...(watched ? { watchedAt: prev?.watchedAt ?? new Date().toISOString() } : {}),
        ...(prev?.rating !== undefined ? { rating: prev.rating } : {}),
      }
      await collection.patch(id, {
        byPerson: {
          ...(latest.byPerson ?? {}),
          [targetPerson]: nextPersonState,
        },
      })
    },
    [collection, items, personKey],
  )

  /** Set a person's 1-5 rating for a watchlist item (automatically marks watched when rating). */
  const setRating = useCallback(
    async (
      /** TMDB ID of the watchlist item. */
      tmdbId: number,
      /** Rating on a 1-5 scale, or undefined to clear the rating. */
      rating: number | undefined,
      /** Optional person key override; defaults to the current person. */
      targetPerson: string = personKey,
    ) => {
      if (!collection) return
      const existing = items.find(i => i.tmdbId === tmdbId)
      if (!existing) return
      const id = watchlistRecordId(existing.mediaType, existing.tmdbId)
      const latest = (await collection.get(id)) ?? existing
      const prev = latest.byPerson?.[targetPerson]
      const watched = rating !== undefined ? true : (prev?.watched ?? false)
      const nextPersonState: PersonWatchState = {
        watched,
        ...(watched ? { watchedAt: prev?.watchedAt ?? new Date().toISOString() } : {}),
        ...(rating !== undefined ? { rating } : {}),
      }
      await collection.patch(id, {
        byPerson: {
          ...(latest.byPerson ?? {}),
          [targetPerson]: nextPersonState,
        },
      })
    },
    [collection, items, personKey],
  )

  return useMemo(
    () => ({
      items,
      add,
      remove,
      isOnWatchlist,
      getItem,
      setWatched,
      setRating,
      currentPersonKey: personKey,
    }),
    [items, add, remove, isOnWatchlist, getItem, setWatched, setRating, personKey],
  )
}
