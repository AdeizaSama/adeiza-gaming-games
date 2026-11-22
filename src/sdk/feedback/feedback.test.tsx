// @vitest-environment happy-dom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { FeedbackProvider, soundNames, useFeedback, type Feedback } from './feedback'

/** A button that asks for a sound and a celebration, like a primitive does. */
function Cheer() {
  const { play, celebrate } = useFeedback()
  return (
    <button
      onClick={() => {
        play('correct')
        celebrate()
      }}
    >
      Cheer
    </button>
  )
}

describe('feedback', () => {
  it('is silent with no provider: asking for it does nothing and never throws', async () => {
    render(<Cheer />)
    await userEvent.setup().click(screen.getByRole('button', { name: 'Cheer' }))
  })

  it('goes to the provider’s feedback when there is one', async () => {
    const feedback: Feedback = { play: vi.fn(), celebrate: vi.fn() }
    render(
      <FeedbackProvider value={feedback}>
        <Cheer />
      </FeedbackProvider>,
    )
    await userEvent.setup().click(screen.getByRole('button', { name: 'Cheer' }))
    expect(feedback.play).toHaveBeenCalledWith('correct')
    expect(feedback.celebrate).toHaveBeenCalledOnce()
  })

  it('names each sound once, as a file name', () => {
    expect(new Set(soundNames).size).toBe(soundNames.length)
    for (const name of soundNames) expect(name).toMatch(/^[a-z]+(-[a-z]+)*$/)
  })
})
