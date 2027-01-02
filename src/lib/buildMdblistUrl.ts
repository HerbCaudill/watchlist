import type { MediaType } from "@/types"

/** Build the MDBList URL for looking up a batch of titles by TMDB ID. */
export function buildMdblistUrl(
  /** Whether the titles are movies or TV shows. */
  mediaType: MediaType,
  /** The MDBList API key. */
  apiKey: string,
): string {
  const type = mediaType === "tv" ? "show" : "movie"
  return `${BASE_URL}/tmdb/${type}?${new URLSearchParams({ apikey: apiKey })}`
}

// MDBList turns down the preflight request that browsers send before a batch request to another
// site, so the app's own server passes them on. The `watchlist` command isn't in a browser.
const BASE_URL = import.meta.env.SSR ? "https://api.mdblist.com" : "/api/mdblist"
