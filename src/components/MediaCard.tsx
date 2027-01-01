import { IconEyeCheck, IconMinus, IconPlus, IconX } from "@tabler/icons-react"
import { PosterImage } from "@/components/PosterImage"
import { ScoreBadge } from "@/components/ScoreBadge"
import { ServiceLogo } from "@/components/ServiceLogo"
import { getMyServices } from "@/lib/getMyServices"
import { cx } from "@/lib/utils"
import type { MediaItem, StreamingService } from "@/types"

/** Card displaying a movie or TV show with poster, title, year, score badge, our services that stream it, and action buttons. */
export function MediaCard({
  item,
  services = [],
  onAction,
  onMarkWatched,
  onNotInterested,
  isOnWatchlist = false,
}: Props) {
  const buttonClasses = cx(
    "absolute flex h-7 w-7 items-center justify-center rounded-full",
    "text-white shadow-md transition-opacity",
    "opacity-0 group-hover:opacity-100 focus:opacity-100",
    // Touch screens can't hover, so there the buttons have to be visible all the time.
    (onMarkWatched || onNotInterested) && "pointer-coarse:opacity-100",
  )

  return (
    <div className="group relative flex flex-col">
      {/* Poster with score overlay */}
      <div className="relative">
        <PosterImage src={item.posterUrl} alt={item.title} size="full" />

        {/* On a narrow poster, logos that don't fit beside the score wrap to a row above. */}
        <div className="absolute inset-x-1.5 bottom-1.5 flex items-end gap-1">
          {item.normalizedScore != null && <ScoreBadge score={item.normalizedScore} size="sm" />}
          <div className="ml-auto flex flex-wrap-reverse justify-end gap-1">
            {getMyServices(services).map(service => (
              <ServiceLogo key={service.id} service={service} />
            ))}
          </div>
        </div>

        {onAction && (
          <button
            aria-label={isOnWatchlist ? "Remove from watchlist" : "Add to watchlist"}
            onClick={() => onAction(item)}
            className={cx(
              buttonClasses,
              "top-1.5 right-1.5",
              isOnWatchlist ? "bg-red-600 hover:bg-red-700" : "bg-green-600 hover:bg-green-700",
            )}
          >
            {isOnWatchlist ? (
              <IconMinus size={16} stroke={2.5} />
            ) : (
              <IconPlus size={16} stroke={2.5} />
            )}
          </button>
        )}

        {onMarkWatched && (
          <button
            aria-label="Mark watched"
            title="Mark watched"
            onClick={() => onMarkWatched(item)}
            className={cx(buttonClasses, "top-1.5 left-1.5 bg-neutral-800 hover:bg-neutral-950")}
          >
            <IconEyeCheck size={16} stroke={2} />
          </button>
        )}

        {/* Below the add button, because three in a row would be too close together on a phone. */}
        {onNotInterested && (
          <button
            aria-label="Not interested"
            title="Not interested"
            onClick={() => onNotInterested(item)}
            className={cx(buttonClasses, "top-11 right-1.5 bg-neutral-800 hover:bg-neutral-950")}
          >
            <IconX size={16} stroke={2.5} />
          </button>
        )}
      </div>

      {/* Text info */}
      <div className="mt-1.5">
        <p className="line-clamp-2 text-sm leading-tight font-medium">{item.title}</p>
        {item.year != null && <p className="text-muted-foreground mt-0.5 text-xs">{item.year}</p>}
      </div>
    </div>
  )
}

/** Props for the MediaCard component. */
type Props = {
  /** The media item to display. */
  item: MediaItem
  /** Every service that streams the item, if known. Only the ones we have are shown. */
  services?: StreamingService[]
  /** Callback when the action button is clicked. Button is hidden when not provided. */
  onAction?: (item: MediaItem) => void
  /** Callback when the "Mark watched" button is clicked. Button is hidden when not provided. */
  onMarkWatched?: (item: MediaItem) => void
  /** Callback when the "Not interested" button is clicked. Button is hidden when not provided. */
  onNotInterested?: (item: MediaItem) => void
  /** Whether this item is already on the user's watchlist. Controls the action button icon. */
  isOnWatchlist?: boolean
}
