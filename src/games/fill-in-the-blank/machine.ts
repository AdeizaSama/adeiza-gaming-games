import { orderOptions } from '../../sdk/content/choices'
import { judgeTyped, typedAnswers, type TypedJudgement } from '../../sdk/content/typed'
import { teamTurns } from '../../sdk/formats/team-turns/teamTurns'
import type { BlankConfig, BlankKind } from './config'
import type { BlankItem } from './schema'

/** The kinds in `kinds` an item can be asked as: multiple choice only with options. */
export function kindsFor(item: Pick<BlankItem, 'options'>, kinds: readonly BlankKind[]): BlankKind[] {
  return kinds.filter((kind) => kind !== 'choice' || item.options !== undefined)
}

/** Whether the settings can ask an item at all: what `content.playable` says (ADR 0026). */
export const playable = (item: BlankItem, settings: Pick<BlankConfig, 'kinds'>) => kindsFor(item, settings.kinds).length > 0

/**
 * One turn: how the question on screen is asked, and what's been done with it; and whether each question finished
 * this turn was right, in order. Kept so a refresh shows the same thing.
 *
 * - `kind`: multiple choice, flip card or typed answer. Null before the first question is dealt.
 * - `options`: multiple choice's options, in the order shown; empty otherwise.
 * - `picked`: the option tapped (multiple choice).
 * - `given`, `judgement`: the text sent and its verdict (typed); `''` for Show answer.
 * - `revealed`: the answer is showing: the card flipped, the option tapped, or the text checked.
 */
export interface BlankTurn {
  kind: BlankKind | null
  options: string[]
  picked: number | null
  given: string | null
  judgement: TypedJudgement | null
  revealed: boolean
  results: boolean[]
}

/** Sent by the views: an option tapped; a card flipped and marked; text sent or the answer shown; then on. */
export type BlankEvent =
  | { type: 'answer'; index: number }
  | { type: 'flip' }
  | { type: 'knew' }
  | { type: 'not_yet' }
  | { type: 'submit'; text: string }
  | { type: 'pass' }
  | { type: 'continue' }

/** The longest typed answer taken: well over any answer (80 characters), short enough to keep saves small. */
export const maxTyped = 200

/** True while the turn has another question to come, once `done` are finished: always, against the clock. */
export const moreAfter = (done: number, config: Pick<BlankConfig, 'mode' | 'questions'>) => config.mode === 'clock' || done < config.questions

/** The turn with the question's result added, the answer showing. */
const record = <Turn extends BlankTurn>(turn: Turn, right: boolean, changes: Partial<BlankTurn> = {}): Turn => ({
  ...turn,
  ...changes,
  revealed: true,
  results: [...turn.results, right],
})

/**
 * Fill In The Blank on the team-turns format (ADR 0004, 0026). The format runs the handoff, timer, pool, turn
 * summary, scores and results (and Free Play, ADR 0019); this is the turn.
 *
 * - When a question comes up, `deal` picks how it's asked: at random among the settings' `kinds` its item can be.
 * - Multiple choice: `answer` records the pick. Typed: `submit` judges the text (`judgeTyped`), `pass` shows the
 *   answer as wrong. Both go to `reveal`, where `continue` deals the next question or ends the turn.
 * - Flip: `flip` shows the answer (`reveal`); `knew` or `not_yet` records it and deals the next card or ends the turn.
 * - `time_up` ends the turn. A turn is worth `points` for each right answer: a right pick, Knew it, or a typed answer
 *   judged right. Almost is worth nothing (ADR 0025).
 */
export const machine = teamTurns<BlankItem, BlankTurn, BlankEvent, BlankConfig>()({
  newTurn: () => ({ kind: null, options: [], picked: null, given: null, judgement: null, revealed: false, results: [] }),
  points: (turn, config) => turn.results.filter(Boolean).length * config.points,
  onStart: ['deal'],
  phases: {
    turn: {
      interaction: 'fill_in_the_blank',
      on: {
        answer: { when: 'isOption', to: 'reveal', actions: ['pick'] },
        flip: { when: 'isFlip', to: 'reveal', actions: ['flip'] },
        submit: { when: 'isText', to: 'reveal', actions: ['judge'] },
        pass: { when: 'isTyped', to: 'reveal', actions: ['pass'] },
        time_up: { to: 'turn_summary' },
      },
    },
    reveal: {
      interaction: 'fill_in_the_blank',
      on: {
        knew: [
          { when: 'anotherCard', to: 'turn', actions: ['markKnew', 'drawItem', 'deal'] },
          { when: 'isFlip', to: 'turn_summary', actions: ['markKnew'] },
        ],
        not_yet: [
          { when: 'anotherCard', to: 'turn', actions: ['markNotYet', 'drawItem', 'deal'] },
          { when: 'isFlip', to: 'turn_summary', actions: ['markNotYet'] },
        ],
        continue: [
          { when: 'anotherQuestion', to: 'turn', actions: ['drawItem', 'deal'] },
          { when: 'isAnswered', to: 'turn_summary' },
        ],
        time_up: { to: 'turn_summary' },
      },
    },
  },
  guards: {
    /** A multiple-choice question, and an `answer` naming one of its options. Events come from views, so it's checked. */
    isOption: ({ context, event }) =>
      context.turn.kind === 'choice' &&
      event.type === 'answer' &&
      Number.isInteger(event.index) &&
      event.index >= 0 &&
      event.index < context.turn.options.length,
    isFlip: ({ context }) => context.turn.kind === 'flip',
    isTyped: ({ context }) => context.turn.kind === 'typed',
    /** A typed question, and text that isn't empty or too long. */
    isText: ({ context, event }) =>
      context.turn.kind === 'typed' && event.type === 'submit' && typeof event.text === 'string' && event.text.trim() !== '' && event.text.length <= maxTyped,
    /** A question answered by tap or text (not a flip card), which the format can move on from. */
    isAnswered: ({ context }) => context.turn.kind === 'choice' || context.turn.kind === 'typed',
    /** On a flip card, with another question to come once it's marked. */
    anotherCard: ({ context }) => context.turn.kind === 'flip' && moreAfter(context.turn.results.length + 1, context.config),
    /** On an answered question, already recorded, with another to come. */
    anotherQuestion: ({ context }) => context.turn.kind !== 'flip' && moreAfter(context.turn.results.length, context.config),
  },
  actions: {
    /**
     * Picks how the item the format drew is asked, at random among the kinds it can be, and puts multiple choice's
     * options in order. An item no chosen kind fits is flipped: `playable` keeps those out of the pool, so only a game
     * saved before its settings changed could meet one.
     */
    deal: ({ context, rng }) => {
      const item = context.item!
      const kinds = kindsFor(item, context.config.kinds)
      const kind = kinds.length > 0 ? kinds[rng.int(0, kinds.length - 1)] : 'flip'
      const options = kind === 'choice' ? orderOptions(item.options!, context.config.order, rng) : []
      return { ...context, turn: { ...context.turn, kind, options, picked: null, given: null, judgement: null, revealed: false } }
    },
    /** Records the option named by `answer`, and whether it was the answer. */
    pick: ({ context, event }) => {
      if (event.type !== 'answer') return context
      const right = context.turn.options[event.index] === context.item!.answer
      return { ...context, turn: record(context.turn, right, { picked: event.index }) }
    },
    /** Shows the card's answer. It's recorded once players say whether they knew it. */
    flip: ({ context }) => ({ ...context, turn: { ...context.turn, revealed: true } }),
    /** Judges the text sent against every answer the item accepts. Only right scores. */
    judge: ({ context, event }) => {
      if (event.type !== 'submit') return context
      const judgement = judgeTyped(event.text, typedAnswers(context.item!))
      return { ...context, turn: record(context.turn, judgement.verdict === 'right', { given: event.text, judgement }) }
    },
    /** Show answer: wrong, with nothing typed. */
    pass: ({ context }) => ({ ...context, turn: record(context.turn, false, { given: '', judgement: { verdict: 'wrong' } }) }),
    markKnew: ({ context }) => ({ ...context, turn: { ...context.turn, results: [...context.turn.results, true] } }),
    markNotYet: ({ context }) => ({ ...context, turn: { ...context.turn, results: [...context.turn.results, false] } }),
  },
})
