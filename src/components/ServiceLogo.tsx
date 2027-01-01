import { cx } from "@/lib/utils"
import type { StreamingService } from "@/types"

/** Logo of a streaming service. */
export function ServiceLogo({ service, decorative = false, className }: Props) {
  return (
    <img
      src={service.logoUrl}
      alt={decorative ? "" : service.name}
      title={decorative ? undefined : service.name}
      className={cx("size-5 rounded-[5px] shadow-sm ring-1 ring-white/25", className)}
    />
  )
}

/** Props for the ServiceLogo component. */
type Props = {
  /** The service whose logo to show. */
  service: StreamingService
  /** Whether the service's name is already written beside the logo. */
  decorative?: boolean
  /** Extra classes, such as a different size. */
  className?: string
}
