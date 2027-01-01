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
      const linkLocator = herbPage.getByLabel("Invitation link")
      await expect(linkLocator).toHaveValue(/#hsync=/)
      const inviteLink = await linkLocator.inputValue()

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

  test("adds a second device by scanning the QR code on the first", async ({ browser }) => {
    test.skip(
      !process.env.VITE_HSYNC_SERVER_URL,
      "Set VITE_HSYNC_SERVER_URL (and VITE_HSYNC_SERVER_KEY) to run live Subduction sync.",
    )

    const laptopContext = await browser.newContext()
    const phoneContext = await browser.newContext({ viewport: { width: 393, height: 659 } })

    try {
      const laptop = await laptopContext.newPage()
      await mockFightClub(laptop)
      await laptop.goto("/movies/550")
      // A click before hsync is ready does nothing, so try until the title is saved.
      await expect(async () => {
        await laptop.getByLabel("Add to watchlist").click({ timeout: 1000 })
        await expect(laptop.getByLabel("Remove from watchlist")).toBeVisible({ timeout: 1000 })
      }).toPass({ timeout: 30_000 })
      await laptop.getByLabel("Sync and devices").click()
      await laptop.getByRole("button", { name: "Create device link" }).click()
      const code = await laptop.getByRole("img", { name: /QR code/ }).screenshot()

      const phone = await phoneContext.newPage()
      await mockFightClub(phone)
      await pointCameraAt(phone, code)
      await phone.goto("/movies/watchlist")
      await expect(phone.getByText("Your watchlist is empty")).toBeVisible({ timeout: 30_000 })
      await phone.getByLabel("Sync and devices").click()
      await phone.getByRole("button", { name: "Scan code" }).click()

      await expect(phone.getByText("Device enrolled and synced.")).toBeVisible({ timeout: 30_000 })
      await phone.getByRole("button", { name: "Close" }).click()
      await expect(phone.getByText("Fight Club").first()).toBeVisible({ timeout: 30_000 })
    } finally {
      await laptopContext.close()
      await phoneContext.close()
    }
  })
})

/** Replace a page's camera with one looking at a picture. */
async function pointCameraAt(
  /** Page whose camera to replace, before it loads. */
  page: Page,
  /** PNG the camera sees. */
  picture: Buffer,
) {
  await page.addInitScript(
    async source => {
      const image = new Image()
      image.src = source
      const canvas = document.createElement("canvas")
      canvas.width = 1280
      canvas.height = 720
      const context = canvas.getContext("2d")!
      const draw = () => {
        context.fillStyle = "gray"
        context.fillRect(0, 0, canvas.width, canvas.height)
        context.drawImage(image, 390, 110, 500, 500)
      }
      setInterval(draw, 50)
      Object.defineProperty(navigator, "mediaDevices", {
        value: { getUserMedia: async () => canvas.captureStream(20) },
      })
    },
    `data:image/png;base64,${picture.toString("base64")}`,
  )
}
