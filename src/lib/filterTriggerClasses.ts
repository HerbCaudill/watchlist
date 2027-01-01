import { cx } from "@/lib/utils"

/** Classes for a button in the filter row, which sits on the app's dark red background. */
export function filterTriggerClasses(
  /** Whether to highlight the button, because its filter is hiding something. */
  isActive = false,
) {
  return cx(
    "flex h-8 min-w-0 items-center gap-1.5 rounded-md border px-2.5 text-sm font-medium shadow-none transition-colors outline-none",
    // All three have to fit across the smallest phones.
    "max-[359px]:gap-1 max-[359px]:px-2 max-[359px]:text-xs",
    "focus-visible:ring-2 focus-visible:ring-white/60 disabled:opacity-50",
    isActive
      ? "text-foreground border-white bg-white"
      : "border-white/25 text-white/90 not-disabled:hover:bg-white/10",
  )
}
