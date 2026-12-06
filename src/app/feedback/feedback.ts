import { motion, sound, volume } from '../settings/deviceSetting'
import { appFeedback } from './appFeedback'
import { shootConfetti } from './confetti'
import { soundPlayer } from './soundPlayer'

/**
 * The app's feedback (ADR 0022), given to every page by `App.tsx`: the sound files, short buzzes, and confetti, each
 * following its switch.
 */
export const feedback = appFeedback({
  player: soundPlayer(),
  sound,
  volume,
  motion,
  confetti: () => void shootConfetti(),
})
