import { describe, expect, it } from 'vitest'
import { send, start } from '../../sdk/machine/runner'
import type { MachineState } from '../../sdk/machine/types'
import { validateMachine } from '../../sdk/machine/validateMachine'
import type { TeamTurnsContext } from '../../sdk/formats/team-turns/rules'
import type { TeamTurnsEvent } from '../../sdk/formats/team-turns/teamTurns'
import { BlankConfig, type BlankKind } from './config'
import { kindsFor, machine, playable, type BlankEvent, type BlankTurn } from './machine'
import type { BlankItem } from './schema'

// Eight questions: the even ones with options, the odd ones without.
const items: BlankItem[] = ['vais', 'vas', 'va', 'allons', 'allez', 'vont', 'suis', 'es'].map((answer, index) => ({
  prompt: `Question ${index + 1}: ___`,
  answer,
  accept: [],
  ...(index % 2 === 0 && { options: [answer, 'x', 'y'] }),
  tags: [],
}))

type Context = TeamTurnsContext<BlankItem, BlankTurn, BlankConfig>
type State = MachineState<Context, keyof typeof machine.phases>
type Event = BlankEvent | TeamTurnsEvent

const configWith = (changes: Partial<BlankConfig> = {}) => BlankConfig.parse({ teams: ['Lions', 'Eagles'], packs: ['test'], ...changes })
const play = (state: State, ...events: Event[]) => events.reduce((current, event) => send(machine, current, event, { now: 0 }), state)
const points = (state: State) => machine.points(state.context.turn, state.context.config)

/** A game at the first question, asked only `kind`, from items that can be asked that way. */
function firstTurn(kind: BlankKind, changes: Partial<BlankConfig> = {}, seed = 1) {
  const config = configWith({ kinds: [kind], ...changes })
  return play(start(machine, { input: { config, items: items.filter((item) => playable(item, config)) }, seed }), { type: 'start' })
}

/** The right option on screen, and a wrong one. */
const right = (state: State) => state.context.turn.options.indexOf(state.context.item!.answer)
const wrong = (state: State) => (right(state) + 1) % state.context.turn.options.length

describe('Fill In The Blank machine', () => {
  it('has no mistakes validateMachine can find', () => {
    expect(validateMachine(machine)).toEqual([])
  })

  it('asks an item only the ways it can be: multiple choice needs options', () => {
    expect(kindsFor(items[0], ['choice', 'flip', 'typed'])).toEqual(['choice', 'flip', 'typed'])
    expect(kindsFor(items[1], ['choice', 'flip', 'typed'])).toEqual(['flip', 'typed'])
    expect(playable(items[1], { kinds: ['choice'] })).toBe(false)
    expect(playable(items[1], { kinds: ['choice', 'typed'] })).toBe(true)
  })

  it('mixes the ways to ask, question by question, among the kinds chosen', () => {
    let state = play(start(machine, { input: { config: configWith({ mode: 'clock' }), items }, seed: 3 }), { type: 'start' })
    const seen = new Set<string>()
    for (let n = 0; n < 12; n++) {
      const { kind } = state.context.turn
      seen.add(kind!)
      expect(kindsFor(state.context.item!, ['choice', 'flip', 'typed'])).toContain(kind)
      state =
        kind === 'flip'
          ? play(state, { type: 'flip' }, { type: 'knew' })
          : play(state, kind === 'choice' ? { type: 'answer', index: 0 } : { type: 'pass' }, { type: 'continue' })
    }
    expect([...seen].sort()).toEqual(['choice', 'flip', 'typed'])
  })

  it('multiple choice: deals the options in order, and a right pick is worth the points setting', () => {
    const turn = firstTurn('choice', { order: 'alphabetical' })
    expect(turn.context.turn.options).toEqual([...turn.context.item!.options!].sort())
    const correct = play(turn, { type: 'answer', index: right(turn) })
    expect(correct.phase).toBe('reveal')
    expect([correct.context.turn.picked, correct.context.turn.results, points(correct)]).toEqual([right(turn), [true], 1])
    const three = firstTurn('choice', { points: 3 })
    expect(points(play(three, { type: 'answer', index: right(three) }))).toBe(3)
    const missed = play(turn, { type: 'answer', index: wrong(turn) })
    expect([missed.context.turn.results, points(missed)]).toEqual([[false], 0])
    expect(play(turn, { type: 'answer', index: 9 })).toBe(turn)
  })

  it('typed: judges the text, scoring only right; almost and Show answer score nothing', () => {
    const turn = firstTurn('typed')
    const answer = turn.context.item!.answer
    const correct = play(turn, { type: 'submit', text: ` ${answer.toUpperCase()}.` })
    expect(correct.phase).toBe('reveal')
    expect(correct.context.turn.judgement).toEqual({ verdict: 'right' })
    expect([correct.context.turn.given, points(correct)]).toEqual([` ${answer.toUpperCase()}.`, 1])

    const typo = { ...turn, context: { ...turn.context, item: { ...turn.context.item!, answer: 'apprendre' } } }
    const almost = play(typo, { type: 'submit', text: 'aprendre' })
    expect([almost.context.turn.judgement, points(almost)]).toEqual([{ verdict: 'almost', reason: 'spelling' }, 0])

    const passed = play(turn, { type: 'pass' })
    expect([passed.phase, passed.context.turn.given, passed.context.turn.judgement, passed.context.turn.results]).toEqual(['reveal', '', { verdict: 'wrong' }, [false]])
  })

  it('typed: ignores empty or overlong text, and events for another kind', () => {
    const turn = firstTurn('typed')
    expect(play(turn, { type: 'submit', text: '   ' })).toBe(turn)
    expect(play(turn, { type: 'submit', text: 'x'.repeat(201) })).toBe(turn)
    expect(play(turn, { type: 'flip' })).toBe(turn)
    expect(play(turn, { type: 'answer', index: 0 })).toBe(turn)
  })

  it('flip: shows the answer, then Knew it scores and Not yet doesn’t', () => {
    const turn = firstTurn('flip')
    const flipped = play(turn, { type: 'flip' })
    expect([flipped.phase, flipped.context.turn.revealed, flipped.context.turn.results]).toEqual(['reveal', true, []])
    const knew = play(flipped, { type: 'knew' })
    expect([knew.phase, knew.context.turn.results, knew.context.turn.revealed]).toEqual(['turn', [true], false])
    expect(play(flipped, { type: 'not_yet' }).context.turn.results).toEqual([false])
    expect(play(flipped, { type: 'continue' })).toBe(flipped)
  })

  it('ends the turn after the set number of questions, or keeps going against the clock until time is up', () => {
    let state = firstTurn('typed', { questions: 2 })
    state = play(state, { type: 'pass' }, { type: 'continue' })
    expect([state.phase, state.context.turn.results.length]).toEqual(['turn', 1])
    state = play(state, { type: 'pass' }, { type: 'continue' })
    expect(state.phase).toBe('turn_summary')

    let cards = firstTurn('flip', { questions: 2 })
    cards = play(cards, { type: 'flip' }, { type: 'knew' }, { type: 'flip' }, { type: 'knew' })
    expect([cards.phase, points(cards)]).toEqual(['turn_summary', 2])

    let clock = firstTurn('flip', { mode: 'clock', questions: 1 })
    clock = play(clock, { type: 'flip' }, { type: 'knew' }, { type: 'flip' }, { type: 'not_yet' })
    expect(clock.phase).toBe('turn')
    expect(play(clock, { type: 'time_up' }).phase).toBe('turn_summary')
  })
})
