import { describe, expect, it } from "vitest"
import { filterTitles } from "@/lib/filterTitles"
import { hboFixture, movieFixture, movistarFixture, netflixFixture } from "@/lib/fixtures"
import type { MediaItem, TitleFilters, TitleInfo } from "@/types"

const comedy = { id: 35, name: "Comedy" }
const drama = { id: 18, name: "Drama" }

const info = new Map<string, TitleInfo>([
  [
    "apple",
    { genres: [comedy], popularity: 1, releaseDate: "2026-03-01", services: [netflixFixture] },
  ],
  [
    "Cherry",
    { genres: [drama], popularity: 3, releaseDate: "2026-09-01", services: [movistarFixture] },
  ],
  ["Banana", { genres: [drama, comedy], popularity: 2, services: [hboFixture, movistarFixture] }],
])
const items = [title("Banana", 70), title("apple", 90), title("Unknown", null), title("Cherry", 80)]

describe("filterTitles", () => {
  it("keeps everything in the order it was added", () => {
    expect(titles({})).toEqual(["Banana", "apple", "Unknown", "Cherry"])
  })

  it("leaves out every title that has a hidden genre, whatever its other genres", () => {
    expect(titles({ hiddenGenres: [drama.id] })).toEqual(["apple"])
    expect(titles({ hiddenGenres: [comedy.id] })).toEqual(["Cherry"])
    expect(titles({ hiddenGenres: [drama.id, comedy.id] })).toEqual([])
  })

  it("filters by service, matching any of those chosen", () => {
    expect(titles({ services: [netflixFixture.id] })).toEqual(["apple"])
    expect(titles({ services: [netflixFixture.id, hboFixture.id] })).toEqual(["Banana", "apple"])
  })

  it("combines filters", () => {
    expect(
      titles({ hiddenGenres: [drama.id], services: [netflixFixture.id, hboFixture.id] }),
    ).toEqual(["apple"])
  })

  it("sorts by score, popularity, release date, or title, with unknowns last", () => {
    expect(titles({ sort: "score" })).toEqual(["apple", "Cherry", "Banana", "Unknown"])
    expect(titles({ sort: "popular" })).toEqual(["Cherry", "Banana", "apple", "Unknown"])
    expect(titles({ sort: "newest" })).toEqual(["Cherry", "apple", "Banana", "Unknown"])
    expect(titles({ sort: "title" })).toEqual(["apple", "Banana", "Cherry", "Unknown"])
  })
})

/** Get the titles left, in order, with these filters. */
function titles(
  /** Filters that differ from showing everything as it was added. */
  filters: Partial<TitleFilters>,
) {
  const all: TitleFilters = { hiddenGenres: [], services: [], sort: "added", ...filters }
  return filterTitles(items, all, info).map(item => item.title)
}

/** Make a movie. */
function title(
  /** Its name, also used as its ID. */
  name: string,
  /** Its score. */
  normalizedScore: number | null,
): MediaItem {
  return { ...movieFixture, id: name, title: name, normalizedScore }
}
