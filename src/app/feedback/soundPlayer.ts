import { soundNames, type SoundName } from '../../sdk/feedback/feedback'

/**
 * The kinds of file a sound can be, in the order they're tried: `public/sounds/<name>.mp3`, else `<name>.wav`
 * (ADR 0022). MP3 is far smaller; WAV is there so a sound can be tried out before it's compressed.
 */
export const soundExtensions = ['mp3', 'wav'] as const

/** Where a sound's file is served from, as each kind of file. */
export const soundUrl = (name: SoundName, extension: (typeof soundExtensions)[number] = 'mp3') => `/sounds/${name}.${extension}`

export interface SoundPlayer {
  /**
   * Plays a sound now, or as soon as it has loaded, at `volume` (0 to 1, a share of the file's own loudness; 1 if
   * left out). Silent if the file is missing or isn't audio.
   */
  play(name: SoundName, volume?: number): void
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
 * Each sound is the first of its files that's there and is audio: the MP3, else the WAV. A missing file isn't an
 * error the browser reports (the host answers it with the app's own page), so "there" means it decodes. A sound
 * with neither is remembered as silent: no error, no second try.
 */
export function soundPlayer({ createContext = browserContext, fetch = (url) => globalThis.fetch(url) }: SoundPlayerOptions = {}): SoundPlayer {
  let context: AudioContext | undefined | null = null // null: not made yet; undefined: no Web Audio here
  const buffers = new Map<SoundName, Promise<AudioBuffer | undefined>>()

  const load = (audio: AudioContext, name: SoundName) => {
    let buffer = buffers.get(name)
    if (!buffer) {
      // One file: its decoded sound, or undefined if it's missing or isn't audio.
      const decode = (url: string) =>
        fetch(url)
          .then((response) => (response.ok ? response.arrayBuffer() : undefined))
          .then((data) => (data ? audio.decodeAudioData(data) : undefined))
          .catch(() => undefined)
      // Each kind of file in turn, until one decodes.
      buffer = soundExtensions.reduce<Promise<AudioBuffer | undefined>>(
        (found, extension) => found.then((decoded) => decoded ?? decode(soundUrl(name, extension))),
        Promise.resolve(undefined),
      )
      buffers.set(name, buffer)
    }
    return buffer
  }

  return {
    play(name, volume = 1) {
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
          // Through a gain node, which scales its loudness: 0.4 is 40% of the file's own.
          const gain = audio.createGain()
          gain.gain.value = volume
          source.connect(gain).connect(audio.destination)
          source.start()
        })
      } catch {
        // Audio is never worth breaking a game for.
      }
    },
  }
}
