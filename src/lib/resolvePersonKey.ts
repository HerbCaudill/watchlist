/** Derive a readable key for per-person watched/rating maps. */
export function resolvePersonKey(
  /** Enrolled device identity. */
  identity: { personName?: string; personalGroupId?: string } | null,
): string {
  const name = identity?.personName?.trim().toLowerCase()
  if (name) return name
  return identity?.personalGroupId ?? "me"
}
