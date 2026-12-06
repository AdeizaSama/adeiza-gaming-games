import type { Feedback, SoundName } from '../../sdk/feedback/feedback'
import { volumeLevels, type DeviceSetting, type StoredSetting, type VolumeLevel } from '../settings/deviceSetting'
import type { SoundPlayer } from './soundPlayer'

/** Short buzzes, in milliseconds (ADR 0022): one for right, two for wrong, a long one when time runs out. */
export const buzzes: Partial<Record<SoundName, number | number[]>> = {
  correct: 30,
  wrong: [40, 60, 40],
  'time-up': 300,
}

export interface AppFeedbackParts {
  player: SoundPlayer
  /** The Sound switch: sounds and buzzes. */
  sound: DeviceSetting
  /** How loud: low, medium or high. */
  volume: StoredSetting<VolumeLevel>
  /** The Animations switch: confetti. */
  motion: DeviceSetting
  /** Shoots confetti. Loaded only when first needed. */
  confetti: () => void
  /** The phone's vibration, where it has one (not iPhones). */
  vibrate?: (pattern: number | number[]) => void
}

/** What the app does when a primitive asks for feedback (ADR 0022): each kind only when its switch is on. */
export function appFeedback({ player, sound, volume, motion, confetti, vibrate = (pattern) => globalThis.navigator?.vibrate?.(pattern) }: AppFeedbackParts): Feedback {
  return {
    play(name) {
      if (!sound.get()) return
      player.play(name, volumeLevels[volume.get()])
      const buzz = buzzes[name]
      if (buzz !== undefined) {
        try {
          vibrate(buzz)
        } catch {
          // No vibration here.
        }
      }
    },
    celebrate() {
      if (motion.get()) confetti()
    },
  }
}
