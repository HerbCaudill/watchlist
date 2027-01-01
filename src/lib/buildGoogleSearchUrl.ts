import type { MediaItem } from "@/types"

/** Build the URL of a Google search for a title. The year and kind tell it apart from namesakes. */
export function buildGoogleSearchUrl(
  /** The title to search for. */
  {
    title,
    year,
    mediaType,
  }: Pick<MediaItem, "title" | "year" | "mediaType">,
): string {
  const query = [title, year, mediaType === "movie" ? "movie" : "TV show"].filter(Boolean).join(" ")
  return `https://www.google.com/search?${new URLSearchParams({ q: query })}`
}
