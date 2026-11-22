import { describe, expect, it, vi } from 'vitest'
import { deviceSetting } from '../settings/deviceSetting'
import { appFeedback } from './appFeedback'

const memory = () => {
  const values = new Map<string, string>()
  return { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => values.set(key, value) } as unknown as Storage
}

function setup(soundOn: boolean, motionOn: boolean) {
  const storage = memory()
  const sound = deviceSetting('sound', () => soundOn, () => storage)
  const motion = deviceSetting('motion', () => motionOn, () => storage)
  const parts = { player: { play: vi.fn() }, sound, motion, confetti: vi.fn(), vibrate: vi.fn() }
  return { ...parts, feedback: appFeedback(parts) }
}

describe('appFeedback', () => {
  it('plays sounds with Sound on, and buzzes for right, wrong and time up only', () => {
    const { feedback, player, vibrate } = setup(true, true)
    feedback.play('correct')
    feedback.play('wrong')
    feedback.play('tap')
    feedback.play('time-up')
    expect(player.play.mock.calls.map(([name]) => name)).toEqual(['correct', 'wrong', 'tap', 'time-up'])
    expect(vibrate.mock.calls).toEqual([[30], [[40, 60, 40]], [300]])
  })

  it('is silent and still with Sound off, and follows the switch as it changes', () => {
    const { feedback, player, vibrate, sound } = setup(false, true)
    feedback.play('correct')
    expect(player.play).not.toHaveBeenCalled()
    expect(vibrate).not.toHaveBeenCalled()
    sound.set(true)
    feedback.play('correct')
    expect(player.play).toHaveBeenCalledOnce()
  })

  it('celebrates with confetti only with Animations on, and survives a phone that can’t vibrate', () => {
    const off = setup(true, false)
    off.feedback.celebrate()
    expect(off.confetti).not.toHaveBeenCalled()

    const on = setup(true, true)
    on.feedback.celebrate()
    expect(on.confetti).toHaveBeenCalledOnce()
    on.vibrate.mockImplementation(() => {
      throw new Error('no vibration')
    })
    expect(() => on.feedback.play('wrong')).not.toThrow()
  })
})
