import { useEffect, useState } from "react"
import { useLocation, useNavigate, useParams } from "react-router"
import { useOutletContext } from "react-router"
import { MediaDetail } from "@/components/MediaDetail"
import { useSeasonRatings } from "@/hooks/useSeasonRatings"
import { useTitleDetails } from "@/hooks/useTitleDetails"
import { useTitleInfo } from "@/hooks/useTitleInfo"
import { enrichMediaItem } from "@/lib/enrichMediaItem"
import { fetchTmdbDetails } from "@/lib/fetchTmdbDetails"
import type { MediaItem, MediaType } from "@/types"
import type { LayoutContext } from "@/routes/Layout"

/** Route component for the detail view. Shows full details for a movie or TV show. */
export function DetailPage() {
  const { mediaType: mediaTypeParam, tmdbId: tmdbIdParam } = useParams<{
    mediaType: string
    tmdbId: string
  }>()
  const location = useLocation()
  const navigate = useNavigate()
  const { watchlist } = useOutletContext<LayoutContext>()

  const mediaType: MediaType = mediaTypeParam === "tv" ? "tv" : "movie"
  const tmdbId = Number(tmdbIdParam)

  /** The item passed via router state (from search/watchlist navigation). */
  const stateItem = (location.state as { item?: MediaItem } | null)?.item ?? null

  const [item, setItem] = useState<MediaItem | null>(stateItem)
  const { info } = useTitleInfo(item ? [item] : [])
  const details = useTitleDetails({ mediaType, tmdbId })
  const seasonRatings = useSeasonRatings({ mediaType, tmdbId }, details?.seasons)

  /** Load the title if it didn't come via router state, then look up its individual scores and trailer. */
  useEffect(() => {
    let cancelled = false
    setItem(stateItem)

    async function load() {
      const loaded = stateItem ?? (await fetchTmdbDetails(tmdbId, mediaType))
      if (cancelled || !loaded) return
      setItem(loaded)

      try {
        // The watchlist only keeps a title's average, so even a title we were given may lack these.
        const { ratings, normalizedScore, trailerKey } = await enrichMediaItem(loaded)
        if (cancelled) return
        setItem({
          ...loaded,
          ratings,
          normalizedScore: normalizedScore ?? loaded.normalizedScore,
          trailerKey,
        })
      } catch {
        // Keep what we have if the lookup fails.
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [tmdbId, mediaType, stateItem])

  /** Go back to the page this was opened from, or to the watchlist if it was opened directly. */
  const handleClose = () => {
    // React Router gives the first page of a visit the key "default".
    if (location.key !== "default") {
      navigate(-1)
      return
    }
    const urlMediaType = mediaType === "movie" ? "movies" : "tv"
    navigate(`/${urlMediaType}/watchlist`, { replace: true })
  }

  // Deciding what to do with a title closes the page. Undoing that leaves it open, to decide again.

  /** Toggle the item on/off the watchlist. */
  const handleToggleWatchlist = (item: MediaItem) => {
    if (watchlist.isOnWatchlist(item)) {
      void watchlist.remove(item)
    } else {
      void watchlist.add(item)
      handleClose()
    }
  }

  /** Set whether the current person has watched the item. */
  const handleToggleWatched = (item: MediaItem, watched: boolean) => {
    void watchlist.setWatched(item, watched)
    if (watched) handleClose()
  }

  /** Set whether the current person has rejected the item. */
  const handleToggleNotInterested = (item: MediaItem, notInterested: boolean) => {
    void watchlist.setNotInterested(item, notInterested)
    if (notInterested) handleClose()
  }

  if (!item) {
    return (
      <div className="text-muted-foreground flex items-center justify-center py-16">Loading...</div>
    )
  }

  return (
    <MediaDetail
      item={item}
      genres={info.get(item.id)?.genres}
      services={info.get(item.id)?.services}
      details={details}
      seasonRatings={seasonRatings}
      isOnWatchlist={watchlist.isOnWatchlist(item)}
      currentPersonKey={watchlist.currentPersonKey}
      byPerson={watchlist.getItem(item)?.byPerson}
      canSave={watchlist.canSave}
      onToggleWatched={watched => handleToggleWatched(item, watched)}
      onToggleNotInterested={notInterested => handleToggleNotInterested(item, notInterested)}
      onAction={handleToggleWatchlist}
      onClose={handleClose}
    />
  )
}
