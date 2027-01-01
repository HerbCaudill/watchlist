import { JustWatchCredit } from "@/components/JustWatchCredit"
import { ServiceLogo } from "@/components/ServiceLogo"
import { getMyServices } from "@/lib/getMyServices"
import type { StreamingService } from "@/types"

/** Which of our services stream a title, or where else it is if none of them do. */
export function StreamingInfo({ services }: Props) {
  const mine = getMyServices(services)
  // A plan with ads is the same service at a lower price.
  const others = services.map(service => service.name).filter(name => !/with ads$/i.test(name))

  return (
    <div className="flex flex-col gap-1.5">
      {mine.length > 0 ? (
        <ul className="flex flex-wrap gap-x-4 gap-y-2">
          {mine.map(service => (
            <li key={service.id} className="flex items-center gap-2 text-sm font-medium">
              <ServiceLogo service={service} decorative className="size-7 rounded-md" />
              {service.name}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted-foreground text-sm">
          {others.length > 0
            ? `Not on your services. In Spain it’s on ${listFormat.format(others)}.`
            : "Not streaming in Spain"}
        </p>
      )}
      <JustWatchCredit />
    </div>
  )
}

/** Joins names into a phrase, such as "A, B, and C". */
const listFormat = new Intl.ListFormat("en-US")

/** Props for the StreamingInfo component. */
type Props = {
  /** Every subscription service that streams the title. */
  services: StreamingService[]
}
