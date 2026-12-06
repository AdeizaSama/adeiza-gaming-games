import { describe, expect, it, vi } from 'vitest'
import css from '../index.css?raw'
import { readRules } from '../theme/paintOnly'
import { shootConfetti } from './confetti'

describe('feedback animations', () => {
  it('only move transform or opacity, and each has a Tailwind name', () => {
    // readRules reads blocks; the one-line @import and @custom-variant statements aren't, so they go first.
    const frames = readRules(css.replace(/^@(import|custom-variant)[^;]*;/gm, '')).filter((rule) => rule.keyframes)
    const names = new Set(frames.map((rule) => rule.keyframes))
    expect([...names]).toEqual(['fade-in', 'shake', 'pop', 'flip-in', 'pop-in'])
    for (const { keyframes, selector, declarations } of frames) {
      for (const [property] of declarations) expect(property, `${keyframes} ${selector}`).toMatch(/^(transform|opacity)$/)
    }
    for (const name of names) expect(css).toContain(`--animate-${name}: ${name} `)
  })

  it('shoots confetti in two bursts from the bottom corners, and gives up quietly if it can’t', async () => {
    const confetti = vi.fn()
    const canvas = () => true
    await shootConfetti(async () => ({ default: confetti }), canvas)
    expect(confetti.mock.calls.map(([options]) => options.origin)).toEqual([
      { x: 0, y: 0.9 },
      { x: 1, y: 0.9 },
    ])
    await expect(
      shootConfetti(async () => {
        throw new Error('failed to load')
      }, canvas),
    ).resolves.toBeUndefined()

    // No canvas to draw on: the library isn't even loaded, since it would fail later, out of reach.
    const load = vi.fn(async () => ({ default: confetti }))
    await shootConfetti(load, () => false)
    expect(load).not.toHaveBeenCalled()
  })
})
