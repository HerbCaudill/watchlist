import { defineConfig, devices } from "@playwright/test"
import { blockNetwork, blockProxy } from "./e2e/blockNetwork"

export default defineConfig({
  testDir: "./e2e",
  // The update check builds the app and has its own configuration.
  testIgnore: "pwa/**",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: "html",
  timeout: 60000,
  use: {
    baseURL: "http://localhost:5179",
    trace: "on-first-retry",
    launchOptions: blockNetwork,
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    command: "pnpm dev:app",
    url: "http://localhost:5179",
    env: blockProxy,
    reuseExistingServer: false,
  },
})
