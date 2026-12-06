// @vitest-environment happy-dom
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'
import App from '../App'
import { sound, volume } from '../settings/deviceSetting'

function renderAt(address: string) {
  return render(
    <MemoryRouter initialEntries={[address]}>
      <App />
    </MemoryRouter>,
  )
}

/** The picker's choice that's checked. */
const checked = () =>
  within(screen.getByRole('radiogroup', { name: 'Volume' }))
    .getAllByRole<HTMLInputElement>('radio')
    .find((radio) => radio.checked)
    ?.closest('label')?.textContent

describe('the Sound button', () => {
  beforeEach(() => {
    localStorage.clear()
    sound.set(true)
    volume.set('medium')
  })

  it.each(['/', '/games', '/custom', '/charades', '/charades/naija-back-to-school', '/charades/rules', '/chess'])('is on %s', (address) => {
    const { unmount } = renderAt(address)
    expect(screen.getByRole('button', { name: 'Sound' })).toBeDefined()
    unmount()
  })

  it('is on the play screen next to Quit, and opens a picker: Off, Low, Medium or High, starting on Medium', async () => {
    const user = userEvent.setup()
    renderAt('/charades/naija-back-to-school')
    await user.click(screen.getByRole('button', { name: 'Start' }))
    const bar = within(screen.getByRole('button', { name: 'Quit' }).parentElement!)
    await user.click(bar.getByRole('button', { name: 'Sound' }))
    const picker = within(screen.getByRole('dialog', { name: 'Sound' }))
    expect(picker.getAllByRole('radio').map((radio) => radio.closest('label')?.textContent)).toEqual(['Off', 'Low', 'Medium', 'High'])
    expect(checked()).toBe('Medium')
  })

  it('turns sound off, or on at a volume, and remembers it', async () => {
    const user = userEvent.setup()
    renderAt('/')
    await user.click(screen.getByRole('button', { name: 'Sound' }))
    await user.click(screen.getByRole('radio', { name: 'Off' }))
    expect(sound.get()).toBe(false)
    expect(localStorage.getItem('ku-zo-wasa:sound')).toBe('off')
    expect(checked()).toBe('Off')

    await user.click(screen.getByRole('radio', { name: 'High' }))
    expect(sound.get()).toBe(true)
    expect(volume.get()).toBe('high')
    expect(localStorage.getItem('ku-zo-wasa:volume')).toBe('high')
    await user.click(screen.getByRole('button', { name: 'Done' }))
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})
