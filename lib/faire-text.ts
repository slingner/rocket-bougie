// No server imports, so client components can use this too.

/** The most characters Faire allows in a short description. */
export const MAX_SHORT_DESCRIPTION = 75

/** The start of a description, ending on a whole word. */
export function shorten(text: string): string {
  const line = text.replace(/\s+/g, ' ').trim()
  if (line.length <= MAX_SHORT_DESCRIPTION) return line
  return line.slice(0, MAX_SHORT_DESCRIPTION + 1).replace(/\s+\S*$/, '').slice(0, MAX_SHORT_DESCRIPTION)
}
