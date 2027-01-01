import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { createBrowserRouter, Navigate, RouterProvider } from "react-router"
import "./index.css"
import { UpdateNotice } from "@/components/UpdateNotice"
import { HsyncProvider } from "@/hsync/HsyncProvider"
import { DetailPage } from "@/routes/DetailPage"
import { DiscoverPage } from "@/routes/DiscoverPage"
import { Layout } from "@/routes/Layout"
import { WatchlistPage } from "@/routes/WatchlistPage"

/** Browser router with all application routes. */
const router = createBrowserRouter([
  {
    path: "/",
    element: <Navigate to="/movies/watchlist" replace />,
  },
  {
    path: "/:mediaType",
    element: <Layout />,
    children: [
      { path: "discover", element: <DiscoverPage /> },
      { path: "watchlist", element: <WatchlistPage /> },
      { path: ":tmdbId", element: <DetailPage /> },
    ],
  },
])

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <HsyncProvider>
      <RouterProvider router={router} />
    </HsyncProvider>
    <UpdateNotice />
  </StrictMode>,
)
