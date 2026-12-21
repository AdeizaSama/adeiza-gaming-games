/**
 * Typed answers (ADR 0025): how a written answer is compared with the right one, and the content rules for the other
 * answers an item accepts. A game's `schema.ts` uses the rules, so scripts load this file on its own: it imports only
 * zod.
 */
import { z } from 'zod'

/** What a typed answer was judged: right, almost (and why), or wrong. Almost is worth no points. */
export type TypedJudgement = { verdict: 'right' } | { verdict: 'almost'; reason: 'accents' | 'spelling' } | { verdict: 'wrong' }

/** Apostrophes a phone or a pack may use instead of the plain one: ’ ‘ ʼ ` ´. */
const apostrophes = /[\u2018\u2019\u02BC\u0060\u00B4]/g
/** Quotation marks made plain: “ ” « ». */
const quotes = /[\u201C\u201D\u00AB\u00BB]/g

/**
 * Text as it's compared, with nothing a learner got wrong taken out: one form of each accented letter (NFC), plain
 * apostrophes and quotes, every kind of space (French keyboards put a non-breaking one before `?`) as one plain space,
 * no spaces at the ends, no final `.`, `!`, `?` or `…`, and no capitals.
 */
export function tidyAnswer(text: string): string {
  return text
    .normalize('NFC')
    .replace(apostrophes, "'")
    .replace(quotes, '"')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\s*[.!?…]+$/u, '')
    .trim()
    .toLocaleLowerCase('fr')
}

/** Tidied text without its accents: é, è, ê and e are one letter; ç is c; œ is oe and æ is ae. */
function withoutAccents(tidied: string): string {
  return tidied.replace(/œ/g, 'oe').replace(/æ/g, 'ae').normalize('NFD').replace(/\p{M}/gu, '').normalize('NFC')
}

/** How many letters (not spaces or punctuation) a text has. */
const letterCount = (text: string) => [...text].filter((char) => /\p{L}/u.test(char)).length

/** Answers shorter than this are never "one letter away": "le" for "la" is a different word, not a slip. */
export const minLettersForSpelling = 4

/**
 * True when `a` and `b` are exactly one slip apart: one letter added, dropped or changed, or two side by side swapped.
 * Compared letter by letter (code points), so "é" is one letter.
 */
export function oneSlipApart(a: string, b: string): boolean {
  const x = [...a]
  const y = [...b]
  if (x.length === y.length) {
    const differ = x.flatMap((char, index) => (char === y[index] ? [] : [index]))
    if (differ.length === 1) return true
    // Two side by side, swapped: "aprpendre" for "apprendre".
    return differ.length === 2 && differ[1] === differ[0] + 1 && x[differ[0]] === y[differ[1]] && x[differ[1]] === y[differ[0]]
  }
  // One longer by a letter: dropping one of its letters gives the other.
  const [long, short] = x.length > y.length ? [x, y] : [y, x]
  if (long.length - short.length !== 1) return false
  let index = 0
  while (index < short.length && long[index] === short[index]) index++
  return long.slice(index + 1).join('') === short.slice(index).join('')
}

/**
 * Judges a typed answer against every answer an item accepts (its `answer`, then its `accept`):
 *
 * 1. **Right:** the tidied text (`tidyAnswer`) is one of the tidied answers.
 * 2. **Almost, accents:** it would be, with the accents off both.
 * 3. **Almost, spelling:** with the accents off, it's one slip (`oneSlipApart`) from an answer of at least
 *    `minLettersForSpelling` letters.
 * 4. **Wrong:** anything else, an empty answer included.
 *
 *   judgeTyped("L’ecole", ["l'école"]) // { verdict: 'almost', reason: 'accents' }
 */
export function judgeTyped(typed: string, answers: readonly string[]): TypedJudgement {
  const given = tidyAnswer(typed)
  if (given === '') return { verdict: 'wrong' }
  const right = answers.map(tidyAnswer).filter((answer) => answer !== '')
  if (right.includes(given)) return { verdict: 'right' }

  const bare = withoutAccents(given)
  const bareRight = right.map(withoutAccents)
  if (bareRight.includes(bare)) return { verdict: 'almost', reason: 'accents' }
  if (bareRight.some((answer) => letterCount(answer) >= minLettersForSpelling && oneSlipApart(bare, answer))) {
    return { verdict: 'almost', reason: 'spelling' }
  }
  return { verdict: 'wrong' }
}

/** The answers a typed question accepts: its answer first, then the others. */
export const typedAnswers = (item: { answer: string; accept?: readonly string[] }) => [item.answer, ...(item.accept ?? [])]

/**
 * The other answers an item accepts when typed (ADR 0025): up to 10, each 1–80 characters, none repeated once tidied
 * (`tidyAnswer`). Use it in a game's item schema, and check it against the answer with `checkAccept`:
 *
 *   export const itemSchema = z.strictObject({ answer, accept: acceptField, tags }).superRefine(checkAccept)
 */
export const acceptField = z
  .array(z.string().trim().min(1).max(80, 'Keep each answer to 80 characters'))
  .max(10, 'Give at most 10 other answers')
  .superRefine((answers, context) => {
    const seen = new Map<string, number>()
    answers.forEach((answer, index) => {
      const key = tidyAnswer(answer)
      const first = seen.get(key)
      if (first === undefined) seen.set(key, index)
      else context.addIssue({ code: 'custom', path: [index], message: `"${answer}" is the same answer as accept.${first}` })
    })
  })
  .optional()
  .meta({
    description:
      'Optional. Other answers that count as right when typed, e.g. ["chat"] for "le chat". Capitals, spaces and final punctuation are already ignored, so leave those out. At most 10.',
  })

/**
 * Checks that none of an item's `accept` answers is its `answer` again (compared tidied): it would add nothing, and
 * usually means a typo was meant. Use it on the whole item, after the fields are checked.
 */
export function checkAccept(item: { answer: string; accept?: readonly string[] }, context: z.RefinementCtx) {
  const answer = tidyAnswer(item.answer)
  item.accept?.forEach((other, index) => {
    if (tidyAnswer(other) === answer) context.addIssue({ code: 'custom', path: ['accept', index], message: 'This is the answer again: leave it out' })
  })
}
