import { updateHolds } from "@/components/updateHolds"

/**
 * Hold app updates from each change until it's stored on this device, because an update reloads the
 * page. Returns a function that stops watching.
 */
export function holdUpdatesWhileSaving(
  /** Where changes are made. */
  collection: Changes,
  /** Where they're stored. */
  repo: Storage,
) {
  const hold = { message: "Your last change is still being saved. Try again in a moment." }
  let latestChange = 0
  let retry: ReturnType<typeof setTimeout> | undefined

  const save = async (/** The change to wait for. */ change: number) => {
    try {
      await repo.flush()
      if (change === latestChange) updateHolds.delete(hold)
    } catch {
      // hsync keeps a write it couldn't store yet, such as one waiting for an encryption key.
      if (change === latestChange) retry = setTimeout(() => void save(change), retryDelay)
    }
  }

  const unsubscribe = collection.subscribe(() => {
    updateHolds.add(hold)
    clearTimeout(retry)
    void save(++latestChange)
  })

  return () => {
    unsubscribe()
    latestChange++
    clearTimeout(retry)
    updateHolds.delete(hold)
  }
}

const retryDelay = 1000

type Changes = {
  /** Call a listener after each change. Returns a function that stops. */
  subscribe: (listener: () => void) => () => void
}

type Storage = {
  /** Wait until every change is stored. */
  flush: () => Promise<void>
}
