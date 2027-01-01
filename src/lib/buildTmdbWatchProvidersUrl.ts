import type { MediaType } from "@/types"

/** Build a TMDB URL for the services that carry a media item. */
export function buildTmdbWatchProvidersUrl(
  /** The TMDB media ID. */
  tmdbId: number,
  /** Whether the item is a movie or TV show. */
  mediaType: MediaType,
  /** The TMDB API key. */
  apiKey: string,
): string {
  return `https://api.themoviedb.org/3/${mediaType}/${tmdbId}/watch/providers?api_key=${encodeURIComponent(apiKey)}`
}
