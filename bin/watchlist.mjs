#!/usr/bin/env node
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { createServer } from "vite"

// Vite runs the command from source, so it reads the same .env and imports as the app and there's
// no separate build to keep current.
const root = dirname(dirname(fileURLToPath(import.meta.url)))
const vite = await createServer({
  root,
  configFile: false,
  logLevel: "error",
  appType: "custom",
  cacheDir: "node_modules/.cache/watchlist-cli",
  optimizeDeps: { noDiscovery: true },
  resolve: { alias: { "@": join(root, "src") } },
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  ssr: { external: ["@herbcaudill/hsync"] },
})

const { main } = await vite.ssrLoadModule("/src/cli/main.ts")
const code = await main(process.argv.slice(2))
await vite.close()
process.exit(code)
