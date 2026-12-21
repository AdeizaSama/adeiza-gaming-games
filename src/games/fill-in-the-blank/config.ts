import { z } from 'zod'
import { choiceConfig } from '../../sdk/formats/team-turns/choice/config'

/** The ways a question can be asked (ADR 0026): pick from options, flip a card, or type the answer. */
export const BlankKind = z.enum(['choice', 'flip', 'typed'])
export type BlankKind = z.infer<typeof BlankKind>

/** Every way to ask, in the order the settings list them. */
export const allKinds = BlankKind.options

/**
 * Fill In The Blank's settings (ADR 0026): the choice turn's (ADR 0015, 0017: set questions or against the clock,
 * questions a turn, points, option order), with five questions a two-minute turn, since writing takes longer than
 * tapping; plus:
 *
 * - `kinds`: the ways questions may be asked, at least one, each once. Every question picks one of them at random
 *   among those its item can be asked (multiple choice needs options).
 */
export const BlankConfig = choiceConfig({ seconds: 120, questions: 5 }).safeExtend({
  kinds: z
    .array(BlankKind)
    .min(1, 'Pick at least one way to answer')
    .refine((kinds) => new Set(kinds).size === kinds.length, 'Pick each way to answer once')
    .default([...allKinds]),
})

export type BlankConfig = z.output<typeof BlankConfig>
