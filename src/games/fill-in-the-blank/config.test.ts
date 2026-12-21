import { describe, expect, it } from 'vitest'
import { BlankConfig } from './config'

const least = { teams: ['Lions', 'Eagles'], packs: ['starter'] }

describe('Fill In The Blank settings', () => {
  it('asks five questions a two-minute turn, every way, unless asked', () => {
    expect(BlankConfig.parse(least)).toEqual({
      ...least,
      rounds: 3,
      seconds: 120,
      tags: [],
      mode: 'questions',
      questions: 5,
      points: 1,
      order: 'shuffle',
      kinds: ['choice', 'flip', 'typed'],
    })
  })

  it('takes any ways to ask, at least one, each once', () => {
    expect(BlankConfig.parse({ ...least, kinds: ['typed'] }).kinds).toEqual(['typed'])
    for (const kinds of [[], ['typed', 'typed'], ['spoken']]) {
      expect(BlankConfig.safeParse({ ...least, kinds }).success, JSON.stringify(kinds)).toBe(false)
    }
  })
})
