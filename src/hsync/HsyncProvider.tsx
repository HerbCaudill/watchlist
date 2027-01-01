import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react"
import {
  HsyncClient,
  IndexedDBStorageAdapter,
  type Collection,
  type IdentityConfig,
  type SyncServerConfig,
} from "@herbcaudill/hsync/browser"
import { useHoldUpdates } from "@/components/useHoldUpdates"
import { holdUpdatesWhileSaving } from "@/hsync/holdUpdatesWhileSaving"
import { importDxosWatchlist, type ImportDxosWatchlistResult } from "@/lib/importDxosWatchlist"
import { resolvePersonKey } from "@/lib/resolvePersonKey"
import { WatchlistItem } from "@/schema/WatchlistItem"

const IDENTITY_STORAGE_KEY = "hsync:watchlist:identity:v1"
const DB_PREFIX = "watchlist-hsync"

/** Value exposed by `useHsync()`. */
export interface HsyncContextValue {
  /** Live hsync client once initialized. */
  client: HsyncClient | null
  /** Shared family watchlist collection once ready. */
  collection: Collection<WatchlistItem> | null
  /** Persisted identity coordinates for this device. */
  identity: IdentityConfig | null
  /** Normalized key identifying the current person (e.g. "herb", "lynne"). */
  personKey: string
  /** Current lifecycle state. */
  status: "loading" | "ready" | "error"
  /** Last initialization or sync error, if any. */
  error: string | null
  /** Mint a one-time device link adding another browser or peer to this personal group. */
  createDeviceLink: () => Promise<string>
  /** Mint a one-time person invitation link adding a new person to the family group. */
  createPersonInvitation: (personName?: string) => Promise<string>
  /** Re-enroll this browser by redeeming a device link or person invitation. */
  joinLink: (link: string, personName?: string) => Promise<void>
  /** Import legacy DXOS WatchlistItem JSON into the synced family collection. */
  importDxosJson: (raw: unknown) => Promise<ImportDxosWatchlistResult>
}

const HsyncContext = createContext<HsyncContextValue | null>(null)

/** Resolve optional sync server settings from Vite environment variables. */
function getConfiguredSyncServer(): SyncServerConfig | undefined {
  const url = import.meta.env.VITE_HSYNC_SERVER_URL?.trim()
  if (!url) return undefined
  const verifyingKey = import.meta.env.VITE_HSYNC_SERVER_KEY?.trim() || undefined
  return { url, ...(verifyingKey ? { verifyingKey } : {}) }
}

/** Read persisted IdentityConfig and its IndexedDB database name from localStorage. */
function loadSavedState(): { identity: IdentityConfig; dbName: string } | undefined {
  try {
    const raw = localStorage.getItem(IDENTITY_STORAGE_KEY)
    if (!raw) return undefined
    const parsed = JSON.parse(raw) as { identity?: IdentityConfig; dbName?: string }
    if (!parsed.identity?.registryUrl) return undefined
    return {
      identity: parsed.identity,
      dbName: parsed.dbName ?? `${DB_PREFIX}-default`,
    }
  } catch {
    return undefined
  }
}

/** Persist IdentityConfig and its IndexedDB database name to localStorage. */
function saveState(identity: IdentityConfig, dbName: string): void {
  localStorage.setItem(IDENTITY_STORAGE_KEY, JSON.stringify({ identity, dbName }))
}

/** Open the family watchlist collection on an initialized HsyncClient. */
async function openWatchlistCollection(client: HsyncClient): Promise<Collection<WatchlistItem>> {
  return client.defineCollection<WatchlistItem>({
    appId: "watchlist",
    appName: "Watchlist",
    appDescription: "Movies and TV shows to watch together",
    name: "items",
    description:
      "Shared family watchlist with per-person watched and rating state, plus watched and rejected titles that aren't on the list (onWatchlist: false)",
    audience: "family",
    storage: "inline",
    schema: WatchlistItem,
  })
}

/** React provider that initializes `@herbcaudill/hsync` in IndexedDB and opens the watchlist collection. */
export function HsyncProvider({ children }: Props) {
  const [client, setClient] = useState<HsyncClient | null>(null)
  const [collection, setCollection] = useState<Collection<WatchlistItem> | null>(null)
  const [identity, setIdentity] = useState<IdentityConfig | null>(null)
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading")
  const [error, setError] = useState<string | null>(null)
  const clientRef = useRef<HsyncClient | null>(null)

  const applyClient = useCallback(async (nextClient: HsyncClient, nextIdentity: IdentityConfig) => {
    const col = await openWatchlistCollection(nextClient).catch(async (err: unknown) => {
      await nextClient.close().catch(() => {})
      throw err
    })
    const previous = clientRef.current
    clientRef.current = nextClient
    setClient(nextClient)
    setCollection(col)
    setIdentity(nextIdentity)
    setStatus("ready")
    setError(null)
    if (previous && previous !== nextClient) {
      await previous.close().catch(() => {})
    }
  }, [])

  // Reloading now could interrupt an invitation that only works once.
  useHoldUpdates(status === "loading", "Watchlist is still starting. Try again in a moment.")

  useEffect(() => {
    if (client && collection) return holdUpdatesWhileSaving(collection, client.repo)
  }, [client, collection])

  useEffect(() => {
    let cancelled = false

    async function init() {
      try {
        const hash = window.location.hash
        const hasInviteFragment = hash.includes("hsync=")
        const syncServer = getConfiguredSyncServer()

        if (hasInviteFragment) {
          const dbName = `${DB_PREFIX}-${crypto.randomUUID().slice(0, 8)}`
          const storage = new IndexedDBStorageAdapter({ database: dbName })
          const joined = await HsyncClient.join({
            link: window.location.href,
            storage,
            syncServer,
            deviceName: "Browser",
          })
          if (cancelled) {
            await joined.client.close()
            return
          }
          saveState(joined.identity, dbName)
          window.history.replaceState(null, "", window.location.pathname + window.location.search)
          await applyClient(joined.client, joined.identity)
          return
        }

        const saved = loadSavedState()
        if (saved) {
          const storage = new IndexedDBStorageAdapter({ database: saved.dbName })
          const effectiveIdentity: IdentityConfig =
            !saved.identity.syncServer && syncServer
              ? { ...saved.identity, syncServer }
              : saved.identity
          const opened = await HsyncClient.open({
            identity: effectiveIdentity,
            storage,
          })
          if (cancelled) {
            await opened.close()
            return
          }
          await applyClient(opened, effectiveIdentity)
          return
        }

        const dbName = `${DB_PREFIX}-${crypto.randomUUID().slice(0, 8)}`
        const storage = new IndexedDBStorageAdapter({ database: dbName })
        const bootstrapped = await HsyncClient.bootstrap({
          storage,
          syncServer,
          personName: "Herb",
          deviceName: "Browser",
        })
        if (cancelled) {
          await bootstrapped.client.close()
          return
        }
        saveState(bootstrapped.identity, dbName)
        await applyClient(bootstrapped.client, bootstrapped.identity)
      } catch (err) {
        if (cancelled) return
        setError(err instanceof Error ? err.message : String(err))
        setStatus("error")
      }
    }

    void init()
    return () => {
      cancelled = true
      const active = clientRef.current
      clientRef.current = null
      if (active) void active.close().catch(() => {})
    }
  }, [applyClient])

  const createDeviceLink = useCallback(async () => {
    if (!clientRef.current) throw new Error("Sync client is not ready yet")
    const baseUrl = `${window.location.origin}/movies/watchlist`
    const created = await clientRef.current.createDeviceLink(baseUrl)
    return created.link
  }, [])

  const createPersonInvitation = useCallback(async (personName?: string) => {
    if (!clientRef.current) throw new Error("Sync client is not ready yet")
    const baseUrl = `${window.location.origin}/movies/watchlist`
    const created = await clientRef.current.createPersonInvitation({
      personName: personName?.trim() || undefined,
      baseUrl,
    })
    return created.link
  }, [])

  const joinLink = useCallback(
    async (link: string, personName?: string) => {
      const dbName = `${DB_PREFIX}-${crypto.randomUUID().slice(0, 8)}`
      const storage = new IndexedDBStorageAdapter({ database: dbName })
      const joined = await HsyncClient.join({
        link,
        storage,
        syncServer: getConfiguredSyncServer(),
        personName: personName?.trim() || undefined,
        deviceName: "Browser",
      })
      saveState(joined.identity, dbName)
      await applyClient(joined.client, joined.identity)
    },
    [applyClient],
  )

  const importDxosJson = useCallback(
    async (raw: unknown) => {
      if (!collection) throw new Error("Watchlist collection is not ready yet")
      return importDxosWatchlist(raw, collection)
    },
    [collection],
  )

  const personKey = useMemo(() => resolvePersonKey(identity), [identity])

  const value = useMemo<HsyncContextValue>(
    () => ({
      client,
      collection,
      identity,
      personKey,
      status,
      error,
      createDeviceLink,
      createPersonInvitation,
      joinLink,
      importDxosJson,
    }),
    [
      client,
      collection,
      identity,
      personKey,
      status,
      error,
      createDeviceLink,
      createPersonInvitation,
      joinLink,
      importDxosJson,
    ],
  )

  return <HsyncContext.Provider value={value}>{children}</HsyncContext.Provider>
}

/** Access the hsync client, watchlist collection, and invitation helpers. */
export function useHsync(): HsyncContextValue {
  const ctx = useContext(HsyncContext)
  if (!ctx) {
    throw new Error("useHsync must be used within an HsyncProvider")
  }
  return ctx
}

/** Props for `HsyncProvider`. */
type Props = {
  /** Child components. */
  children: React.ReactNode
}
