import type { MediaType } from "@/types"

/** Build a TMDB URL for a media item's IDs on other sites. */
export function buildTmdbExternalIdsUrl(
  /** The TMDB media ID. */
  tmdbId: number,
  /** Whether the item is a movie or TV show. */
  mediaType: MediaType,
  /** The TMDB API key. */
  apiKey: string,
): string {
  return `https://api.themoviedb.org/3/${mediaType}/${tmdbId}/external_ids?api_key=${encodeURIComponent(apiKey)}`
}
