import { describe, expect, it } from 'vitest'
import type { Pack } from '../content/pack'
import { poolItems } from './poolItems'

interface Item {
  text: string
  options?: string[]
  tags: string[]
}

const pack: Pack<Item> = {
  id: 'quiz',
  name: 'Quiz',
  description: 'Quiz',
  language: 'en',
  maturity: 'everyone',
  contributors: ['AdeizaSama'],
  items: [
    { text: 'one', options: ['a', 'b'], tags: ['maths'] },
    { text: 'two', tags: ['maths'] },
    { text: 'three', options: ['a', 'b'], tags: ['science'] },
  ],
}

const texts = (items: readonly Item[]) => items.map((item) => item.text)

describe('poolItems (ADR 0026)', () => {
  it('chooses by pack and tag, as choosePoolItems does, when the game says nothing about playable items', () => {
    const content = { packs: [pack], itemKey: (item: Item) => item.text }
    expect(texts(poolItems(content, { packs: ['quiz'], tags: ['maths'] }))).toEqual(['one', 'two'])
  })

  it('keeps only the items the game’s playable accepts, given the settings', () => {
    type Config = { packs: string[]; tags: string[]; choiceOnly: boolean }
    const content = {
      packs: [pack],
      itemKey: (item: Item) => item.text,
      playable: (item: Item, settings: Config) => !settings.choiceOnly || item.options !== undefined,
    }
    expect(texts(poolItems<Item, Config>(content, { packs: ['quiz'], tags: [], choiceOnly: true }))).toEqual(['one', 'three'])
    expect(texts(poolItems<Item, Config>(content, { packs: ['quiz'], tags: ['maths'], choiceOnly: true }))).toEqual(['one'])
    expect(texts(poolItems<Item, Config>(content, { packs: ['quiz'], tags: [], choiceOnly: false }))).toEqual(['one', 'two', 'three'])
  })
})
