import { test, expect, type Page } from "@playwright/test"

/**
 * Mock TMDB search response for movies. Returns two fake movie results so we can
 * verify that the search results grid renders correctly.
 */
const mockTmdbMovieSearchResponse = {
  page: 1,
  results: [
    {
      id: 550,
      title: "Fight Club",
      release_date: "1999-10-15",
      poster_path: "/pB8BM7pdSp6B6Ih7QI4S2t0POoT.jpg",
      overview:
        "An insomniac office worker and a devil-may-care soap maker form an underground fight club.",
      vote_average: 8.4,
    },
    {
      id: 551,
      title: "The Matrix",
      release_date: "1999-03-31",
      poster_path: "/f89U3ADr1oiB1s9GkdPOEpXUk5H.jpg",
      overview: "A computer programmer discovers a mysterious world.",
      vote_average: 8.7,
    },
  ],
  total_pages: 1,
  total_results: 2,
}

/**
 * Mock TMDB search response for TV shows.
 */
const mockTmdbTvSearchResponse = {
  page: 1,
  results: [
    {
      id: 1399,
      name: "Breaking Bad",
      first_air_date: "2008-01-20",
      poster_path: "/ggFHVNu6YYI5L9pCfOacjizRGt.jpg",
      overview:
        "A chemistry teacher diagnosed with terminal lung cancer teams up with a former student.",
      vote_average: 8.9,
    },
  ],
  total_pages: 1,
  total_results: 1,
}

/**
 * Mock TMDB movie discover response.
 */
const mockTmdbMovieDiscoverResponse = {
  page: 1,
  results: mockTmdbMovieSearchResponse.results,
  total_pages: 2,
  total_results: 2,
}

/**
 * Mock TMDB TV discover response.
 */
const mockTmdbTvDiscoverResponse = {
  page: 1,
  results: mockTmdbTvSearchResponse.results,
  total_pages: 1,
  total_results: 1,
}

/**
 * Mock OMDB response for enrichment.
 */
const mockOmdbResponse = {
  Response: "True",
  Title: "Fight Club",
  Year: "1999",
  Ratings: [
    { Source: "Internet Movie Database", Value: "8.8/10" },
    { Source: "Rotten Tomatoes", Value: "79%" },
    { Source: "Metacritic", Value: "66/100" },
  ],
  imdbRating: "8.8",
  imdbVotes: "2,000,000",
}

/**
 * Mock TMDB movie detail response for direct URL access.
 */
const mockTmdbMovieDetailResponse = {
  id: 550,
  title: "Fight Club",
  release_date: "1999-10-15",
  poster_path: "/pB8BM7pdSp6B6Ih7QI4S2t0POoT.jpg",
  overview:
    "An insomniac office worker and a devil-may-care soap maker form an underground fight club.",
}

/**
 * Mock TMDB videos/trailer response.
 */
const mockTmdbTrailerResponse = {
  id: 550,
  results: [
    {
      key: "SUXWAEX2jlg",
      site: "YouTube",
      type: "Trailer",
      official: true,
    },
  ],
}

/**
 * What TMDB adds to a detail response for filtering and sorting.
 */
const mockTitleInfo = {
  genres: [{ id: 18, name: "Drama" }],
  popularity: 10,
  "watch/providers": {
    results: {
      ES: {
        flatrate: [
          {
            provider_id: 8,
            provider_name: "Netflix",
            logo_path: "/gkBLKY6aHLKHmlyUlZW21l6hW4X.png",
          },
        ],
      },
    },
  },
}

/**
 * Set up API route mocks on the page. Intercepts all external API calls
 * to TMDB and OMDB so that tests are deterministic and don't require API keys.
 */
async function mockApis(page: Page) {
  // Mock TMDB movie search
  await page.route("**/api.themoviedb.org/3/search/movie**", async route => {
    await route.fulfill({ json: mockTmdbMovieSearchResponse })
  })

  // Mock TMDB TV search
  await page.route("**/api.themoviedb.org/3/search/tv**", async route => {
    await route.fulfill({ json: mockTmdbTvSearchResponse })
  })

  // Mock TMDB movie discover
  await page.route("**/api.themoviedb.org/3/discover/movie**", async route => {
    const url = new URL(route.request().url())
    await route.fulfill({
      json:
        url.searchParams.get("page") === "1"
          ? mockTmdbMovieDiscoverResponse
          : { page: 2, results: [], total_pages: 2, total_results: 2 },
    })
  })

  // Mock TMDB TV discover
  await page.route("**/api.themoviedb.org/3/discover/tv**", async route => {
    await route.fulfill({ json: mockTmdbTvDiscoverResponse })
  })

  // Mock TMDB trailer/videos endpoint
  await page.route("**/api.themoviedb.org/3/**/videos**", async route => {
    await route.fulfill({ json: mockTmdbTrailerResponse })
  })

  // Mock TMDB movie detail endpoint.
  await page.route("**/api.themoviedb.org/3/movie/**", async route => {
    if (route.request().url().includes("/videos")) {
      await route.fulfill({ json: mockTmdbTrailerResponse })
      return
    }

    const isMatrix = route.request().url().includes("/movie/551?")
    await route.fulfill({
      json: {
        ...mockTmdbMovieDetailResponse,
        ...mockTitleInfo,
        ...(isMatrix && { genres: [{ id: 878, name: "Science Fiction" }] }),
      },
    })
  })

  // Mock TMDB external IDs endpoint. Registered last so it wins over the movie detail route.
  await page.route("**/api.themoviedb.org/3/**/external_ids**", async route => {
    await route.fulfill({ json: { id: 550, imdb_id: "tt0137523" } })
  })

  // Mock OMDB
  await page.route("**/www.omdbapi.com/**", async route => {
    await route.fulfill({ json: mockOmdbResponse })
  })
}

test.describe("initial state", () => {
  test("shows the Watchlist tab with empty watchlist message", async ({ page }) => {
    await page.goto("/")
    await expect(page.getByText("Your watchlist is empty")).toBeVisible({ timeout: 30000 })
  })

  test("shows the search bar with placeholder text", async ({ page }) => {
    await page.goto("/")
    await expect(page.getByPlaceholder("Search movies & TV shows...")).toBeVisible({
      timeout: 30000,
    })
  })

  test("shows Watchlist tab as active by default", async ({ page }) => {
    await page.goto("/")
    const watchlistTab = page.getByRole("tab", { name: "Watchlist" })
    await expect(watchlistTab).toBeVisible({ timeout: 30000 })
    await expect(watchlistTab).toHaveAttribute("aria-selected", "true")
  })

  test("shows Movies toggle as active by default", async ({ page }) => {
    await page.goto("/")
    const moviesButton = page.getByRole("button", { name: "Movies" })
    await expect(moviesButton).toBeVisible({ timeout: 30000 })
    await expect(moviesButton).toHaveAttribute("aria-pressed", "true")
  })
})

test.describe("tab switching", () => {
  test("switches to Discover tab and shows discovered movies", async ({ page }) => {
    await mockApis(page)
    await page.goto("/")
    await expect(page.getByText("Your watchlist is empty")).toBeVisible({ timeout: 30000 })

    await page.getByRole("tab", { name: "Discover" }).click()
    await expect(page.getByText("Fight Club")).toBeVisible()
    await expect(page.getByText("Your watchlist is empty")).not.toBeVisible()
  })

  test("switches back to Watchlist tab from Discover", async ({ page }) => {
    await mockApis(page)
    await page.goto("/")
    await expect(page.getByText("Your watchlist is empty")).toBeVisible({ timeout: 30000 })

    // Go to Discover
    await page.getByRole("tab", { name: "Discover" }).click()
    await expect(page.getByText("Fight Club")).toBeVisible()

    // Go back to Watchlist
    await page.getByRole("tab", { name: "Watchlist" }).click()
    await expect(page.getByText("Your watchlist is empty")).toBeVisible()
    await expect(page.getByText("Fight Club")).not.toBeVisible()
  })

  test("tab aria-selected updates correctly on switch", async ({ page }) => {
    await page.goto("/")
    const discoverTab = page.getByRole("tab", { name: "Discover" })
    const watchlistTab = page.getByRole("tab", { name: "Watchlist" })

    await expect(watchlistTab).toHaveAttribute("aria-selected", "true", { timeout: 30000 })
    await expect(discoverTab).toHaveAttribute("aria-selected", "false")

    await discoverTab.click()
    await expect(discoverTab).toHaveAttribute("aria-selected", "true")
    await expect(watchlistTab).toHaveAttribute("aria-selected", "false")
  })
})

test.describe("media toggle", () => {
  test("switches from Movies to TV shows", async ({ page }) => {
    await page.goto("/")
    const moviesButton = page.getByRole("button", { name: "Movies" })
    const tvButton = page.getByRole("button", { name: "TV" })

    await expect(moviesButton).toHaveAttribute("aria-pressed", "true", { timeout: 30000 })
    await expect(tvButton).toHaveAttribute("aria-pressed", "false")

    await tvButton.click()
    await expect(tvButton).toHaveAttribute("aria-pressed", "true")
    await expect(moviesButton).toHaveAttribute("aria-pressed", "false")
  })

  test("switches back from TV shows to Movies", async ({ page }) => {
    await page.goto("/")
    const moviesButton = page.getByRole("button", { name: "Movies" })
    const tvButton = page.getByRole("button", { name: "TV" })

    await expect(moviesButton).toHaveAttribute("aria-pressed", "true", { timeout: 30000 })

    await tvButton.click()
    await expect(tvButton).toHaveAttribute("aria-pressed", "true")

    await moviesButton.click()
    await expect(moviesButton).toHaveAttribute("aria-pressed", "true")
    await expect(tvButton).toHaveAttribute("aria-pressed", "false")
  })

  test("TV shows have their own background color", async ({ page }) => {
    const themeColor = page.locator("meta[name=theme-color]")
    const background = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor)

    await page.goto("/movies/watchlist")
    await expect(page.getByRole("button", { name: "Movies" })).toBeVisible()
    const movieBackground = await background()

    await page.getByRole("button", { name: "TV" }).click()
    await expect.poll(background).not.toBe(movieBackground)
    // The bar around an installed app has to match the page.
    await expect(themeColor).toHaveAttribute("content", toHex(await background()))

    await page.getByRole("button", { name: "Movies" }).click()
    await expect.poll(background).toBe(movieBackground)
    await expect(themeColor).toHaveAttribute("content", toHex(movieBackground))
  })

  test("media toggle preserves the active tab in the URL", async ({ page }) => {
    await page.goto("/")
    await expect(page).toHaveURL(/\/movies\/watchlist/, { timeout: 30000 })

    await page.getByRole("button", { name: "TV" }).click()
    await expect(page).toHaveURL(/\/tv\/watchlist/)

    await page.getByRole("button", { name: "Movies" }).click()
    await expect(page).toHaveURL(/\/movies\/watchlist/)
  })
})

test.describe("search flow", () => {
  test("searching for movies shows results", async ({ page }) => {
    await mockApis(page)
    await page.goto("/movies/discover")
    await expect(page.getByText("Fight Club")).toBeVisible({ timeout: 30000 })

    const searchInput = page.getByPlaceholder("Search movies & TV shows...")
    await searchInput.fill("Fight Club")
    await searchInput.press("Enter")

    // Should show movie results from our mock in the dropdown
    await expect(page.getByText("Fight Club")).toBeVisible()
    await expect(page.getByText("The Matrix")).toBeVisible()
  })

  test("searching for TV shows shows results", async ({ page }) => {
    await mockApis(page)
    await page.goto("/tv/discover")
    await expect(page.getByText("Breaking Bad")).toBeVisible({ timeout: 30000 })

    const searchInput = page.getByPlaceholder("Search movies & TV shows...")
    await searchInput.fill("Breaking Bad")

    await expect(page.getByText("Breaking Bad")).toBeVisible()
  })

  test("clearing the search returns to the discover grid", async ({ page }) => {
    await mockApis(page)
    await page.goto("/movies/discover")
    await expect(page.getByText("Fight Club")).toBeVisible({ timeout: 30000 })

    const searchInput = page.getByPlaceholder("Search movies & TV shows...")
    await searchInput.fill("Fight Club")
    await searchInput.press("Enter")

    await expect(page.getByText("Fight Club")).toBeVisible()

    // Click the clear button
    await page.getByLabel("Clear search").click()

    // Should return to the discover grid
    await expect(page.getByText("Fight Club")).toBeVisible()
  })

  test("empty search results show 'No results'", async ({ page }) => {
    // Mock TMDB to return no results
    const emptyResponse = { page: 1, results: [], total_pages: 0, total_results: 0 }
    await page.route("**/api.themoviedb.org/3/search/movie**", async route => {
      await route.fulfill({ json: emptyResponse })
    })
    await page.route("**/api.themoviedb.org/3/search/tv**", async route => {
      await route.fulfill({ json: emptyResponse })
    })
    await page.route("**/api.themoviedb.org/3/discover/movie**", async route => {
      await route.fulfill({ json: emptyResponse })
    })

    await page.goto("/movies/discover")
    await expect(page.getByText("No results", { exact: true })).toBeVisible({ timeout: 30000 })

    const searchInput = page.getByPlaceholder("Search movies & TV shows...")
    await searchInput.fill("xyznonexistent")
    await searchInput.press("Enter")

    await expect(page.getByText("No results", { exact: true })).toBeVisible()
  })
})

test.describe("rejecting titles", () => {
  test("keeps a rejected title off Discover until it's wanted again", async ({ page }) => {
    await mockApis(page)
    await page.goto("/movies/discover")
    const fightClub = page.getByRole("article").filter({ hasText: "Fight Club" })
    const matrix = page.getByRole("article").filter({ hasText: "The Matrix" })
    await expect(fightClub).toBeVisible({ timeout: 30000 })

    await fightClub.hover()
    await fightClub.getByRole("button", { name: "Not interested" }).click()
    await expect(page.getByRole("status")).toContainText("Won’t suggest Fight Club again")
    await expect(fightClub).not.toBeVisible()

    await page.reload()
    await expect(matrix).toBeVisible({ timeout: 30000 })
    await expect(fightClub).not.toBeVisible()

    await page.goto("/movies/550")
    const reject = page.getByRole("button", { name: "Not interested" })
    await expect(reject).toHaveAttribute("aria-pressed", "true", { timeout: 30000 })
    await reject.click()
    await expect(reject).toHaveAttribute("aria-pressed", "false")

    await page.goto("/movies/discover")
    await expect(fightClub).toBeVisible({ timeout: 30000 })
  })
})

test.describe("Discover filters", () => {
  test("filters by genre, and keeps the filter when coming back from a title", async ({ page }) => {
    await mockApis(page)
    await page.goto("/movies/discover")
    const fightClub = page.getByRole("article").filter({ hasText: "Fight Club" })
    const matrix = page.getByRole("article").filter({ hasText: "The Matrix" })
    await expect(fightClub).toBeVisible({ timeout: 30000 })

    await page.getByRole("button", { name: "Genre" }).click()
    await page.getByRole("checkbox", { name: "Drama" }).uncheck()
    await expect(fightClub).not.toBeVisible()
    await page.keyboard.press("Escape")

    await matrix.click()
    await page.getByLabel("Back").click()
    await expect(matrix).toBeVisible()
    await expect(fightClub).not.toBeVisible()
  })
})

test.describe("streaming services", () => {
  test("shows where a title is streaming on its card and its page", async ({ page }) => {
    await mockApis(page)
    await page.goto("/movies/discover")
    const fightClub = page.getByRole("article").filter({ hasText: "Fight Club" })
    await expect(fightClub.getByRole("img", { name: "Netflix" })).toBeVisible({ timeout: 30000 })

    await fightClub.click()
    await expect(page.getByText("Netflix")).toBeVisible()
  })
})

test.describe("routing", () => {
  test("clicking a Discover card opens the detail route", async ({ page }) => {
    await mockApis(page)
    await page.goto("/movies/discover")
    await expect(page.getByText("Fight Club")).toBeVisible({ timeout: 30000 })

    await page.getByRole("article").filter({ hasText: "Fight Club" }).click()

    await expect(page).toHaveURL(/\/movies\/550/)
    await expect(page.getByRole("heading", { name: "Fight Club" })).toBeVisible()
  })

  test("redirects / to /movies/watchlist", async ({ page }) => {
    await page.goto("/")
    await expect(page.getByText("Your watchlist is empty")).toBeVisible({ timeout: 30000 })
    await expect(page).toHaveURL(/\/movies\/watchlist/)
  })

  test("tab switching updates the URL", async ({ page }) => {
    await page.goto("/")
    await expect(page.getByText("Your watchlist is empty")).toBeVisible({ timeout: 30000 })

    await page.getByRole("tab", { name: "Discover" }).click()
    await expect(page).toHaveURL(/\/movies\/discover/)

    await page.getByRole("tab", { name: "Watchlist" }).click()
    await expect(page).toHaveURL(/\/movies\/watchlist/)
  })

  test("media toggle updates the URL", async ({ page }) => {
    await page.goto("/")
    await expect(page.getByText("Your watchlist is empty")).toBeVisible({ timeout: 30000 })

    await page.getByRole("button", { name: "TV" }).click()
    await expect(page).toHaveURL(/\/tv\/watchlist/)

    await page.getByRole("button", { name: "Movies" }).click()
    await expect(page).toHaveURL(/\/movies\/watchlist/)
  })

  test("direct URL access to /tv/watchlist works", async ({ page }) => {
    await page.goto("/tv/watchlist")
    await expect(page.getByText("Your watchlist is empty")).toBeVisible({ timeout: 30000 })

    const tvButton = page.getByRole("button", { name: "TV" })
    await expect(tvButton).toHaveAttribute("aria-pressed", "true")
  })

  test("back button navigates between routes", async ({ page }) => {
    await page.goto("/movies/watchlist")
    await expect(page.getByText("Your watchlist is empty")).toBeVisible({ timeout: 30000 })

    await mockApis(page)
    await page.getByRole("tab", { name: "Discover" }).click()
    await expect(page.getByText("Fight Club")).toBeVisible()

    await page.goBack()
    await expect(page.getByText("Your watchlist is empty")).toBeVisible()
    await expect(page).toHaveURL(/\/movies\/watchlist/)
  })
})

test.describe("detail view", () => {
  test("hides the tab bar when viewing a detail page", async ({ page }) => {
    await mockApis(page)
    await page.goto("/movies/550")
    await expect(page.getByRole("heading", { name: "Fight Club" })).toBeVisible({ timeout: 30000 })

    // Tab bar should not be visible on the detail page
    await expect(page.getByRole("tablist")).not.toBeVisible()
  })

  test("shows a back button instead of a close button on the detail page", async ({ page }) => {
    await mockApis(page)
    await page.goto("/movies/550")
    await expect(page.getByRole("heading", { name: "Fight Club" })).toBeVisible({ timeout: 30000 })

    // Should have a back button, not a close button
    await expect(page.getByLabel("Back")).toBeVisible()
  })

  test("back button navigates away from the detail page and restores tabs", async ({ page }) => {
    await mockApis(page)
    await page.goto("/movies/550")
    await expect(page.getByRole("heading", { name: "Fight Club" })).toBeVisible({ timeout: 30000 })

    // Click back
    await page.getByLabel("Back").click()

    // Tab bar should be visible again
    await expect(page.getByRole("tablist")).toBeVisible()
  })
})

test.describe("add to watchlist", () => {
  test("add a search result to the watchlist, then see it on the Watchlist tab", async ({
    page,
  }) => {
    await mockApis(page)
    await page.goto("/movies/discover")
    await expect(page.getByText("Fight Club")).toBeVisible({ timeout: 30000 })

    // Search for movies
    const searchInput = page.getByPlaceholder("Search movies & TV shows...")
    await searchInput.fill("Fight Club")

    // Wait for search results to appear in the dropdown, then click the first result
    const fightClubResult = page.locator("[cmdk-item]").filter({ hasText: "Fight Club" })
    await expect(fightClubResult).toBeVisible()
    await fightClubResult.click()

    // Should navigate to the detail page
    await expect(page.getByRole("heading", { name: "Fight Club" })).toBeVisible()

    // Tab bar should be hidden on the detail page
    await expect(page.getByRole("tablist")).not.toBeVisible()

    // Click "Add to watchlist" on the detail page
    await page.getByLabel("Add to watchlist").click()

    // Navigate back from the detail page, then switch to the Watchlist tab
    await page.getByLabel("Back").click()
    await page.getByRole("tab", { name: "Watchlist" }).click()
    await expect(page.getByText("Fight Club").first()).toBeVisible()
    await expect(page.getByText("Your watchlist is empty")).not.toBeVisible()
  })

  test("adding a Discover title to the watchlist moves it there", async ({ page }) => {
    await mockApis(page)
    await page.goto("/movies/discover")
    const fightClub = page.getByRole("article").filter({ hasText: "Fight Club" })
    await expect(fightClub).toBeVisible({ timeout: 30000 })

    await fightClub.hover()
    await fightClub.getByRole("button", { name: "Add to watchlist" }).click()
    await expect(fightClub).not.toBeVisible()

    await page.getByRole("tab", { name: "Watchlist" }).click()
    await expect(fightClub).toBeVisible()
  })

  test("marking a Discover title watched hides it for good, unless undone", async ({ page }) => {
    await mockApis(page)
    await page.goto("/movies/discover")
    const fightClub = page.getByRole("article").filter({ hasText: "Fight Club" })
    const matrix = page.getByRole("article").filter({ hasText: "The Matrix" })
    await expect(fightClub).toBeVisible({ timeout: 30000 })

    await fightClub.hover()
    await fightClub.getByRole("button", { name: "Mark watched" }).click()
    await expect(fightClub).not.toBeVisible()
    await expect(matrix).toBeVisible()

    await page.getByRole("button", { name: "Undo" }).click()
    await expect(fightClub).toBeVisible()

    await fightClub.hover()
    await fightClub.getByRole("button", { name: "Mark watched" }).click()
    await expect(fightClub).not.toBeVisible()

    await page.reload()
    await expect(matrix).toBeVisible({ timeout: 30000 })
    await expect(fightClub).not.toBeVisible()

    await page.getByRole("tab", { name: "Watchlist" }).click()
    await expect(page.getByText("Your watchlist is empty")).toBeVisible()
  })

  test("persists per-person watched state and rating across reload and creates a device link", async ({
    page,
  }) => {
    await mockApis(page)
    await page.goto("/movies/550")
    await expect(page.getByRole("heading", { name: "Fight Club" })).toBeVisible({ timeout: 30000 })

    // Add to watchlist, mark watched, and rate 5/5
    await page.getByLabel("Add to watchlist").click()
    const watchButton = page.getByRole("button", { name: "Mark watched" })
    await expect(watchButton).toBeVisible()
    await watchButton.click()
    await expect(page.getByRole("button", { name: "Watched" })).toHaveAttribute(
      "aria-pressed",
      "true",
    )
    await page.getByRole("button", { name: "Rate 5 out of 5" }).click()

    // Reload and verify IndexedDB persistence via hsync
    await page.reload()
    await expect(page.getByRole("heading", { name: "Fight Club" })).toBeVisible({ timeout: 30000 })
    await expect(page.getByRole("button", { name: "Watched" })).toHaveAttribute(
      "aria-pressed",
      "true",
    )

    // Open Sync & devices dialog and mint a one-time device link
    await page.getByLabel("Sync and devices").click()
    await page.getByRole("button", { name: "Create device link" }).click()
    await expect(page.getByRole("img", { name: /QR code/ })).toBeVisible()
    await expect(page.getByLabel("Invitation link")).toHaveValue(/#hsync=/)
  })
})

test.describe("scrolling on a phone", () => {
  test.use({ viewport: { width: 393, height: 659 } })

  test("keeps the header and tabs in place and returns to the same spot", async ({ page }) => {
    await mockApis(page)
    await mockDiscoverMovies(page, 30)
    await page.goto("/movies/discover")
    await expect(page.getByText("Movie 30", { exact: true })).toBeAttached({ timeout: 30000 })

    // Three to a row
    const [first, third, fourth] = await Promise.all(
      ["Movie 1", "Movie 3", "Movie 4"].map(title =>
        page
          .getByRole("article")
          .filter({ has: page.getByText(title, { exact: true }) })
          .boundingBox(),
      ),
    )
    expect(third!.y).toBe(first!.y)
    expect(fourth!.y).toBeGreaterThan(first!.y)

    const search = page.getByPlaceholder("Search movies & TV shows...")
    const tabs = page.getByRole("tablist")
    const before = [await search.boundingBox(), await tabs.boundingBox()]

    await page.getByText("Movie 1", { exact: true }).hover()
    await page.mouse.wheel(0, 1300)
    const last = page.getByText("Movie 22", { exact: true })
    await expect(last).toBeInViewport()
    await expect(page.getByText("Movie 1", { exact: true })).not.toBeInViewport()
    expect([await search.boundingBox(), await tabs.boundingBox()]).toEqual(before)

    // Opening an item starts at its top, and closing it returns to the same place in the list.
    const position = await last.boundingBox()
    await last.click()
    await page.getByLabel("Back").click()
    await expect(last).toBeInViewport()
    expect(await last.boundingBox()).toEqual(position)
  })
})

/** Convert a computed color such as "rgb(102, 0, 0)" to hex. */
function toHex(
  /** The color, as browsers report it. */
  rgb: string,
) {
  const channels = rgb.match(/\d+/g) ?? []
  return `#${channels.map(channel => Number(channel).toString(16).padStart(2, "0")).join("")}`
}

/** Fill Discover with numbered movies. Call this after `mockApis` so that it takes precedence. */
async function mockDiscoverMovies(
  /** The page to set up. */
  page: Page,
  /** How many movies. */
  count: number,
) {
  const results = Array.from({ length: count }, (_, i) => ({
    ...mockTmdbMovieSearchResponse.results[0],
    id: i + 1,
    title: `Movie ${i + 1}`,
  }))
  await page.route("**/api.themoviedb.org/3/discover/movie**", async route => {
    const isFirstPage = new URL(route.request().url()).searchParams.get("page") === "1"
    await route.fulfill({
      json: {
        page: isFirstPage ? 1 : 2,
        results: isFirstPage ? results : [],
        total_pages: 2,
        total_results: count,
      },
    })
  })
}
