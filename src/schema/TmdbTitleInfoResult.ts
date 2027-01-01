import { Schema } from "effect"

/** Schema for one service that carries a title. */
const TmdbWatchProvider = Schema.Struct({
  provider_id: Schema.Finite,
  provider_name: Schema.String,
  logo_path: Schema.String,
})

/** Schema for the parts of a TMDB detail response that titles are filtered and sorted by. */
export const TmdbTitleInfoResult = Schema.Struct({
  genres: Schema.Array(Schema.Struct({ id: Schema.Finite, name: Schema.String })),
  popularity: Schema.Finite,

  /** When a movie came out. */
  release_date: Schema.optional(Schema.NullOr(Schema.String)),

  /** When a TV show started. */
  first_air_date: Schema.optional(Schema.NullOr(Schema.String)),

  /** Services by country code. `flatrate` means included in a subscription. */
  "watch/providers": Schema.Struct({
    results: Schema.Record(
      Schema.String,
      Schema.Struct({ flatrate: Schema.optional(Schema.Array(TmdbWatchProvider)) }),
    ),
  }),
})
