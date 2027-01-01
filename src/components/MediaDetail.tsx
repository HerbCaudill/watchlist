import {
  IconArrowLeft,
  IconBrandGoogle,
  IconCheck,
  IconEye,
  IconMinus,
  IconPlus,
  IconStar,
  IconStarFilled,
  IconX,
} from "@tabler/icons-react"
import { CastList } from "@/components/CastList"
import { PosterImage } from "@/components/PosterImage"
import { RatingsBar } from "@/components/RatingsBar"
import { ScoreBadge } from "@/components/ScoreBadge"
import { StreamingInfo } from "@/components/StreamingInfo"
import { buildGoogleSearchUrl } from "@/lib/buildGoogleSearchUrl"
import { formatList } from "@/lib/formatList"
import { cx } from "@/lib/utils"
import type { PersonWatchState } from "@/schema/WatchlistItem"
import type { Genre, MediaItem, StreamingService, TitleDetails } from "@/types"

/** Full detail view for a movie or TV show, with poster, plot, cast, ratings, per-person watch state, trailer, and actions. */
export function MediaDetail({
  item,
  genres = [],
  services,
  details,
  isOnWatchlist = false,
  currentPersonKey,
  byPerson,
  onToggleWatched,
  onRate,
  onToggleNotInterested,
  onAction,
  onClose,
}: Props) {
  const effectiveByPerson = byPerson ?? item.byPerson ?? {}
  const myState = currentPersonKey ? effectiveByPerson[currentPersonKey] : undefined
  const otherPeople = Object.entries(effectiveByPerson).filter(
    ([person]) => person !== currentPersonKey,
  )

  // Discover leaves out titles that are watched or on the watchlist anyway.
  const canReject = onToggleNotInterested && !isOnWatchlist && !myState?.watched

  const facts = [
    item.year,
    details?.runtime && formatRuntime(details.runtime),
    details?.seasons && `${details.seasons} ${details.seasons === 1 ? "season" : "seasons"}`,
    genres.map(genre => genre.name).join(", "),
  ].filter(Boolean)

  return (
    <div>
      {/* Top bar: back button + action button */}
      <div className="mb-4 flex items-center justify-between">
        {onClose && (
          <button
            aria-label="Back"
            onClick={onClose}
            className={cx(
              "flex h-8 w-8 items-center justify-center rounded-full",
              "text-muted-foreground hover:bg-muted transition-colors",
            )}
          >
            <IconArrowLeft size={20} stroke={2} />
          </button>
        )}
        {onAction && (
          <button
            aria-label={isOnWatchlist ? "Remove from watchlist" : "Add to watchlist"}
            onClick={() => onAction(item)}
            className={cx(
              "flex h-8 w-8 items-center justify-center rounded-full text-white transition-colors",
              isOnWatchlist ? "bg-red-600 hover:bg-red-700" : "bg-green-600 hover:bg-green-700",
            )}
          >
            {isOnWatchlist ? (
              <IconMinus size={18} stroke={2.5} />
            ) : (
              <IconPlus size={18} stroke={2.5} />
            )}
          </button>
        )}
      </div>

      {/* Poster and info side by side, with the trailer below, or beside them when there's room */}
      <div className="flex flex-col gap-6 sm:flex-row sm:flex-wrap xl:flex-nowrap">
        {/* Poster */}
        <div className="shrink-0">
          <PosterImage src={item.posterUrl} alt={item.title} size="lg" />
        </div>

        {/* Info */}
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          {/* Title, basic facts, and who made it */}
          <div>
            <h2 className="text-2xl font-bold">{item.title}</h2>
            {facts.length > 0 && (
              <ul className="text-muted-foreground mt-0.5 flex flex-wrap gap-x-4 text-sm">
                {facts.map(fact => (
                  <li key={fact}>{fact}</li>
                ))}
              </ul>
            )}
            {details && details.makers.length > 0 && (
              <p className="text-muted-foreground mt-0.5 text-sm">
                {item.mediaType === "movie" ? "Directed" : "Created"} by{" "}
                {formatList(details.makers)}
              </p>
            )}
          </div>

          {/* Score and ratings */}
          <div data-testid="ratings-row" className="flex items-center gap-4">
            {item.normalizedScore != null && <ScoreBadge score={item.normalizedScore} size="lg" />}
            <RatingsBar ratings={item.ratings} />
          </div>

          {/* Where to watch */}
          {services && <StreamingInfo services={services} />}

          {/* Per-person watched & rating controls */}
          {(onToggleWatched || onRate || canReject) && (
            <div className="border-border flex flex-wrap items-center gap-3 border-y py-2.5 text-sm">
              {onToggleWatched && (
                <button
                  type="button"
                  aria-pressed={Boolean(myState?.watched)}
                  onClick={() => onToggleWatched(!myState?.watched)}
                  className={cx(
                    "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                    myState?.watched
                      ? "border-green-600 bg-green-50 text-green-800"
                      : "border-border text-muted-foreground hover:bg-muted",
                  )}
                >
                  {myState?.watched ? <IconCheck size={14} /> : <IconEye size={14} />}
                  {myState?.watched ? "Watched" : "Mark watched"}
                </button>
              )}

              {onRate && (
                <div className="flex items-center gap-0.5" role="group" aria-label="Your rating">
                  {[1, 2, 3, 4, 5].map(star => {
                    const filled = (myState?.rating ?? 0) >= star
                    return (
                      <button
                        key={star}
                        type="button"
                        aria-label={`Rate ${star} out of 5`}
                        onClick={() => onRate(myState?.rating === star ? undefined : star)}
                        className="p-0.5 text-amber-500 transition-transform hover:scale-110"
                      >
                        {filled ? <IconStarFilled size={16} /> : <IconStar size={16} />}
                      </button>
                    )
                  })}
                </div>
              )}

              {canReject && (
                <button
                  type="button"
                  aria-pressed={Boolean(myState?.notInterested)}
                  onClick={() => onToggleNotInterested(!myState?.notInterested)}
                  className={cx(
                    "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                    myState?.notInterested
                      ? "border-neutral-800 bg-neutral-800 text-white"
                      : "border-border text-muted-foreground hover:bg-muted",
                  )}
                >
                  <IconX size={14} />
                  Not interested
                </button>
              )}

              {otherPeople.map(([person, state]) => (
                <span
                  key={person}
                  className="bg-muted text-muted-foreground rounded-full px-2.5 py-0.5 text-xs capitalize"
                >
                  {person}: {state.watched ? "watched" : "unwatched"}
                  {state.rating != null ? ` · ${state.rating}/5` : ""}
                </span>
              ))}
            </div>
          )}

          {/* Overview */}
          {item.overview && (
            <p className="text-muted-foreground max-w-prose text-sm">{item.overview}</p>
          )}

          {/* Anything else there is to know */}
          <a
            href={buildGoogleSearchUrl(item)}
            target="_blank"
            rel="noreferrer"
            className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 self-start py-1 text-sm font-medium transition-colors"
          >
            <IconBrandGoogle size={16} />
            Search Google
          </a>
        </div>

        {/* Trailer */}
        {item.trailerKey && (
          <div className="aspect-video w-full self-start overflow-hidden rounded-lg xl:w-auto xl:flex-1">
            <iframe
              title="Trailer"
              src={`https://www.youtube.com/embed/${item.trailerKey}`}
              className="h-full w-full"
              allowFullScreen
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            />
          </div>
        )}
      </div>

      {/* Cast */}
      {details && details.cast.length > 0 && (
        <div className="mt-8">
          <CastList cast={details.cast} />
        </div>
      )}
    </div>
  )
}

/** Format a length in minutes, such as "2h 19m". */
function formatRuntime(
  /** The length in minutes. */
  minutes: number,
) {
  const hours = Math.floor(minutes / 60)
  return [hours && `${hours}h`, minutes % 60 && `${minutes % 60}m`].filter(Boolean).join(" ")
}

/** Props for the MediaDetail component. */
type Props = {
  /** The media item to display in detail. */
  item: MediaItem
  /** The item's genres. Left out while they aren't known. */
  genres?: Genre[]
  /** Every service that streams the item. Left out while it isn't known. */
  services?: StreamingService[]
  /** The item's length, who made it, and who's in it. Left out while they aren't known. */
  details?: TitleDetails
  /** Whether this item is already on the user's watchlist. Controls action button text. */
  isOnWatchlist?: boolean
  /** Normalized key of the current person (e.g. "herb", "lynne"). */
  currentPersonKey?: string
  /** Per-person watched and rating map for this title. */
  byPerson?: Record<string, PersonWatchState>
  /** Callback when the current person toggles watched state. */
  onToggleWatched?: (watched: boolean) => void
  /** Callback when the current person sets or clears their 1-5 rating. */
  onRate?: (rating: number | undefined) => void
  /** Callback when the current person rejects the title or changes their mind. Button is hidden when not provided. */
  onToggleNotInterested?: (notInterested: boolean) => void
  /** Callback when the action button is clicked. Button is hidden when not provided. */
  onAction?: (item: MediaItem) => void
  /** Callback when the back button is clicked. Button is hidden when not provided. */
  onClose?: () => void
}
