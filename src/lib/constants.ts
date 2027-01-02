import type { MediaType } from "@/types"

/** The color around the content, for browsers and installed apps to match. Keep in step with `--shell` in index.css. */
export const SHELL_COLORS: Record<MediaType, string> = {
  movie: "#660000",
  tv: "#002b66",
}

/** The current version of cached enriched media items. */
export const MEDIA_ITEM_CACHE_VERSION = 3

/** The enriched media item TTL in milliseconds. MDBList allows a week at most. */
export const MEDIA_ITEM_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1_000

/** The current version of cached Discover result lists. */
export const DISCOVER_LIST_CACHE_VERSION = 6

/** The Discover list TTL in milliseconds. */
export const DISCOVER_LIST_CACHE_TTL_MS = 24 * 60 * 60 * 1_000

/** The country to look up streaming services in. */
export const STREAMING_COUNTRY = "ES"

/** The streaming services we subscribe to, by TMDB provider ID. Amazon's add-on channels have their own IDs and cost extra. */
export const MY_STREAMING_SERVICES = [
  { id: 8, name: "Netflix" },
  { id: 119, name: "Prime Video" },
  { id: 1899, name: "HBO Max" },
  { id: 337, name: "Disney+" },
  { id: 350, name: "Apple TV+" },
]

/** The current version of cached title info. */
export const TITLE_INFO_CACHE_VERSION = 1

/** The title info TTL in milliseconds. Titles come and go from streaming services, so it's short. */
export const TITLE_INFO_CACHE_TTL_MS = 24 * 60 * 60 * 1_000

/** The current version of cached title details. */
export const TITLE_DETAILS_CACHE_VERSION = 1

/** The title details TTL in milliseconds. A show can start a new season, so it isn't long. */
export const TITLE_DETAILS_CACHE_TTL_MS = 24 * 60 * 60 * 1_000

/** The current version of cached season ratings. */
export const SEASON_RATINGS_CACHE_VERSION = 1

/** The season ratings TTL in milliseconds. Each season costs an OMDB request, so it's long. */
export const SEASON_RATINGS_CACHE_TTL_MS = 30 * 24 * 60 * 60 * 1_000
