/**
 * Feedback (ADR 0022): what the phone does when players tap. Primitives and views ask for it with `useFeedback()`;
 * the app decides what it means (a sound file, a buzz, confetti, or nothing when Sound is off). With no provider,
 * everything is silent: tests and games need nothing to run.
 */
import { createContext, useContext } from 'react'

/**
 * Every sound a primitive or view can ask for. The app plays `public/sounds/<name>.mp3`. A new name here is a new
 * file to add there; a name not listed can't be asked for.
 */
export const soundNames = [
  /** A tile picked, a summary's Next: a soft click. */
  'tap',
  /** A right answer, Got it, Knew it. */
  'correct',
  /** A wrong answer. */
  'wrong',
  /** Skip, Not yet. */
  'skip',
  /** A card turned over. */
  'flip',
  /** Each second near the end of a turn. */
  'tick',
  /** Time ran out. */
  'time-up',
  /** A team starts its turn. */
  'turn-start',
  /** A turn's summary. */
  'round-end',
  /** The results. */
  'fanfare',
] as const

export type SoundName = (typeof soundNames)[number]

export interface Feedback {
  /** Plays a sound (and, for `correct` and `wrong`, a short buzz on phones that can). Never throws. */
  play(name: SoundName): void
  /** Celebrates: confetti, when animations are on. Never throws. */
  celebrate(): void
}

/** Feedback that does nothing: the default. */
export const silent: Feedback = { play() {}, celebrate() {} }

const FeedbackContext = createContext<Feedback>(silent)

/** Gives everything inside it this feedback: `<FeedbackProvider value={feedback}>`. The app wraps its pages in one. */
export const FeedbackProvider = FeedbackContext

/** The feedback to use: the app's, or silence outside a provider. */
export function useFeedback(): Feedback {
  return useContext(FeedbackContext)
}
