import { IconChevronDown } from "@tabler/icons-react"
import { cx } from "@/lib/utils"

/** Compact dropdown shaped like a pill, showing only the chosen option. */
export function PillSelect({ label, value, options, isActive = false, onChange }: Props) {
  return (
    <div
      className={cx(
        "relative flex h-8 min-w-0 items-center gap-1 rounded-full border pr-2 pl-2.5 text-xs font-medium transition-colors sm:pl-3 sm:text-sm",
        "focus-within:ring-ring focus-within:ring-2",
        isActive
          ? "border-foreground bg-foreground text-background"
          : "border-border hover:bg-muted",
      )}
    >
      <span aria-hidden className="truncate">
        {options.find(option => option.value === value)?.label}
      </span>
      <IconChevronDown size={14} className="shrink-0 opacity-60" />
      {/* The real control covers the pill, invisibly. It would otherwise be as wide as its longest
          option, and its text has to be 16px to keep iPhones from zooming in. */}
      <select
        aria-label={label}
        value={value}
        onChange={event => onChange(event.target.value)}
        className="absolute inset-0 w-full cursor-pointer appearance-none text-base opacity-0"
      >
        {options.map(option => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  )
}

/** Props for the PillSelect component. */
type Props = {
  /** What is being chosen, for screen readers. */
  label: string
  /** The chosen option's value. */
  value: string
  /** The options to choose from. */
  options: {
    /** Identifies the option. */
    value: string
    /** Display text. */
    label: string
  }[]
  /** Whether to highlight the pill, because it's hiding something. */
  isActive?: boolean
  /** Called with the new option's value. */
  onChange: (value: string) => void
}
