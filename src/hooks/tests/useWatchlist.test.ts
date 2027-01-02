import { act, renderHook, waitFor } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { movieFixture, noRatingsFixture, tvShowFixture } from "@/lib/fixtures"
import type { WatchlistItem } from "@/schema/WatchlistItem"
import type { MediaItem } from "@/types"

type Listener = () => void

let store = new Map<string, WatchlistItem>()
let listeners = new Set<Listener>()
let mockCollection: {
  list: () => Promise<Array<{ id: string; data: WatchlistItem }>>
  get: (id: string) => Promise<WatchlistItem | undefined>
  set: (id: string, data: WatchlistItem) => Promise<void>
  patch: (id: string, partial: Partial<WatchlistItem>) => Promise<void>
  delete: (id: string) => Promise<boolean>
  subscribe: (fn: Listener) => () => void
} | null = null

function notify() {
  for (const fn of listeners) fn()
}

function makeMockCollection() {
  return {
    list: vi.fn(async () =>
      [...store.entries()].map(([id, data]) => ({ id, data: structuredClone(data) })),
    ),
    get: vi.fn(async (id: string) => {
      const value = store.get(id)
      return value ? structuredClone(value) : undefined
    }),
    set: vi.fn(async (id: string, data: WatchlistItem) => {
      store.set(id, structuredClone(data))
      notify()
    }),
    patch: vi.fn(async (id: string, partial: Partial<WatchlistItem>) => {
      const existing = store.get(id)
      if (!existing) return
      store.set(id, { ...existing, ...partial })
      notify()
    }),
    delete: vi.fn(async (id: string) => {
      const existed = store.delete(id)
      if (existed) notify()
      return existed
    }),
    subscribe: vi.fn((fn: Listener) => {
      listeners.add(fn)
      return () => {
        listeners.delete(fn)
      }
    }),
  }
}

vi.mock("@/hsync/HsyncProvider", () => ({
  useHsync: () => ({
    collection: mockCollection,
    personKey: "herb",
  }),
}))

describe("useWatchlist", () => {
  let useWatchlist: typeof import("../useWatchlist").useWatchlist

  beforeEach(async () => {
    store = new Map()
    listeners = new Set()
    mockCollection = makeMockCollection()
    vi.clearAllMocks()
    const mod = await import("../useWatchlist")
    useWatchlist = mod.useWatchlist
  })

  it("returns an empty items array when no items exist", async () => {
    const { result } = renderHook(() => useWatchlist())
    await waitFor(() => expect(result.current.items).toEqual([]))
  })

  it("adds, queries, and removes movie and TV items", async () => {
    const { result } = renderHook(() => useWatchlist())

    act(() => {
      result.current.add(movieFixture)
      result.current.add(tvShowFixture)
    })

    await waitFor(() => expect(result.current.items).toHaveLength(2))
    expect(result.current.isOnWatchlist(movieFixture)).toBe(true)
    expect(result.current.isOnWatchlist(tvShowFixture)).toBe(true)
    expect(result.current.isOnWatchlist(noRatingsFixture)).toBe(false)

    act(() => {
      result.current.remove(movieFixture)
    })

    await waitFor(() => expect(result.current.items).toHaveLength(1))
    expect(result.current.isOnWatchlist(movieFixture)).toBe(false)
  })

  it("records watched state independently per person", async () => {
    const { result } = renderHook(() => useWatchlist())

    act(() => {
      result.current.add(movieFixture)
    })
    await waitFor(() => expect(result.current.items).toHaveLength(1))

    await act(async () => {
      await result.current.setWatched(movieFixture, true, "herb")
      await result.current.setWatched(movieFixture, true, "lynne")
      await result.current.setWatched(movieFixture, false, "lynne")
    })

    await waitFor(() => {
      const item = result.current.getItem(movieFixture)
      expect(item?.byPerson?.herb?.watched).toBe(true)
      expect(item?.byPerson?.lynne?.watched).toBe(false)
    })
  })

  it("remembers a watched title without putting it on the watchlist", async () => {
    const { result } = renderHook(() => useWatchlist())

    await act(async () => {
      await result.current.setWatched(movieFixture, true)
    })

    await waitFor(() => expect(result.current.watchedIds).toEqual(new Set([movieFixture.id])))
    expect(result.current.items).toEqual([])
    expect(result.current.isOnWatchlist(movieFixture)).toBe(false)

    await act(async () => {
      await result.current.setWatched(movieFixture, false)
    })

    await waitFor(() => expect(result.current.watchedIds).toEqual(new Set()))
    expect(store.size).toBe(0)
  })

  it("takes a title off the watchlist when anyone marks it watched", async () => {
    const { result } = renderHook(() => useWatchlist())

    await act(async () => {
      await result.current.add(movieFixture)
      await result.current.add(tvShowFixture)
      await result.current.setWatched(movieFixture, true, "lynne")
    })

    await waitFor(() =>
      expect(result.current.items.map(item => item.title)).toEqual([tvShowFixture.title]),
    )
    expect(result.current.getItem(movieFixture)?.byPerson?.lynne?.watched).toBe(true)
  })

  it("counts only the current person's watched titles as watched", async () => {
    const { result } = renderHook(() => useWatchlist())

    await act(async () => {
      await result.current.setWatched(movieFixture, true, "lynne")
      await result.current.setWatched(tvShowFixture, true, "herb")
    })

    await waitFor(() => expect(result.current.watchedIds).toEqual(new Set([tvShowFixture.id])))
  })

  it("remembers a title the current person isn't interested in, without putting it on the watchlist", async () => {
    const { result } = renderHook(() => useWatchlist())
    await waitFor(() => expect(result.current.isLoading).toBe(false))

    await act(async () => {
      await result.current.setNotInterested(movieFixture, true)
      await result.current.setNotInterested(tvShowFixture, true, "lynne")
    })
    await waitFor(() => expect(result.current.notInterestedIds).toEqual(new Set([movieFixture.id])))
    expect(result.current.items).toEqual([])
    expect(result.current.watchedIds).toEqual(new Set())

    await act(async () => {
      await result.current.setNotInterested(movieFixture, false)
    })
    await waitFor(() => expect(result.current.notInterestedIds).toEqual(new Set()))
    expect(result.current.getItem(movieFixture)).toBeUndefined()
  })

  it("remembers that a person has watched a title when they aren't interested in it, and the other way around", async () => {
    const { result } = renderHook(() => useWatchlist())
    await waitFor(() => expect(result.current.isLoading).toBe(false))

    await act(async () => {
      await result.current.setWatched(movieFixture, true)
      await result.current.setNotInterested(movieFixture, true)
    })
    await waitFor(() =>
      expect(result.current.getItem(movieFixture)?.byPerson?.herb).toMatchObject({
        watched: true,
        notInterested: true,
      }),
    )

    await act(async () => {
      await result.current.setWatched(movieFixture, false)
    })

    await waitFor(() =>
      expect(result.current.getItem(movieFixture)?.byPerson?.herb).toMatchObject({
        watched: false,
        notInterested: true,
      }),
    )
  })

  it("keeps watched state when a watched title is put back on the watchlist", async () => {
    const { result } = renderHook(() => useWatchlist())

    await act(async () => {
      await result.current.add(movieFixture)
      await result.current.setWatched(movieFixture, true)
    })

    await waitFor(() => expect(result.current.items).toEqual([]))
    expect(result.current.watchedIds).toEqual(new Set([movieFixture.id]))

    await act(async () => {
      await result.current.add(movieFixture)
    })

    await waitFor(() => expect(result.current.items).toHaveLength(1))
    expect(result.current.getItem(movieFixture)?.byPerson?.herb?.watched).toBe(true)
  })

  it("tells a movie and a TV show with the same TMDB ID apart", async () => {
    const show: MediaItem = { ...tvShowFixture, id: "tv-550", tmdbId: movieFixture.tmdbId }
    const { result } = renderHook(() => useWatchlist())

    await act(async () => {
      await result.current.add(movieFixture)
    })

    await waitFor(() => expect(result.current.isOnWatchlist(movieFixture)).toBe(true))
    expect(result.current.isOnWatchlist(show)).toBe(false)
  })

  it("handles null collection gracefully while loading", () => {
    mockCollection = null
    const { result } = renderHook(() => useWatchlist())
    expect(result.current.items).toEqual([])
    act(() => {
      result.current.add(movieFixture)
      result.current.remove(movieFixture)
    })
    expect(result.current.items).toEqual([])
  })
})
