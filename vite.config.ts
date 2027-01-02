import path from "path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"
import { VitePWA } from "vite-plugin-pwa"
import topLevelAwait from "vite-plugin-top-level-await"
import wasm from "vite-plugin-wasm"

/** Route the assigned loopback port and hot reload through the shared HTTPS proxy. */
const localhostServer = process.env.PORTLESS_URL
  ? {
      port: Number(process.env.PORT),
      host: "127.0.0.1",
      strictPort: true,
      allowedHosts: [new URL(process.env.PORTLESS_URL).hostname],
      hmr: {
        protocol: "wss" as const,
        host: new URL(process.env.PORTLESS_URL).hostname,
        clientPort: 443,
      },
    }
  : {}

/** Pass batch requests on to MDBList, as vercel.json does in production. Tests set another address, so that none get through. */
const proxy = {
  "/api/mdblist": {
    target: process.env.MDBLIST_URL ?? "https://api.mdblist.com",
    changeOrigin: true,
    rewrite: (url: string) => url.replace("/api/mdblist", ""),
  },
}

export default defineConfig({
  ...(process.env.PORTLESS_URL
    ? { cacheDir: `node_modules/.cache/localhost-dev/${process.env.PORT}` }
    : {}),
  server: {
    port: 5179,
    proxy,
    fs: {
      allow: [".."],
    },
    warmup: {
      clientFiles: ["./src/main.tsx"],
    },
    ...localhostServer,
  },
  preview: { proxy },
  optimizeDeps: {
    exclude: [
      "@automerge/automerge",
      "@automerge/automerge-wasm",
      "@automerge/subduction",
      "@keyhive/keyhive",
    ],
  },
  plugins: [
    wasm(),
    topLevelAwait(),
    react(),
    tailwindcss(),
    VitePWA({
      registerType: "prompt",
      manifest: {
        name: "Watchlist",
        short_name: "watchlist",
        start_url: "/",
        display: "standalone",
        background_color: "#ffffff",
        theme_color: "#660000",
        icons: [
          {
            src: "/icon-192.png",
            sizes: "192x192",
            type: "image/png",
          },
          {
            src: "/icon-512.png",
            sizes: "512x512",
            type: "image/png",
          },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,ico,png,svg,woff2}"],
        maximumFileSizeToCacheInBytes: 15 * 1024 * 1024,
        navigateFallback: "/index.html",
      },
    }),
  ],
  build: {
    target: "esnext",
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
})
