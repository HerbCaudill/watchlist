import { TITLE_DETAILS_CACHE_TTL_MS, TITLE_DETAILS_CACHE_VERSION } from "@/lib/constants"
import { createTitleCache } from "@/lib/createTitleCache"
import type { TitleDetails } from "@/types"

/** Cache of what only the detail page shows. */
export const titleDetailsCache = createTitleCache<TitleDetails>({
  prefix: "details",
  version: TITLE_DETAILS_CACHE_VERSION,
  ttlMs: TITLE_DETAILS_CACHE_TTL_MS,
})
