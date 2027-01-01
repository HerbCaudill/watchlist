import type { PeerClient } from "@herbcaudill/hsync/node"
import type { WatchlistCliContext } from "@/cli/types"
import type { WatchlistItem } from "@/schema/WatchlistItem"

/** Read and change the family's saved titles through this machine's hsync peer. */
export function createPeerCollection(
  /** The peer that has them. */
  peer: PeerClient,
): WatchlistCliContext["collection"] {
  /** Call one of the peer's record methods on the watchlist. */
  const call = <T>(method: string, params: Record<string, unknown> = {}) =>
    peer.call<T>(`records.${method}`, { appId: "watchlist", collection: "items", ...params })

  /** List every saved title. */
  const list = () => call<{ id: string; data: WatchlistItem }[]>("list")

  return {
    list,
    // The peer reports a missing record as an error that can't be told apart from other failures.
    get: async id => (await list()).find(entry => entry.id === id)?.data,
    set: (id, data) => call("set", { id, data }),
    patch: (id, data) => call("patch", { id, data }),
    delete: id => call("delete", { id }),
  }
}
