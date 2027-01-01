import {
  STREAMING_COUNTRY,
  TITLE_INFO_CACHE_TTL_MS,
  TITLE_INFO_CACHE_VERSION,
} from "@/lib/constants"
import { createTitleCache } from "@/lib/createTitleCache"
import type { TitleInfo } from "@/types"

/** Cache of what each title can be filtered and sorted by. */
export const titleInfoCache = createTitleCache<TitleInfo>({
  prefix: `info:${STREAMING_COUNTRY}`,
  version: TITLE_INFO_CACHE_VERSION,
  ttlMs: TITLE_INFO_CACHE_TTL_MS,
})
