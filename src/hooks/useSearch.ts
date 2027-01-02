import { useCallback, useState } from "react"
import type { MediaItem } from "@/types"
import { searchTmdb } from "@/lib/searchTmdb"
import { enrichMediaItems } from "@/lib/enrichMediaItems"

/**
 * Hook for searching movies and TV shows via TMDB, with ratings looked up in the background.
 * Searches both movies and TV shows in parallel, returning separate result lists.
 * Results appear immediately (unenriched), then update once their ratings arrive.
 */
export function useSearch() {
  const [query, setQuery] = useState("")
  const [movieResults, setMovieResults] = useState<MediaItem[]>([])
  const [tvResults, setTvResults] = useState<MediaItem[]>([])
  const [isLoading, setIsLoading] = useState(false)

  /** Trigger a search for both movies and TV shows, enriching results in the background. */
  const search = useCallback(async () => {
    if (!query.trim()) return

    setIsLoading(true)

    const [movies, tvShows] = await Promise.all([
      searchTmdb(query, "movie"),
      searchTmdb(query, "tv"),
    ])

    setMovieResults(movies)
    setTvResults(tvShows)

    const found = [...movies, ...tvShows]
    if (found.length > 0) {
      const enriched = new Map((await enrichMediaItems(found)).map(item => [item.id, item]))
      /** Swap in the enriched results, unless another search has replaced them. */
      const update = (/** The results shown now. */ results: MediaItem[]) =>
        results.map(item => enriched.get(item.id) ?? item)
      setMovieResults(update)
      setTvResults(update)
    }

    setIsLoading(false)
  }, [query])

  /** Clear all search results. */
  const clear = useCallback(() => {
    setMovieResults([])
    setTvResults([])
    setIsLoading(false)
  }, [])

  return { query, setQuery, search, movieResults, tvResults, isLoading, clear }
}
