import { useMemo } from "react"
import { encodeQR } from "qr"
import { cx } from "@/lib/utils"

/** QR code drawn as crisp SVG, including the white margin scanners need. */
export function QrCode({ value, label, className }: Props) {
  const { size, path } = useMemo(() => {
    // The lowest error correction gives the biggest squares, which matter more on a clean screen.
    const rows = encodeQR(value, "raw", { ecc: "low", border: 4 })
    const squares = rows.flatMap((row, y) =>
      row.flatMap((isDark, x) => (isDark ? [`M${x} ${y}h1v1h-1z`] : [])),
    )
    return { size: rows.length, path: squares.join("") }
  }, [value])

  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${size} ${size}`}
      shapeRendering="crispEdges"
      className={cx("bg-white", className)}
    >
      <path d={path} fill="black" />
    </svg>
  )
}

/** Props for `QrCode`. */
type Props = {
  /** Text to encode. */
  value: string
  /** Accessible name, such as `QR code for this link`. */
  label: string
  /** Extra classes, mainly for the size. */
  className?: string
}
