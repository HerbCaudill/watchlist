import { afterEach, beforeEach, expect, it, vi } from "vitest"
import { updateHolds } from "@/components/updateHolds"
import { holdUpdatesWhileSaving } from "../holdUpdatesWhileSaving"

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
  updateHolds.clear()
})

it("holds updates until the latest change is stored", async () => {
  const { change, saves } = setUp()
  expect(updateHolds.size).toBe(0)

  change()
  change()
  saves[0].resolve()
  await vi.advanceTimersByTimeAsync(0)
  expect(updateHolds.size).toBe(1)

  saves[1].resolve()
  await vi.advanceTimersByTimeAsync(0)
  expect(updateHolds.size).toBe(0)
})

it("keeps holding while a change can't be stored, and tries again", async () => {
  const { change, saves } = setUp()
  change()
  saves[0].reject(new Error("Waiting for keyhive"))
  await vi.advanceTimersByTimeAsync(1000)
  expect(updateHolds.size).toBe(1)

  saves[1].resolve()
  await vi.advanceTimersByTimeAsync(0)
  expect(updateHolds.size).toBe(0)
})

it("stops holding when it stops watching", () => {
  const { change, stop } = setUp()
  change()
  stop()
  expect(updateHolds.size).toBe(0)
})

/** Watch a collection whose changes and saves the test controls. */
function setUp() {
  let listener = () => {}
  const saves: { resolve: () => void; reject: (error: Error) => void }[] = []
  const stop = holdUpdatesWhileSaving(
    {
      subscribe: callback => {
        listener = callback
        return () => {}
      },
    },
    {
      flush: () => new Promise<void>((resolve, reject) => saves.push({ resolve, reject })),
    },
  )
  return { change: () => listener(), saves, stop }
}
