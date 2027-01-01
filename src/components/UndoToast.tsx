import { useEffect } from "react"

/** Brief message at the bottom of the screen saying what just happened, with a button to undo it. */
export function UndoToast({ message, onUndo, onExpire }: Props) {
  useEffect(() => {
    const timer = setTimeout(onExpire, VISIBLE_MS)
    return () => clearTimeout(timer)
  }, [onExpire])

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
      <div
        role="status"
        className="pointer-events-auto flex max-w-full items-center gap-2 rounded-lg bg-neutral-900 py-1.5 pr-1.5 pl-4 text-sm text-white shadow-lg"
      >
        <span className="truncate">{message}</span>
        <button
          type="button"
          onClick={onUndo}
          className="shrink-0 rounded-md px-3 py-1.5 font-semibold text-amber-300 transition-colors hover:bg-white/10"
        >
          Undo
        </button>
      </div>
    </div>
  )
}

/** How long the message stays up. */
const VISIBLE_MS = 8_000

/** Props for the UndoToast component. */
type Props = {
  /** What just happened. */
  message: string
  /** Called when the Undo button is clicked. */
  onUndo: () => void
  /** Called when the message has been up long enough. Must keep the same identity between renders. */
  onExpire: () => void
}
