import { Schema } from "effect"

/** A person's name and photo, as TMDB gives them for everyone in a cast. */
const personFields = {
  id: Schema.Finite,
  name: Schema.String,
  profile_path: Schema.NullOr(Schema.String),
}

/** Schema for the parts of a TMDB movie response, with its credits, that only the detail page shows. */
export const TmdbMovieDetailsResult = Schema.Struct({
  /** Length in minutes, or 0 if TMDB doesn't know it. */
  runtime: Schema.NullOr(Schema.Finite),

  credits: Schema.Struct({
    /** Everyone in the cast, in billing order. */
    cast: Schema.Array(Schema.Struct({ ...personFields, character: Schema.String })),
    crew: Schema.Array(Schema.Struct({ name: Schema.String, job: Schema.String })),
  }),
})

/** Schema for the parts of a TMDB show response, with its credits, that only the detail page shows. */
export const TmdbTvDetailsResult = Schema.Struct({
  created_by: Schema.Array(Schema.Struct({ name: Schema.String })),

  /** Every season, including announced ones. Season 0 is the specials. */
  seasons: Schema.Array(
    Schema.Struct({ season_number: Schema.Finite, air_date: Schema.NullOr(Schema.String) }),
  ),

  /** Credits for the whole run. A show's plain `credits` only cover its latest season. */
  aggregate_credits: Schema.Struct({
    /** Everyone in the cast, starting with whoever is in the most episodes. */
    cast: Schema.Array(
      Schema.Struct({
        ...personFields,
        roles: Schema.Array(Schema.Struct({ character: Schema.String })),
      }),
    ),
  }),
})
