import { useEffect, useState } from "react"
import { useLocation, useNavigate, useParams } from "react-router"
import { useOutletContext } from "react-router"
import { MediaDetail } from "@/components/MediaDetail"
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
  const [isLoading, setIsLoading] = useState(!stateItem)
  const { info } = useTitleInfo(item ? [item] : [])
  const details = useTitleDetails({ mediaType, tmdbId })

  /** Load item data from TMDB if not provided via router state (e.g. direct URL access). */
  useEffect(() => {
    if (stateItem) {
      setItem(stateItem)
      setIsLoading(false)
      return
    }

    let cancelled = false

    async function load() {
      setIsLoading(true)
      const fetched = await fetchTmdbDetails(tmdbId, mediaType)
      if (cancelled || !fetched) {
        if (!cancelled) setIsLoading(false)
        return
      }
      setItem(fetched)

      /** Enrich with OMDB ratings and trailer in the background. */
      try {
        const enriched = await enrichMediaItem(fetched)
        if (!cancelled) {
          setItem(enriched)
        }
      } catch {
        // Keep the fetched TMDB item if enrichment fails.
      } finally {
        if (!cancelled) {
          setIsLoading(false)
        }
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [tmdbId, mediaType, stateItem])

  /** Toggle the item on/off the watchlist. */
  const handleToggleWatchlist = (item: MediaItem) => {
    if (watchlist.isOnWatchlist(item)) void watchlist.remove(item)
    else void watchlist.add(item)
  }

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

  if (isLoading || !item) {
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
      isOnWatchlist={watchlist.isOnWatchlist(item)}
      currentPersonKey={watchlist.currentPersonKey}
      byPerson={watchlist.getItem(item)?.byPerson}
      onToggleWatched={watched => void watchlist.setWatched(item, watched)}
      onRate={rating => void watchlist.setRating(item, rating)}
      onToggleNotInterested={notInterested => void watchlist.setNotInterested(item, notInterested)}
      onAction={handleToggleWatchlist}
      onClose={handleClose}
    />
  )
}
