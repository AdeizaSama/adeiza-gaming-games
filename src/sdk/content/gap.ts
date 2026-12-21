/**
 * Gaps in a prompt (ADR 0026): "Je ___ au marché." A gap is three or more underscores. Scripts load this file with a
 * game's `schema.ts`, so it imports nothing.
 */

/** Three or more underscores in a row: one gap. */
const gapPattern = /_{3,}/g

/** How many gaps a prompt has. */
export const countGaps = (prompt: string) => prompt.match(gapPattern)?.length ?? 0

/** The text before and after a prompt's gap, or null when it has none. */
export function splitGap(prompt: string): [before: string, after: string] | null {
  const match = /_{3,}/.exec(prompt)
  return match ? [prompt.slice(0, match.index), prompt.slice(match.index + match[0].length)] : null
}

/** The prompt with its gap filled in, as plain text; the prompt as it is when it has no gap. */
export function fillGap(prompt: string, answer: string): string {
  const parts = splitGap(prompt)
  return parts ? `${parts[0]}${answer}${parts[1]}` : prompt
}
