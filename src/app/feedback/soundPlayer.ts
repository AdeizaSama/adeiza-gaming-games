import { soundNames, type SoundName } from '../../sdk/feedback/feedback'

/** Where each sound's file is served from: `public/sounds/<name>.mp3` (ADR 0022). */
export const soundUrl = (name: SoundName) => `/sounds/${name}.mp3`

export interface SoundPlayer {
  /** Plays a sound now, or as soon as it has loaded. Silent if the file is missing or isn't audio. */
  play(name: SoundName): void
}

export interface SoundPlayerOptions {
  /** Makes the audio context, or returns undefined where there's no Web Audio (tests, very old browsers). */
  createContext?: () => AudioContext | undefined
  fetch?: (url: string) => Promise<Response>
}

/** Web Audio, if the browser has it. */
function browserContext(): AudioContext | undefined {
  const Context = globalThis.AudioContext ?? (globalThis as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  return Context ? new Context() : undefined
}

/**
 * Plays the app's sounds with Web Audio (ADR 0022). Nothing happens until the first `play`, which comes from a tap:
 * phones only let a page start audio from one. Then every sound is fetched and decoded once, so the next ones play
 * at once.
 *
 * A file that's missing, or isn't audio (the host answers a missing file with the app's own page), is remembered as
 * silent: no error, no second try.
 */
export function soundPlayer({ createContext = browserContext, fetch = (url) => globalThis.fetch(url) }: SoundPlayerOptions = {}): SoundPlayer {
  let context: AudioContext | undefined | null = null // null: not made yet; undefined: no Web Audio here
  const buffers = new Map<SoundName, Promise<AudioBuffer | undefined>>()

  const load = (audio: AudioContext, name: SoundName) => {
    let buffer = buffers.get(name)
    if (!buffer) {
      buffer = fetch(soundUrl(name))
        .then((response) => (response.ok ? response.arrayBuffer() : undefined))
        .then((data) => (data ? audio.decodeAudioData(data) : undefined))
        .catch(() => undefined)
      buffers.set(name, buffer)
    }
    return buffer
  }

  return {
    play(name) {
      try {
        if (context === null) {
          context = createContext()
          if (context) for (const other of soundNames) void load(context, other)
        }
        const audio = context
        if (!audio) return
        // A context made outside a tap starts suspended; a tap lets it resume.
        if (audio.state === 'suspended') void audio.resume().catch(() => {})
        void load(audio, name).then((buffer) => {
          if (!buffer) return
          const source = audio.createBufferSource()
          source.buffer = buffer
          source.connect(audio.destination)
          source.start()
        })
      } catch {
        // Audio is never worth breaking a game for.
      }
    },
  }
}
