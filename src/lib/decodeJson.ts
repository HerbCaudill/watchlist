import { Schema } from "effect"
import { Effect } from "@/lib/effect"
import type { ApiError } from "@/lib/apiTypes"

/** Decode unknown JSON with an Effect Schema and return typed schema failures. */
export function decodeJson<S extends Schema.Top>(
  /** The schema to decode with. */
  schema: S,
  /** The unknown JSON value to decode. */
  value: unknown,
) {
  return Effect.try({
    try: () =>
      Schema.decodeUnknownSync(schema as unknown as Schema.Codec<S["Type"], unknown>)(value),
    catch: error =>
      ({
        _tag: "SchemaError",
        message: error instanceof Error ? error.message : String(error),
      }) satisfies ApiError,
  })
}
