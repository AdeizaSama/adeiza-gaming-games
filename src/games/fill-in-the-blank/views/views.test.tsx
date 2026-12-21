// @vitest-environment happy-dom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { send, start } from '../../../sdk/machine/runner'
import { BlankConfig, type BlankKind } from '../config'
import { machine, type BlankTurn } from '../machine'
import type { BlankItem } from '../schema'
import { KindsChoice } from './SettingsView'
import { questionCount, TurnView } from './TurnView'

const item: BlankItem = { prompt: 'Je ___ au marché.', subtitle: 'aller, présent', answer: 'vais', accept: [], options: ['vais', 'va'], tags: [] }
const turn = (changes: Partial<BlankTurn>): BlankTurn => ({ kind: 'typed', options: [], picked: null, given: null, judgement: null, revealed: false, results: [], ...changes })
const config = (changes: Partial<BlankConfig> = {}) => BlankConfig.parse({ teams: ['Lions', 'Eagles'], packs: ['test'], ...changes })

/** The turn view at the first question, asked `kind`. */
function renderTurn(kind: BlankKind) {
  const state = send(machine, start(machine, { input: { config: config({ kinds: [kind] }), items: [item] }, seed: 1 }), { type: 'start' }, { now: 0 })
  const sent = vi.fn()
  render(<TurnView context={state.context} send={sent} points={machine.points} />)
  return sent
}

describe('Fill In The Blank views', () => {
  it('counts questions, a flip card once marked and the others once answered', () => {
    expect(questionCount(turn({}), config())).toBe('Question 1 of 5')
    expect(questionCount(turn({ revealed: true, results: [true] }), config())).toBe('Question 1 of 5')
    expect(questionCount(turn({ kind: 'flip', revealed: true, results: [true] }), config())).toBe('Question 2 of 5')
    expect(questionCount(turn({ results: [true, false] }), config({ mode: 'clock' }))).toBe('Question 3')
  })

  it('shows the question the way it’s asked: options, a card to flip, or a box to write in', async () => {
    const user = userEvent.setup()
    renderTurn('choice')
    expect(screen.getByRole('list', { name: 'Options' })).toBeDefined()
    document.body.innerHTML = ''

    renderTurn('flip')
    expect(screen.getByText('Je ___ au marché.')).toBeDefined()
    expect(screen.getByRole('button', { name: 'Show the answer' })).toBeDefined()
    document.body.innerHTML = ''

    const sent = renderTurn('typed')
    await user.type(screen.getByRole('textbox', { name: 'Your answer' }), 'vais{Enter}')
    expect(sent).toHaveBeenCalledWith({ type: 'submit', text: 'vais' })
  })

  it('offers the ways to answer as checkboxes, keeping the last one ticked', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const { rerender } = render(<KindsChoice kinds={['choice', 'typed']} onChange={onChange} />)
    await user.click(screen.getByRole('checkbox', { name: /Flip cards/ }))
    expect(onChange).toHaveBeenLastCalledWith(['choice', 'flip', 'typed'])
    await user.click(screen.getByRole('checkbox', { name: /Multiple choice/ }))
    expect(onChange).toHaveBeenLastCalledWith(['typed'])

    rerender(<KindsChoice kinds={['typed']} onChange={onChange} />)
    expect(screen.getByRole<HTMLInputElement>('checkbox', { name: /Write it/ }).disabled).toBe(true)
  })
})
