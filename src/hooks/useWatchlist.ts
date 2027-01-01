import { useCallback, useEffect, useMemo, useState } from "react"
import { useHsync } from "@/hsync/HsyncProvider"
import { createWatchlistActions, type TitleRef } from "@/lib/createWatchlistActions"
import { type WatchlistItem, watchlistRecordId } from "@/schema/WatchlistItem"
import type { MediaItem } from "@/types"

/**
 * Hook for managing the shared family watchlist via `@herbcaudill/hsync`.
 * Provides reactive access to items plus add, remove, and per-person updates.
 * A title someone has watched or rejected is remembered whether or not it's on the watchlist.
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

  /** IDs of every title the current person has rejected. */
  const notInterestedIds = useMemo(
    () =>
      new Set(
        (records ?? []).filter(record => record.byPerson?.[personKey]?.notInterested).map(recordId),
      ),
    [records, personKey],
  )

  const actions = useMemo(
    () => (collection ? createWatchlistActions(collection) : undefined),
    [collection],
  )

  /** Add a title to the shared family watchlist. */
  const add = useCallback(
    async (/** The title to add */ item: MediaItem) => actions?.add(item),
    [actions],
  )

  /** Take a title off the watchlist, remembering who has watched or rejected it. */
  const remove = useCallback(
    async (/** The title to remove */ item: TitleRef) => actions?.remove(item),
    [actions],
  )

  /** Look up a title's record if it's on the watchlist or someone has watched or rejected it. */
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

  /** Set whether a person (defaults to the current device's person) has watched a title. */
  const setWatched = useCallback(
    async (
      /** The title to update. */
      item: MediaItem,
      /** Whether the person has watched the title. */
      watched: boolean,
      /** Optional person key override; defaults to the current person. */
      person: string = personKey,
    ) => actions?.setWatched(item, watched, person),
    [actions, personKey],
  )

  /** Set a person's 1-5 rating for a title (automatically marks watched when rating). */
  const setRating = useCallback(
    async (
      /** The title to update. */
      item: MediaItem,
      /** Rating on a 1-5 scale, or undefined to clear the rating. */
      rating: number | undefined,
      /** Optional person key override; defaults to the current person. */
      person: string = personKey,
    ) => actions?.setRating(item, rating, person),
    [actions, personKey],
  )

  /** Set whether a person (defaults to the current device's person) has rejected a title. */
  const setNotInterested = useCallback(
    async (
      /** The title to update. */
      item: MediaItem,
      /** Whether the person has rejected it. */
      notInterested: boolean,
      /** Optional person key override; defaults to the current person. */
      person: string = personKey,
    ) => actions?.setNotInterested(item, notInterested, person),
    [actions, personKey],
  )

  return useMemo(
    () => ({
      items,
      watchedIds,
      notInterestedIds,
      isLoading: records === null && status !== "error",
      add,
      remove,
      isOnWatchlist,
      getItem,
      setWatched,
      setRating,
      setNotInterested,
      currentPersonKey: personKey,
    }),
    [
      items,
      watchedIds,
      notInterestedIds,
      records,
      status,
      add,
      remove,
      isOnWatchlist,
      getItem,
      setWatched,
      setRating,
      setNotInterested,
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
