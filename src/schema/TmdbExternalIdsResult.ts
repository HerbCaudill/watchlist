import { Schema } from "effect"

/** Schema for a TMDB external IDs response. */
export const TmdbExternalIdsResult = Schema.Struct({
  imdb_id: Schema.optional(Schema.NullOr(Schema.String)),
})
