import { MY_STREAMING_SERVICES } from "@/lib/constants"
import type { StreamingService } from "@/types"

/** Pick out the services we subscribe to, in our own order and under the names we use. */
export function getMyServices(
  /** Every service that streams a title. */
  services: StreamingService[],
): StreamingService[] {
  return MY_STREAMING_SERVICES.flatMap(mine => {
    const service = services.find(({ id }) => id === mine.id)
    return service ? [{ ...service, name: mine.name }] : []
  })
}
