// @vitest-environment happy-dom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { games } from '../registry'

// The starter pack's items, to know each prompt's answer. On screen, a gap is drawn, not written.
const items = games.find((game) => game.meta.id === 'fill-in-the-blank')!.content.packs[0].items as { prompt: string; answer: string }[]
const answerTo = (heading: string) => items.find((item) => item.prompt.replace(/_{3,}/, '') === heading)!.answer

describe('playing Fill In The Blank', () => {
  // As in the other screen tests: a fake clock for the countdown, real timeouts for Testing Library.
  beforeEach(() => {
    localStorage.clear()
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] })
    vi.setSystemTime(0)
  })
  afterEach(() => vi.useRealTimers())

  it('plays TCF Practice alone, writing every answer: ten questions, then the score', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/fill-in-the-blank/tcf-practice']}>
        <App />
      </MemoryRouter>,
    )
    await user.click(screen.getByRole('tab', { name: 'Free Play' }))
    await user.click(screen.getByRole('checkbox', { name: /Multiple choice/ }))
    await user.click(screen.getByRole('checkbox', { name: /Flip cards/ }))
    expect(screen.getByText('25 items to play')).toBeDefined()
    await user.click(screen.getByRole('button', { name: 'Start' }))

    for (let question = 1; question <= 10; question++) {
      expect(screen.getByText(`Question ${question} of 10`)).toBeDefined()
      const heading = screen.getByRole('heading', { level: 2 }).textContent!
      await user.type(screen.getByRole('textbox', { name: 'Your answer' }), `${answerTo(heading).toUpperCase()}{Enter}`)
      expect(screen.getByText('Right!')).toBeDefined()
      await user.click(screen.getByRole('button', { name: question < 10 ? 'Next question' : 'End turn' }))
    }

    expect(screen.getByRole('heading', { name: 'Your score' })).toBeDefined()
    expect(screen.getByText('10')).toBeDefined()
  })

  it('counts only items with options when only multiple choice is picked', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/fill-in-the-blank/tcf-practice']}>
        <App />
      </MemoryRouter>,
    )
    await user.click(screen.getByRole('checkbox', { name: /Flip cards/ }))
    await user.click(screen.getByRole('checkbox', { name: /Write it/ }))
    expect(screen.getByText('19 items to play')).toBeDefined()
  })
})
