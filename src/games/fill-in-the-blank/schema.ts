/**
 * What a Fill In The Blank content item is (ADR 0026): a prompt, its answer, the other answers accepted when typed, and
 * optional options for multiple choice. Scripts load this file on its own (to check packs and generate JSON Schemas),
 * so it imports only zod and the SDK's content helpers.
 */
import { z } from 'zod'
import { Options } from '../../sdk/content/choices'
import type { ItemKey } from '../../sdk/content/duplicates'
import { countGaps } from '../../sdk/content/gap'
import { Tag } from '../../sdk/content/pack'
import { acceptField, checkAccept, tidyAnswer } from '../../sdk/content/typed'

/** True when no value appears twice. */
const noRepeats = (list: readonly string[]) => new Set(list).size === list.length

/**
 * One question, asked as multiple choice, a flip card or a typed answer:
 *
 *   {
 *     "prompt": "Je ___ au marché tous les samedis.",
 *     "subtitle": "aller, présent",
 *     "answer": "vais",
 *     "options": ["vais", "va", "vas", "allons"],
 *     "tags": ["verbs"]
 *   }
 *
 * Every item can be flipped or typed. Only an item with `options` can be multiple choice.
 */
export const itemSchema = z
  .strictObject({
    prompt: z
      .string()
      .trim()
      .min(1)
      .max(150, 'Keep the prompt to 150 characters: it has to fit above the answer box')
      .refine((prompt) => countGaps(prompt) <= 1, 'Give the prompt one gap at most (three or more underscores: ___)')
      .meta({
        description:
          'The sentence with its gap (three or more underscores: "Je ___ au marché."), or a word or phrase to answer. At most one gap, 150 characters.',
      }),
    subtitle: z
      .string()
      .trim()
      .min(1)
      .max(100, 'Keep the subtitle to 100 characters: it goes under the prompt')
      .optional()
      .meta({ description: 'Optional. A hint under the prompt, e.g. "aller, présent" or a translation. At most 100 characters.' }),
    answer: z
      .string()
      .trim()
      .min(1)
      .max(80, 'Keep the answer to 80 characters')
      .meta({ description: 'What fills the gap, as it should be written, accents included. At most 80 characters.' }),
    accept: acceptField,
    options: Options.optional().meta({
      description: 'Optional. 2 to 5 options to pick from, the answer among them, written the same way. Without them, the item is never asked as multiple choice.',
    }),
    tags: z
      .array(Tag)
      .refine(noRepeats, 'Remove the repeated tag')
      .default([])
      .meta({ description: 'What the item is about, e.g. "verbs" or "family". Variants offer them as topics.', uniqueItems: true }),
  })
  .superRefine((item, context) => {
    checkAccept(item, context)
    if (!item.options) return
    if (!item.options.includes(item.answer)) {
      context.addIssue({ code: 'custom', path: ['answer'], message: 'The answer must be one of the options, written the same way' })
    }
    // An option that's wrong to tap can't be right to type.
    const wrongOptions = new Set(item.options.filter((option) => option !== item.answer).map(tidyAnswer))
    item.accept?.forEach((other, index) => {
      if (wrongOptions.has(tidyAnswer(other))) {
        context.addIssue({ code: 'custom', path: ['accept', index], message: 'This is one of the wrong options: it can’t also be a right answer' })
      }
    })
  })

export type BlankItem = z.infer<typeof itemSchema>

/** Two items with the same prompt are the same item. */
export const itemKey: ItemKey<BlankItem> = (item) => item.prompt
