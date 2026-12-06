import { act, renderHook, waitFor } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { movieFixture, tvShowFixture } from "@/lib/fixtures"
import type { WatchlistItem } from "@/schema/WatchlistItem"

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
    expect(result.current.isOnWatchlist(movieFixture.tmdbId)).toBe(true)
    expect(result.current.isOnWatchlist(tvShowFixture.tmdbId)).toBe(true)
    expect(result.current.isOnWatchlist(999999)).toBe(false)

    act(() => {
      result.current.remove(movieFixture.tmdbId)
    })

    await waitFor(() => expect(result.current.items).toHaveLength(1))
    expect(result.current.isOnWatchlist(movieFixture.tmdbId)).toBe(false)
  })

  it("records watched and rating state independently per person", async () => {
    const { result } = renderHook(() => useWatchlist())

    act(() => {
      result.current.add(movieFixture)
    })
    await waitFor(() => expect(result.current.items).toHaveLength(1))

    await act(async () => {
      await result.current.setWatched(movieFixture.tmdbId, true, "herb")
      await result.current.setRating(movieFixture.tmdbId, 5, "herb")
      await result.current.setRating(movieFixture.tmdbId, 4, "lynne")
    })

    await waitFor(() => {
      const item = result.current.getItem(movieFixture.tmdbId)
      expect(item?.byPerson?.herb?.watched).toBe(true)
      expect(item?.byPerson?.herb?.rating).toBe(5)
      expect(item?.byPerson?.lynne?.watched).toBe(true)
      expect(item?.byPerson?.lynne?.rating).toBe(4)
    })
  })

  it("handles null collection gracefully while loading", () => {
    mockCollection = null
    const { result } = renderHook(() => useWatchlist())
    expect(result.current.items).toEqual([])
    act(() => {
      result.current.add(movieFixture)
      result.current.remove(movieFixture.tmdbId)
    })
    expect(result.current.items).toEqual([])
  })
})
