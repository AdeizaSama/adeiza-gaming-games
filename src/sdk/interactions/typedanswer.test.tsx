// @vitest-environment happy-dom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState, type ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { countGaps, fillGap, splitGap } from '../content/gap'
import { judgeTyped, type TypedJudgement } from '../content/typed'
import { FeedbackProvider, type Feedback } from '../feedback/feedback'
import { TypedAnswer, typedResultText } from './TypedAnswer'

const answers = ['vais']

/** The card with the machine's part played by a bit of state: the first Check or Show answer is the answer. */
function Question({ onSubmit = () => {}, onPass = () => {} }: { onSubmit?: (text: string) => void; onPass?: () => void }) {
  const [sent, setSent] = useState<{ given: string; judgement: TypedJudgement } | null>(null)
  return (
    <TypedAnswer
      prompt="Je ___ au marché."
      subtitle="aller, présent"
      answers={answers}
      given={sent?.given ?? null}
      judgement={sent?.judgement ?? null}
      onSubmit={(text) => {
        onSubmit(text)
        setSent({ given: text, judgement: judgeTyped(text, answers) })
      }}
      onPass={() => {
        onPass()
        setSent({ given: '', judgement: { verdict: 'wrong' } })
      }}
    />
  )
}

function withFeedback(ui: ReactNode) {
  const feedback = { play: vi.fn(), celebrate: vi.fn() } satisfies Feedback
  render(<FeedbackProvider value={feedback}>{ui}</FeedbackProvider>)
  return () => feedback.play.mock.calls.map(([name]) => name)
}

const box = () => screen.getByRole<HTMLInputElement>('textbox', { name: 'Your answer' })

describe('gaps', () => {
  it('counts, splits and fills a prompt’s gap of three or more underscores', () => {
    expect(countGaps('Je ___ au marché.')).toBe(1)
    expect(countGaps('Je __ au ____ marché ___.')).toBe(2)
    expect(countGaps('le chat')).toBe(0)
    expect(splitGap('Je _____ au marché.')).toEqual(['Je ', ' au marché.'])
    expect(splitGap('le chat')).toBeNull()
    expect(fillGap('Je ___ au marché.', 'vais')).toBe('Je vais au marché.')
    expect(fillGap('le chat', 'cat')).toBe('le chat')
  })
})

describe('TypedAnswer', () => {
  it('shows the prompt with a blank, its hint, and a box with autocorrect off; Check waits for text', () => {
    render(<Question />)
    const heading = screen.getByRole('heading')
    expect(heading.textContent).toBe('Je  au marché.')
    expect(screen.getByLabelText('blank')).toBeDefined()
    expect(heading.closest('[data-feature]')).not.toBeNull()
    expect(screen.getByText('aller, présent')).toBeDefined()
    expect(box().getAttribute('autocorrect')).toBe('off')
    expect(box().getAttribute('autocomplete')).toBe('off')
    expect(box().getAttribute('spellcheck')).toBe('false')
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Check' }).disabled).toBe(true)
  })

  it('sends the text on Enter, then fills the gap, locks the box and says Right!', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    const sounds = withFeedback(<Question onSubmit={onSubmit} />)
    await user.type(box(), 'Vais{Enter}')
    expect(onSubmit).toHaveBeenCalledWith('Vais')
    expect(sounds()).toEqual(['correct'])
    expect(screen.getByRole('heading').textContent).toBe('Je vais au marché.')
    expect(screen.getByText('Right!')).toBeDefined()
    expect(box().readOnly).toBe(true)
    expect(box().value).toBe('Vais')
    expect(screen.queryByRole('button', { name: 'Check' })).toBeNull()
  })

  it('says Almost with what to check, or Not quite, with the answer, and plays wrong', async () => {
    const user = userEvent.setup()
    const sounds = withFeedback(<Question />)
    await user.type(box(), 'vias')
    await user.click(screen.getByRole('button', { name: 'Check' }))
    expect(screen.getByText("Almost: check the spelling. It's vais.")).toBeDefined()
    expect(sounds()).toEqual(['wrong'])
    expect(typedResultText({ verdict: 'almost', reason: 'accents' }, 'à', false)).toBe("Almost: check the accents. It's à.")
    expect(typedResultText({ verdict: 'wrong' }, 'vais', false)).toBe("Not quite: it's vais.")
  })

  it('Show answer gives up: the answer, no box, and the skip sound', async () => {
    const user = userEvent.setup()
    const onPass = vi.fn()
    const sounds = withFeedback(<Question onPass={onPass} />)
    await user.click(screen.getByRole('button', { name: 'Show answer' }))
    expect(onPass).toHaveBeenCalledOnce()
    expect(sounds()).toEqual(['skip'])
    expect(screen.getByText("It's vais.")).toBeDefined()
    expect(screen.queryByRole('textbox')).toBeNull()
  })

  it('shows a prompt with no gap as it is', () => {
    render(<TypedAnswer label="Translate" prompt="le chat" answers={['cat']} given={null} judgement={null} onSubmit={() => {}} onPass={() => {}} />)
    expect(screen.getByRole('heading').textContent).toBe('le chat')
    expect(screen.getByText('Translate')).toBeDefined()
  })
})
