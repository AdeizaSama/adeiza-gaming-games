// @vitest-environment happy-dom
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'
import App from '../App'
import { sound } from '../settings/deviceSetting'

function renderAt(address: string) {
  return render(
    <MemoryRouter initialEntries={[address]}>
      <App />
    </MemoryRouter>,
  )
}

describe('the Sound button', () => {
  beforeEach(() => {
    localStorage.clear()
    sound.set(true)
  })

  it.each(['/', '/games', '/custom', '/charades', '/charades/naija-back-to-school', '/charades/rules', '/chess'])('is on %s', (address) => {
    const { unmount } = renderAt(address)
    expect(screen.getByRole('button', { name: 'Sound', pressed: true })).toBeDefined()
    unmount()
  })

  it('is on the play screen next to Quit, and switches sound off and on, remembered', async () => {
    const user = userEvent.setup()
    renderAt('/charades/naija-back-to-school')
    await user.click(screen.getByRole('button', { name: 'Start' }))
    const bar = within(screen.getByRole('button', { name: 'Quit' }).parentElement!)
    await user.click(bar.getByRole('button', { name: 'Sound' }))
    expect(bar.getByRole('button', { name: 'Sound', pressed: false })).toBeDefined()
    expect(sound.get()).toBe(false)
    expect(localStorage.getItem('ku-zo-wasa:sound')).toBe('off')
    await user.click(bar.getByRole('button', { name: 'Sound' }))
    expect(sound.get()).toBe(true)
  })
})
