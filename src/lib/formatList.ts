/** Join names into a phrase, such as "A, B, and C". */
export function formatList(
  /** The names. */
  names: string[],
) {
  return listFormat.format(names)
}

const listFormat = new Intl.ListFormat("en-US")
