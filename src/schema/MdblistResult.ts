import { Schema } from "effect"

/** Schema for the parts of an MDBList batch response that we use. Titles it doesn't know are missing. */
export const MdblistResult = Schema.Array(
  Schema.Struct({
    ids: Schema.Struct({ tmdb: Schema.NullOr(Schema.Finite) }),

    /** The title's rating from each source, on the source's own scale. Empty values are null. */
    ratings: Schema.Array(
      Schema.Struct({
        /** The source, such as "tomatoes", "metacritic", or "imdb". */
        source: Schema.String,
        value: Schema.NullOr(Schema.Finite),
        votes: Schema.NullOr(Schema.Finite),
      }),
    ),
  }),
)
