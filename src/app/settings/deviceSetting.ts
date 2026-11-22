import { useSyncExternalStore } from 'react'

/**
 * A switch remembered on this device (ADR 0022): Sound, Animations. Every screen that reads it with `use()` redraws
 * when it changes, so a switch flipped in a dialog changes the page behind it at once.
 */
export interface DeviceSetting {
  /** The current value: the one picked on this device, or the starting value on a first visit. */
  get(): boolean
  /** Changes it, remembers it, and tells everyone listening. */
  set(on: boolean): void
  /** Calls `listener` after every change; returns a way to stop. */
  subscribe(listener: (on: boolean) => void): () => void
  /** The value, in a React component, kept up to date. */
  use(): boolean
}

/**
 * Makes a device setting saved under `key` as "on" or "off". `starting` gives the value before the player has picked
 * one, e.g. the phone's own setting. Storage that's switched off or full only means the choice isn't remembered.
 */
export function deviceSetting(key: string, starting: () => boolean, storage: () => Storage | undefined = () => globalThis.localStorage): DeviceSetting {
  const listeners = new Set<(on: boolean) => void>()
  let value: boolean | undefined

  const read = (): boolean => {
    try {
      const saved = storage()?.getItem(key)
      if (saved === 'on' || saved === 'off') return saved === 'on'
    } catch {
      // Storage switched off: as on a first visit.
    }
    return starting()
  }

  const setting: DeviceSetting = {
    get: () => (value ??= read()),
    set(on) {
      value = on
      try {
        storage()?.setItem(key, on ? 'on' : 'off')
      } catch {
        // Not remembered, but it still applies until the page closes.
      }
      for (const listener of listeners) listener(on)
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    use: () => useSyncExternalStore(setting.subscribe, setting.get),
  }
  return setting
}

/** What the phone says about motion, or "no preference" where it can't be asked (tests, old browsers). */
function phoneAllowsMotion(): boolean {
  try {
    return !globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    return true
  }
}

/** Animations (ADR 0022): on a first visit, what the phone's reduced-motion setting says. */
export const motion = deviceSetting('ku-zo-wasa:motion', phoneAllowsMotion)

/**
 * Writes the Animations switch on `<html>` as `data-motion`, which the CSS reads: Tailwind's `motion-safe:` and
 * `motion-reduce:` variants and the theme parts' animations. `index.html` does the same before the first paint.
 */
export function applyMotion(on: boolean, root: HTMLElement = globalThis.document.documentElement): void {
  root.setAttribute('data-motion', on ? 'on' : 'off')
}

/** Sound (ADR 0022): sounds and short buzzes. On by default: a party game in silence feels broken. */
export const sound = deviceSetting('ku-zo-wasa:sound', () => true)
