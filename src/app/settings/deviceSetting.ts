import { useSyncExternalStore } from 'react'

/**
 * A choice remembered on this device (ADR 0022): Sound, Animations, Volume. Every screen that reads it with `use()`
 * redraws when it changes, so a choice made in a dialog changes the page behind it at once.
 */
export interface StoredSetting<Value> {
  /** The current value: the one picked on this device, or the starting value on a first visit. */
  get(): Value
  /** Changes it, remembers it, and tells everyone listening. */
  set(value: Value): void
  /** Calls `listener` after every change; returns a way to stop. */
  subscribe(listener: (value: Value) => void): () => void
  /** The value, in a React component, kept up to date. */
  use(): Value
}

/** A switch: on or off. */
export type DeviceSetting = StoredSetting<boolean>

/**
 * Makes a setting saved under `key` as one of `values` (the text stored for each). `starting` gives the value before
 * the player has picked one, e.g. the phone's own setting. Anything else found in storage counts as not picked.
 * Storage that's switched off or full only means the choice isn't remembered.
 */
export function storedSetting<Value>(
  key: string,
  values: Record<string, Value>,
  starting: () => Value,
  storage: () => Storage | undefined = () => globalThis.localStorage,
): StoredSetting<Value> {
  const listeners = new Set<(value: Value) => void>()
  let value: Value | undefined
  const stored = (wanted: Value) => Object.keys(values).find((text) => values[text] === wanted)

  const read = (): Value => {
    try {
      const saved = storage()?.getItem(key)
      if (saved != null && Object.hasOwn(values, saved)) return values[saved]
    } catch {
      // Storage switched off: as on a first visit.
    }
    return starting()
  }

  const setting: StoredSetting<Value> = {
    get: () => (value ??= read()),
    set(next) {
      value = next
      try {
        const text = stored(next)
        if (text !== undefined) storage()?.setItem(key, text)
      } catch {
        // Not remembered, but it still applies until the page closes.
      }
      for (const listener of listeners) listener(next)
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    use: () => useSyncExternalStore(setting.subscribe, setting.get),
  }
  return setting
}

/** A switch saved under `key` as "on" or "off". */
export function deviceSetting(key: string, starting: () => boolean, storage?: () => Storage | undefined): DeviceSetting {
  return storedSetting(key, { on: true, off: false }, starting, storage)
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

/** How loud the sounds are, as a share of each file's own loudness (ADR 0022). Buzzes don't change. */
export const volumeLevels = { low: 0.2, medium: 0.4, high: 0.6 } as const
export type VolumeLevel = keyof typeof volumeLevels

/** The volume (ADR 0022): medium to start with. */
export const volume = storedSetting<VolumeLevel>('ku-zo-wasa:volume', { low: 'low', medium: 'medium', high: 'high' }, () => 'medium')
