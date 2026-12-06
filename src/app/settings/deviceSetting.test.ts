// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import html from '../../../index.html?raw'
import { applyMotion, deviceSetting, storedSetting, volumeLevels } from './deviceSetting'

const root = () => document.documentElement

describe('deviceSetting', () => {
  beforeEach(() => localStorage.clear())

  it('starts from its starting value, then from what was picked on this device', () => {
    expect(deviceSetting('test:a', () => true).get()).toBe(true)
    localStorage.setItem('test:a', 'off')
    expect(deviceSetting('test:a', () => true).get()).toBe(false)
    localStorage.setItem('test:a', 'maybe') // not a value it writes: as on a first visit
    expect(deviceSetting('test:a', () => false).get()).toBe(false)
  })

  it('remembers a change and tells every listener, until it stops listening', () => {
    const setting = deviceSetting('test:b', () => true)
    const listener = vi.fn()
    const stop = setting.subscribe(listener)
    setting.set(false)
    expect(setting.get()).toBe(false)
    expect(localStorage.getItem('test:b')).toBe('off')
    expect(listener).toHaveBeenCalledWith(false)
    stop()
    setting.set(true)
    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('still works with storage switched off: the choice just isn’t remembered', () => {
    const off = { getItem: () => { throw new Error('off') }, setItem: () => { throw new Error('off') } } as unknown as Storage
    const setting = deviceSetting('test:c', () => true, () => off)
    expect(setting.get()).toBe(true)
    setting.set(false)
    expect(setting.get()).toBe(false)
  })
})

describe('the Animations switch on the page', () => {
  beforeEach(() => {
    localStorage.clear()
    root().removeAttribute('data-motion')
  })

  it('writes data-motion on <html>, which the CSS reads', () => {
    applyMotion(false)
    expect(root().dataset.motion).toBe('off')
    applyMotion(true)
    expect(root().dataset.motion).toBe('on')
  })

  it('is put back by index.html before the app starts: the choice, or the phone’s setting on a first visit', () => {
    const script = /<script>([\s\S]*?)<\/script>/.exec(html)![1]
    const phone = (reduce: boolean) => vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: reduce } as MediaQueryList)

    phone(true)
    new Function(script)()
    expect(root().dataset.motion).toBe('off')

    phone(true)
    localStorage.setItem('ku-zo-wasa:motion', 'on')
    new Function(script)()
    expect(root().dataset.motion).toBe('on')
    vi.restoreAllMocks()
  })
})

describe('storedSetting', () => {
  beforeEach(() => localStorage.clear())

  it('keeps one of its values, starts from the starting one, and ignores anything else found in storage', () => {
    const level = storedSetting('test:level', { low: 'low', medium: 'medium', high: 'high' }, () => 'medium')
    expect(level.get()).toBe('medium')
    level.set('high')
    expect(localStorage.getItem('test:level')).toBe('high')
    expect(storedSetting('test:level', { low: 'low', high: 'high' }, () => 'low').get()).toBe('high')
    localStorage.setItem('test:level', 'loud')
    expect(storedSetting('test:level', { low: 'low', high: 'high' }, () => 'low').get()).toBe('low')
  })

  it('starts the volume on medium: 40% of each sound’s loudness', () => {
    expect(volumeLevels).toEqual({ low: 0.2, medium: 0.4, high: 0.6 })
    expect(storedSetting('ku-zo-wasa:volume', { low: 'low', medium: 'medium', high: 'high' }, () => 'medium').get()).toBe('medium')
  })
})
