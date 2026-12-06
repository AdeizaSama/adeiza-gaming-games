import { describe, expect, it, vi } from 'vitest'
import { soundNames } from '../../sdk/feedback/feedback'
import readme from '../../../public/sounds/README.md?raw'
import { soundPlayer, soundUrl } from './soundPlayer'

/**
 * A stand-in for Web Audio: decodes "audio" text, refuses anything else, and records what it played (`started`) and
 * how loud (`volumes`, each sound's gain).
 */
function fakeAudio(state: AudioContextState = 'running') {
  const started: unknown[] = []
  const volumes: number[] = []
  const context = {
    state,
    destination: {},
    resume: vi.fn(async () => {}),
    decodeAudioData: vi.fn(async (data: ArrayBuffer) => {
      const text = new TextDecoder().decode(data)
      if (!text.startsWith('audio:')) throw new Error('not audio')
      return { text } as unknown as AudioBuffer
    }),
    createGain: () => ({ gain: { value: 1 }, connect: (next: unknown) => next }),
    createBufferSource: () => {
      let gain: { gain: { value: number } } | undefined
      const source = {
        buffer: null as unknown,
        connect: (next: { gain: { value: number } }) => (gain = next),
        start: () => {
          started.push(source.buffer)
          volumes.push(gain?.gain.value ?? 1)
        },
      }
      return source
    },
  }
  return { context: context as unknown as AudioContext, started, volumes, resume: context.resume }
}

/**
 * The files the "server" has: `correct` as MP3 and as WAV, `flip` as MP3, `skip` as WAV only. `tap.mp3` answers with
 * the app's page, as the host answers any missing file. Everything else is a 404.
 */
function fakeFetch() {
  const files: Record<string, string> = {
    [soundUrl('correct')]: 'audio:correct.mp3',
    [soundUrl('correct', 'wav')]: 'audio:correct.wav',
    [soundUrl('flip')]: 'audio:flip.mp3',
    [soundUrl('skip', 'wav')]: 'audio:skip.wav',
    [soundUrl('tap')]: '<!doctype html>',
  }
  return vi.fn(async (url: string) => (url in files ? new Response(files[url]) : new Response('', { status: 404 })))
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 0))

describe('the sound files', () => {
  it('are each listed in public/sounds/README.md, the list of files to add', () => {
    const listed = [...readme.matchAll(/^\| `([a-z-]+)\.mp3` \|/gm)].map(([, name]) => name)
    expect(listed).toEqual([...soundNames])
  })
})

describe('soundPlayer', () => {
  it('loads nothing until the first sound, then every sound once, and plays the one asked for', async () => {
    const audio = fakeAudio()
    const fetch = fakeFetch()
    const player = soundPlayer({ createContext: () => audio.context, fetch })
    expect(fetch).not.toHaveBeenCalled()

    player.play('correct')
    await settle()
    // Every sound's MP3; a WAV only for a sound whose MP3 didn't decode.
    const fetched = fetch.mock.calls.map(([url]) => url)
    expect(fetched.filter((url) => url.endsWith('.mp3')).sort()).toEqual(soundNames.map((name) => soundUrl(name)).sort())
    expect(fetched).not.toContain(soundUrl('correct', 'wav'))
    expect(fetched).not.toContain(soundUrl('flip', 'wav'))
    expect(fetched).toContain(soundUrl('skip', 'wav'))
    expect(audio.started).toEqual([{ text: 'audio:correct.mp3' }]) // the MP3 wins when both are there

    const calls = fetch.mock.calls.length
    player.play('flip')
    player.play('correct')
    await settle()
    expect(audio.started).toHaveLength(3)
    expect(fetch).toHaveBeenCalledTimes(calls) // decoded once, played from memory after
  })

  it('plays each sound at the volume asked for, or full when none is', async () => {
    const audio = fakeAudio()
    const player = soundPlayer({ createContext: () => audio.context, fetch: fakeFetch() })
    player.play('correct', 0.4)
    player.play('flip')
    await settle()
    expect(audio.volumes).toEqual([0.4, 1])
  })

  it('uses the WAV when there’s no MP3', async () => {
    const audio = fakeAudio()
    const player = soundPlayer({ createContext: () => audio.context, fetch: fakeFetch() })
    player.play('skip')
    await settle()
    expect(audio.started).toEqual([{ text: 'audio:skip.wav' }])
  })

  it('stays silent, without an error, for a missing file or one that isn’t audio', async () => {
    const audio = fakeAudio()
    const player = soundPlayer({ createContext: () => audio.context, fetch: fakeFetch() })
    player.play('wrong') // no MP3 and no WAV
    player.play('tap') // the app's page, as the host answers a missing file, and no WAV
    await settle()
    expect(audio.started).toEqual([])
  })

  it('wakes a suspended context on a tap, and does nothing at all where there’s no Web Audio', async () => {
    const audio = fakeAudio('suspended')
    soundPlayer({ createContext: () => audio.context, fetch: fakeFetch() }).play('correct')
    expect(audio.resume).toHaveBeenCalled()

    const fetch = fakeFetch()
    const none = soundPlayer({ createContext: () => undefined, fetch })
    none.play('correct')
    none.play('flip')
    await settle()
    expect(fetch).not.toHaveBeenCalled()
  })
})
