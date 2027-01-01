import { IconChevronDown } from "@tabler/icons-react"
import { Checkbox } from "@/components/ui/checkbox"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { filterTriggerClasses } from "@/lib/filterTriggerClasses"
import { cx } from "@/lib/utils"

/** Button that opens a list of checkboxes, and says what's checked. */
export function CheckboxFilter({
  label,
  options,
  checked,
  allLabel,
  isAllByDefault = false,
  onChange,
}: Props) {
  const isAllChecked = options.length > 0 && options.every(({ id }) => checked.includes(id))
  const isActive = isAllByDefault ? options.length > 0 && !isAllChecked : checked.length > 0
  const summary = isActive ? summarize({ label, options, checked, allLabel, isAllChecked }) : label

  return (
    <Popover>
      <PopoverTrigger
        disabled={options.length === 0 && checked.length === 0}
        aria-label={isActive ? `${label}: ${summary}` : label}
        className={filterTriggerClasses(isActive)}
      >
        <span className="truncate">{summary}</span>
        <IconChevronDown size={14} className="shrink-0 opacity-60" />
      </PopoverTrigger>
      <PopoverContent
        align="start"
        collisionPadding={8}
        aria-label={label}
        className="flex max-h-(--radix-popover-content-available-height) w-56 flex-col p-0"
      >
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-1">
          {allLabel && (
            <CheckboxRow
              label={allLabel}
              checked={isAllChecked}
              onChange={isChecked => onChange(isChecked ? options.map(({ id }) => id) : [])}
              className="font-medium"
            />
          )}
          {options.map(({ id, name }) => (
            <CheckboxRow
              key={id}
              label={name}
              checked={checked.includes(id)}
              onChange={isChecked =>
                onChange(isChecked ? [...checked, id] : checked.filter(other => other !== id))
              }
            />
          ))}
        </div>
        {isActive && !isAllByDefault && (
          <div className="border-t p-1">
            <button
              type="button"
              onClick={() => onChange([])}
              className="text-muted-foreground hover:bg-accent hover:text-foreground w-full rounded-sm px-2 py-2 text-left text-sm transition-colors"
            >
              Clear
            </button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  )
}

/** One checkbox and its label, which can be clicked anywhere. */
function CheckboxRow({
  /** Text beside the checkbox. */
  label,
  /** Whether it's checked. */
  checked,
  /** Called with whether it's now checked. */
  onChange,
  /** Extra classes. */
  className,
}: {
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
  className?: string
}) {
  return (
    <label
      className={cx(
        "hover:bg-accent flex cursor-pointer items-center gap-2.5 rounded-sm px-2 py-2 text-sm select-none",
        className,
      )}
    >
      <Checkbox
        checked={checked}
        onCheckedChange={value => onChange(value === true)}
        className="border-neutral-400"
      />
      {label}
    </label>
  )
}

/** Describe what's checked in a few words. */
function summarize({
  label,
  options,
  checked,
  allLabel,
  isAllChecked,
}: Pick<Props, "label" | "options" | "checked" | "allLabel"> & {
  /** Whether every option is checked. */
  isAllChecked: boolean
}) {
  if (isAllChecked && allLabel) return allLabel
  const noun = label.toLowerCase()
  if (checked.length === 0) return `No ${noun}s`
  if (checked.length > 1) return `${checked.length} ${noun}s`
  return options.find(({ id }) => id === checked[0])?.name ?? `1 ${noun}`
}

/** Props for the CheckboxFilter component. */
type Props = {
  /** What is being filtered, as a singular noun such as "Genre". */
  label: string
  /** The options to choose from. */
  options: {
    /** Identifies the option. */
    id: number
    /** Display text. */
    name: string
  }[]
  /** IDs of the options that are checked. */
  checked: number[]
  /** Text for an extra checkbox that checks or clears every option. Left out when not provided. */
  allLabel?: string
  /** Whether everything is checked until someone unchecks something, rather than the other way around. */
  isAllByDefault?: boolean
  /** Called with the IDs of the options that are now checked. */
  onChange: (checked: number[]) => void
}
