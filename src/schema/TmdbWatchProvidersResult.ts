import { Schema } from "effect"

/** Schema for one service that carries a title. */
const TmdbWatchProvider = Schema.Struct({
  provider_id: Schema.Finite,
  provider_name: Schema.String,
  logo_path: Schema.String,
})

/** Schema for a TMDB watch providers response, by country code. `flatrate` means included in a subscription. */
export const TmdbWatchProvidersResult = Schema.Struct({
  results: Schema.Record(
    Schema.String,
    Schema.Struct({ flatrate: Schema.optional(Schema.Array(TmdbWatchProvider)) }),
  ),
})
