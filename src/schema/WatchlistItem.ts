import { Schema } from "effect"

/** One person's watched and rejected state for a watchlist item. */
export const PersonWatchState = Schema.Struct({
  /** Whether this person has watched the title. */
  watched: Schema.Boolean.pipe(
    Schema.annotate({ description: "Whether this person has watched the title" }),
  ),

  /** ISO 8601 timestamp when this person marked the title watched. */
  watchedAt: Schema.optionalKey(
    Schema.String.pipe(
      Schema.annotate({ description: "ISO 8601 timestamp when this person watched the title" }),
    ),
  ),

  /** No longer used. Saved fields can't be removed, and a device on an older version may still write it. */
  rating: Schema.optionalKey(
    Schema.Finite.pipe(
      Schema.annotate({ description: "No longer used: personal rating on a 1-5 scale" }),
    ),
  ),

  /** Whether this person has rejected the title, so that it isn't suggested to them. */
  notInterested: Schema.optionalKey(
    Schema.Boolean.pipe(
      Schema.annotate({
        description: "Whether this person has rejected the title, so that it isn't suggested",
      }),
    ),
  ),
}).pipe(Schema.annotate({ title: "PersonWatchState", description: "Per-person watch status" }))

export type PersonWatchState = typeof PersonWatchState.Type

/**
 * Effect Schema for a family watchlist item stored in `@herbcaudill/hsync`.
 * Exported to JSON Schema in the hsync Registry so agents can query and update it.
 */
export const WatchlistItem = Schema.Struct({
  /** The Movie Database numeric ID. */
  tmdbId: Schema.Finite.pipe(Schema.annotate({ description: "The Movie Database (TMDB) ID" })),

  /** Display title. */
  title: Schema.String.pipe(Schema.annotate({ description: "Display title of the movie or show" })),

  /** Release or first-air year. */
  year: Schema.optionalKey(
    Schema.Finite.pipe(Schema.annotate({ description: "Release or first-air year" })),
  ),

  /** URL to the poster image. */
  posterUrl: Schema.optionalKey(
    Schema.String.pipe(Schema.annotate({ description: "Full URL to the poster image" })),
  ),

  /** Whether this is a movie or TV show. */
  mediaType: Schema.Literals(["movie", "tv"]).pipe(
    Schema.annotate({ description: "Media type: movie or tv" }),
  ),

  /** Plot summary or description. */
  overview: Schema.optionalKey(
    Schema.String.pipe(Schema.annotate({ description: "Plot summary or description" })),
  ),

  /** Weighted average of critic and audience scores on a 0-100 scale, or null if unavailable. */
  normalizedScore: Schema.optionalKey(
    Schema.NullOr(Schema.Finite).pipe(
      Schema.annotate({
        description: "Weighted average score on a 0-100 scale, or null if unavailable",
      }),
    ),
  ),

  /** ISO 8601 timestamp indicating when the item was added to the watchlist, or first saved if it never was. */
  addedAt: Schema.String.pipe(
    Schema.annotate({
      description:
        "ISO 8601 timestamp when added to the watchlist, or first saved if it was never on it",
    }),
  ),

  /** False for a title kept only because someone has watched or rejected it. */
  onWatchlist: Schema.optionalKey(
    Schema.Boolean.pipe(
      Schema.annotate({
        description:
          "False for a title that isn't on the watchlist and is kept only because someone has watched or rejected it. If missing, the title is on the watchlist.",
      }),
    ),
  ),

  /** Per-person watched and rejected state keyed by normalized person name or personal group ID. */
  byPerson: Schema.optionalKey(
    Schema.Record(Schema.String, PersonWatchState).pipe(
      Schema.annotate({
        description: "Per-person watched and rejected state keyed by person (e.g. herb, lynne)",
      }),
    ),
  ),
}).pipe(
  Schema.annotate({
    title: "WatchlistItem",
    description:
      "A movie or TV show that is on the shared family watchlist, or that someone has watched or rejected",
  }),
)

export type WatchlistItem = typeof WatchlistItem.Type

/** Build a stable collection record ID for a watchlist item. */
export function watchlistRecordId(
  /** Media type ("movie" or "tv"). */
  mediaType: "movie" | "tv",
  /** TMDB numeric ID. */
  tmdbId: number,
): string {
  return `${mediaType}-${tmdbId}`
}
