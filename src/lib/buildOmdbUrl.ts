/** Build the OMDB lookup URL for an IMDb ID, or for one season of the show that has it. */
export function buildOmdbUrl(
  /** The IMDb ID, such as `tt0137523`. */
  imdbId: string,
  /** The OMDB API key. */
  apiKey: string,
  /** The season to look up, for its episodes. */
  season?: number,
): string {
  const params = new URLSearchParams({ apikey: apiKey, i: imdbId })
  if (season !== undefined) params.set("Season", String(season))
  return `https://www.omdbapi.com/?${params}`
}
