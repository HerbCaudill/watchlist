/** Build the OMDB lookup URL for an IMDb ID. */
export function buildOmdbUrl(
  /** The IMDb ID, such as `tt0137523`. */
  imdbId: string,
  /** The OMDB API key. */
  apiKey: string,
): string {
  return `https://www.omdbapi.com/?${new URLSearchParams({ apikey: apiKey, i: imdbId })}`
}
