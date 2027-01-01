import { Effect, Schedule } from "@/lib/effect"
import { isRetryableApiError } from "@/lib/isRetryableApiError"
import type { ApiError } from "@/lib/apiTypes"

/** Retry an Effect operation after a transient API failure, or after a pause if we're asking too fast. */
export function retryTransient<A, R>(
  /** The operation to retry. */
  effect: Effect.Effect<A, ApiError, R>,
): Effect.Effect<A, ApiError, R> {
  return Effect.retry(Effect.retry(effect, { times: 2, while: isRetryableApiError }), {
    times: 4,
    while: isRateLimited,
    // Requests turned away together shouldn't all come back together.
    schedule: Schedule.jittered(Schedule.exponential("500 millis")),
  })
}

/** Whether an API turned a request away because too many came at once. */
function isRateLimited(
  /** The API error to check. */
  error: ApiError,
) {
  return error._tag === "StatusError" && error.status === 429
}
