import type { PersonWatchState } from "@/schema/WatchlistItem"

/** The kind of media: a movie or a TV show. */
export type MediaType = "movie" | "tv"

/** The active tab in the app. */
export type Tab = "discover" | "watchlist"

/** Aggregated ratings from multiple review sources. */
export interface Ratings {
  rottenTomatoes?: { critics: number; audience?: number }
  metacritic?: number
  imdb?: { score: number; votes: number }
}

/** A movie or TV show with metadata, poster, and ratings. */
export interface MediaItem {
  /** Unique identifier for this item (e.g. "movie-123"). */
  id: string
  /** The Movie Database ID. */
  tmdbId: number
  /** Display title. */
  title: string
  /** Release year. */
  year?: number
  /** URL to the poster image. */
  posterUrl?: string
  /** Whether this is a movie or TV show. */
  mediaType: MediaType
  /** Plot summary or description. */
  overview?: string
  /** Ratings from various sources. */
  ratings: Ratings
  /** Weighted average of available scores on a 0-100 scale, or null if no scores are available. */
  normalizedScore?: number | null
  /** YouTube video key for the trailer, if available. */
  trailerKey?: string | null
  /** Per-person watched and rejected state when synced in the family watchlist. */
  byPerson?: Record<string, PersonWatchState>
}

/** A subscription service that streams a title. */
export interface StreamingService {
  /** TMDB's ID for the service. */
  id: number
  /** Display name. */
  name: string
  /** URL of the service's logo. */
  logoUrl: string
}

/** A genre, as TMDB defines them. Movies and TV shows have different ones. */
export interface Genre {
  /** TMDB's ID for the genre. */
  id: number
  /** Display name. */
  name: string
}

/** What a title can be filtered and sorted by, besides its score. */
export interface TitleInfo {
  /** The title's genres. */
  genres: Genre[]
  /** How popular it is on TMDB at the moment. */
  popularity: number
  /** When it came out, or started, in YYYY-MM-DD format. */
  releaseDate?: string
  /** Every subscription service that streams it in our country. */
  services: StreamingService[]
}

/** What it takes to identify a title on TMDB. */
export type TitleRef = Pick<MediaItem, "mediaType" | "tmdbId">

/** Someone in a title's cast. */
export interface CastMember {
  /** TMDB's ID for the person. */
  id: number
  /** The actor's name. */
  name: string
  /** Who they play. */
  character?: string
  /** URL of a photo of them. */
  photoUrl?: string
}

/** What only the detail page shows about a title. */
export interface TitleDetails {
  /** A movie's length in minutes. */
  runtime?: number
  /** How many seasons of a show have started. */
  seasons?: number
  /** Names of a movie's directors or a show's creators. */
  makers: string[]
  /** The main cast, most important first. */
  cast: CastMember[]
}

/** How one season of a show is rated. */
export interface SeasonRating {
  /** The season's number. */
  season: number
  /** The average IMDb score of its episodes, out of 10. */
  score: number
}

/** Each title's info, by media item ID. Titles not looked up yet are missing. */
export type InfoByTitle = ReadonlyMap<string, TitleInfo>

/** An order to sort titles in. `added` is the order they were added to the watchlist, latest first. */
export type SortOrder = "added" | "score" | "popular" | "newest" | "title"

/** How a list of titles is filtered and sorted. */
export interface TitleFilters {
  /** IDs of the genres to leave out. A title is hidden if it has any of them. */
  hiddenGenres: number[]
  /** IDs of the streaming services to show. A title needs only one of them. Empty for everything. */
  services: number[]
  /** The order to show titles in. */
  sort: SortOrder
}
