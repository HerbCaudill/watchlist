import { Schema } from "effect"

/** Schema for the parts of an OMDB season response that we use. */
export const OmdbSeasonResult = Schema.Struct({
  /** The season's episodes. Missing if OMDB doesn't know the season. */
  Episodes: Schema.optional(
    Schema.Array(
      Schema.Struct({
        /** The episode's IMDb score, such as "8.8", or "N/A" if it doesn't have one. */
        imdbRating: Schema.optional(Schema.String),
      }),
    ),
  ),
})
