import { expect, test, type Page } from "@playwright/test"

async function mockFightClub(page: Page) {
  await page.route("**/api.themoviedb.org/3/**", async route => {
    const url = route.request().url()
    if (url.includes("/movie/550")) {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          id: 550,
          title: "Fight Club",
          overview: "An insomniac office worker forms an underground club.",
          poster_path: null,
          backdrop_path: null,
          release_date: "1999-10-15",
          vote_average: 8.4,
          vote_count: 28000,
          runtime: 139,
          genres: [{ id: 18, name: "Drama" }],
          credits: { cast: [], crew: [] },
          "watch/providers": { results: {} },
          external_ids: { imdb_id: "tt0137523" },
        }),
      })
    }
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ page: 1, results: [], total_pages: 1, total_results: 0 }),
    })
  })
  await page.route("**/api.rottentomatoes.com/**", route =>
    route.fulfill({ status: 404, contentType: "application/json", body: "{}" }),
  )
}

test.describe("Watchlist live multi-person family sync", () => {
  test("invites another person via #hsync=... and syncs shared items with independent per-person ratings", async ({
    browser,
  }) => {
    test.skip(
      !process.env.VITE_HSYNC_SERVER_URL,
      "Set VITE_HSYNC_SERVER_URL (and VITE_HSYNC_SERVER_KEY) to run live Subduction sync.",
    )

    const herbContext = await browser.newContext()
    const lynneContext = await browser.newContext()

    try {
      const herbPage = await herbContext.newPage()
      await mockFightClub(herbPage)
      await herbPage.goto("/movies/550")
      await expect(herbPage.getByRole("heading", { name: "Fight Club" })).toBeVisible({
        timeout: 30_000,
      })

      // Herb adds Fight Club and rates it 5/5
      await herbPage.getByLabel("Add to watchlist").click()
      await herbPage.getByRole("button", { name: "Mark watched" }).click()
      await herbPage.getByRole("button", { name: "Rate 5 out of 5" }).click()

      // Herb invites Lynne into the family group
      await herbPage.getByLabel("Sync and devices").click()
      await herbPage.getByPlaceholder("Person name (e.g. Lynne)").fill("Lynne")
      await herbPage.getByRole("button", { name: "Invite person" }).click()
      const linkLocator = herbPage.locator("code")
      await expect(linkLocator).toContainText("#hsync=")
      const inviteLink = (await linkLocator.textContent())!.trim()

      // Lynne opens the invitation link in a separate browser context
      const lynnePage = await lynneContext.newPage()
      await mockFightClub(lynnePage)
      await lynnePage.goto(inviteLink)
      await expect(lynnePage.getByText("Fight Club").first()).toBeVisible({ timeout: 30_000 })

      // Lynne opens Fight Club: she has NOT watched it yet (independent per-person state)
      await lynnePage.goto("/movies/550")
      await expect(lynnePage.getByRole("heading", { name: "Fight Club" })).toBeVisible({
        timeout: 30_000,
      })
      await expect(lynnePage.getByRole("button", { name: "Mark watched" })).toBeVisible({
        timeout: 30_000,
      })

      // Lynne marks watched and rates 4/5
      await lynnePage.getByRole("button", { name: "Mark watched" }).click()
      await lynnePage.getByRole("button", { name: "Rate 4 out of 5" }).click()
      await expect(lynnePage.getByRole("button", { name: "Watched" })).toHaveAttribute(
        "aria-pressed",
        "true",
      )

      // Herb still sees his own Watched state intact
      await herbPage.keyboard.press("Escape")
      await expect(herbPage.getByRole("button", { name: "Watched" })).toHaveAttribute(
        "aria-pressed",
        "true",
      )
    } finally {
      await herbContext.close()
      await lynneContext.close()
    }
  })
})
