// @vitest-environment happy-dom
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { FeedbackProvider, type Feedback } from '../feedback/feedback'
import { Countdown } from './Countdown'
import { FlashCard } from './FlashCard'
import { FlipCard } from './FlipCard'
import { Handoff } from './Handoff'
import { MultipleChoice } from './MultipleChoice'
import { PickCard } from './PickCard'
import { PromptCard } from './PromptCard'
import { Review } from './Review'
import { Summary } from './Summary'

/** Draws `ui` with a spy for feedback, and returns the spy: `sounds()` lists every sound asked for. */
function withFeedback(ui: ReactNode) {
  const feedback = { play: vi.fn(), celebrate: vi.fn() } satisfies Feedback
  const view = render(<FeedbackProvider value={feedback}>{ui}</FeedbackProvider>)
  const rerender = (next: ReactNode) => view.rerender(<FeedbackProvider value={feedback}>{next}</FeedbackProvider>)
  return { feedback, rerender, sounds: () => feedback.play.mock.calls.map(([name]) => name) }
}

describe('feedback from the primitives (ADR 0022)', () => {
  it('MultipleChoice: right or wrong on the tap, a bounce or a shake on the pick, and nothing once answered', async () => {
    const user = userEvent.setup()
    const card = (picked: number | null) => <MultipleChoice question="2 + 2" options={['3', '4']} answer={1} picked={picked} onPick={() => {}} />
    const { sounds, rerender } = withFeedback(card(null))
    await user.click(screen.getByRole('button', { name: '3' }))
    rerender(card(0))
    expect(sounds()).toEqual(['wrong'])
    expect(screen.getByRole('button', { name: /^3/ }).className).toContain('motion-safe:animate-shake')
    await user.click(screen.getByRole('button', { name: /^4/ })) // answered: no second sound
    expect(sounds()).toEqual(['wrong'])

    rerender(card(null))
    await user.click(screen.getByRole('button', { name: '4' }))
    rerender(card(1))
    expect(sounds()).toEqual(['wrong', 'correct'])
    expect(screen.getByRole('button', { name: /^4/ }).className).toContain('motion-safe:animate-pop')
  })

  it('MultipleChoice: a card drawn with its answer already picked, as after a refresh, makes no sound', () => {
    const { sounds } = withFeedback(<MultipleChoice question="2 + 2" options={['3', '4']} answer={1} picked={0} onPick={() => {}} />)
    expect(sounds()).toEqual([])
  })

  it('PickCard: a click for each tile, then right if every pick is, wrong if any isn’t, and wrong picks shake', async () => {
    const user = userEvent.setup()
    const card = (picked: number[], checked = false) => (
      <PickCard label="Match" prompts={['chat']} options={['cat', 'dog', 'sun']} need={1} picked={picked} answers={[0]} checked={checked} onPick={() => {}} onCheck={() => {}} />
    )
    const { sounds, rerender } = withFeedback(card([]))
    await user.click(screen.getByRole('button', { name: 'dog' }))
    rerender(card([1]))
    await user.click(screen.getByRole('button', { name: 'Check' }))
    rerender(card([1], true))
    expect(sounds()).toEqual(['tap', 'wrong'])
    expect(screen.getByRole('button', { name: /^dog/ }).className).toContain('motion-safe:animate-shake')

    rerender(card([0]))
    await user.click(screen.getByRole('button', { name: 'Check' }))
    expect(sounds()).toEqual(['tap', 'wrong', 'correct'])
  })

  it('FlipCard: a flip, then right for Knew it and a skip for Not yet; the card turns once flipped', async () => {
    const user = userEvent.setup()
    const card = (flipped: boolean) => <FlipCard front="le chat" back="cat" flipped={flipped} onFlip={() => {}} onKnew={() => {}} onNotYet={() => {}} />
    const { sounds, rerender } = withFeedback(card(false))
    await user.click(screen.getByRole('button', { name: 'Show the answer' }))
    rerender(card(true))
    expect(screen.getByText('le chat').parentElement!.className).toContain('motion-safe:animate-flip-in')
    await user.click(screen.getByRole('button', { name: 'Knew it' }))
    await user.click(screen.getByRole('button', { name: 'Not yet' }))
    expect(sounds()).toEqual(['flip', 'correct', 'skip'])
  })

  it('FlashCard: right for Got it, a skip for Skip, and each new word grows in', async () => {
    const user = userEvent.setup()
    const { sounds } = withFeedback(<FlashCard text="Lion" onGot={() => {}} onSkip={() => {}} />)
    expect(screen.getByText('Lion').className).toContain('motion-safe:animate-pop-in')
    await user.click(screen.getByRole('button', { name: 'Got it' }))
    await user.click(screen.getByRole('button', { name: 'Skip' }))
    expect(sounds()).toEqual(['correct', 'skip'])
  })

  it('Handoff and Summary: the turn starts with its sound; a summary stings once as it appears, and clicks on Next', async () => {
    const user = userEvent.setup()
    const handoff = withFeedback(<Handoff to="Lions" onReady={() => {}} />)
    expect(screen.getByRole('heading', { name: 'Lions' }).className).toContain('motion-safe:animate-pop-in')
    await user.click(screen.getByRole('button', { name: 'Start' }))
    expect(handoff.sounds()).toEqual(['turn-start'])
    handoff.rerender(null)

    const summary = withFeedback(<Summary title="Lions" points={3} onNext={() => {}} />)
    summary.rerender(<Summary title="Lions" points={3} onNext={() => {}} />) // drawn again: still once
    expect(summary.sounds()).toEqual(['round-end'])
    await user.click(screen.getByRole('button', { name: 'Next' }))
    expect(summary.sounds()).toEqual(['round-end', 'tap'])
  })

  it('PromptCard and Review: an answer ticked on chimes and bounces, ticked off clicks; a review change clicks', async () => {
    const user = userEvent.setup()
    const board = (on: boolean) => <PromptCard prompt="Fruits" answers={[{ text: 'Mango', on }]} onToggle={() => {}} />
    const prompt = withFeedback(board(false))
    await user.click(screen.getByRole('button', { name: 'Mango' }))
    prompt.rerender(board(true))
    expect(screen.getByRole('button', { name: 'Mango' }).className).toContain('motion-safe:animate-pop')
    await user.click(screen.getByRole('button', { name: 'Mango' }))
    expect(prompt.sounds()).toEqual(['correct', 'tap'])
    prompt.rerender(null)

    const review = withFeedback(<Review title="Lions" rows={[{ text: 'Gala', result: 'Got it', tone: 'good' }]} onToggle={() => {}} onDone={() => {}} />)
    await user.click(screen.getByRole('button', { name: 'Adjust' }))
    await user.click(screen.getByRole('button', { name: /Gala/ }))
    expect(review.sounds()).toEqual(['tap'])
  })

  describe('Countdown', () => {
    afterEach(() => vi.useRealTimers())

    it('ticks each second from warnAt, and sounds time up when it runs out while showing', () => {
      vi.useFakeTimers()
      vi.setSystemTime(0)
      const { sounds } = withFeedback(<Countdown endsAt={13_000} warnAt={3} onTimeUp={() => {}} />)
      act(() => vi.advanceTimersByTime(9_000)) // 4 seconds left: not yet
      expect(sounds()).toEqual([])
      act(() => vi.advanceTimersByTime(4_000)) // 3, 2, 1, then 0
      expect(sounds()).toEqual(['tick', 'tick', 'tick', 'time-up'])
    })

    it('ends a turn that was already over when it appeared, as after a refresh, in silence', () => {
      vi.useFakeTimers()
      vi.setSystemTime(10_000)
      const onTimeUp = vi.fn()
      const { sounds } = withFeedback(<Countdown endsAt={5_000} onTimeUp={onTimeUp} />)
      expect(onTimeUp).toHaveBeenCalledOnce()
      expect(sounds()).toEqual([])
    })
  })
})
