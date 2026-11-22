import { describe, expect, it, vi } from 'vitest'
import { soundNames } from '../../sdk/feedback/feedback'
import readme from '../../../public/sounds/README.md?raw'
import { soundPlayer, soundUrl } from './soundPlayer'

/** A stand-in for Web Audio: decodes "audio" text, refuses anything else, and records what it played. */
function fakeAudio(state: AudioContextState = 'running') {
  const started: unknown[] = []
  const context = {
    state,
    destination: {},
    resume: vi.fn(async () => {}),
    decodeAudioData: vi.fn(async (data: ArrayBuffer) => {
      const text = new TextDecoder().decode(data)
      if (!text.startsWith('audio:')) throw new Error('not audio')
      return { text } as unknown as AudioBuffer
    }),
    createBufferSource: () => {
      const source = { buffer: null as unknown, connect: vi.fn(), start: () => started.push(source.buffer) }
      return source
    },
  }
  return { context: context as unknown as AudioContext, started, resume: context.resume }
}

/** The files the "server" has: `correct` and `flip` are audio, `tap` is the app's page (a missing file on the host). */
function fakeFetch() {
  return vi.fn(async (url: string) => {
    const body = url === soundUrl('correct') ? 'audio:correct' : url === soundUrl('flip') ? 'audio:flip' : url === soundUrl('tap') ? '<!doctype html>' : null
    return body === null ? new Response('', { status: 404 }) : new Response(body)
  })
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
    expect(fetch.mock.calls.map(([url]) => url).sort()).toEqual(soundNames.map(soundUrl).sort())
    expect(audio.started).toEqual([{ text: 'audio:correct' }])

    player.play('flip')
    player.play('correct')
    await settle()
    expect(audio.started).toHaveLength(3)
    expect(fetch).toHaveBeenCalledTimes(soundNames.length) // decoded once, played from memory after
  })

  it('stays silent, without an error, for a missing file or one that isn’t audio', async () => {
    const audio = fakeAudio()
    const player = soundPlayer({ createContext: () => audio.context, fetch: fakeFetch() })
    player.play('wrong') // 404
    player.play('tap') // the app's page, as the host answers a missing file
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
