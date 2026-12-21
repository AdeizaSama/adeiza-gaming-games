import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { acceptField, checkAccept, judgeTyped, oneSlipApart, tidyAnswer, typedAnswers } from './typed'

describe('tidyAnswer', () => {
  it('ignores capitals, spaces at the ends and in between, and a final full stop, ! ? or …', () => {
    expect(tidyAnswer('  Je   Vais  au marché. ')).toBe('je vais au marché')
    expect(tidyAnswer('Bonjour !')).toBe('bonjour')
    expect(tidyAnswer('Quoi?!…')).toBe('quoi')
  })

  it('makes curly apostrophes, French quotes and non-breaking spaces plain', () => {
    expect(tidyAnswer('L’école')).toBe("l'école")
    expect(tidyAnswer('« oui »')).toBe('" oui "')
    expect(tidyAnswer('quoi\u00A0?')).toBe('quoi')
    expect(tidyAnswer('a\u202Fb')).toBe('a b')
  })

  it('treats an accent typed as a separate mark the same as the accented letter', () => {
    expect(tidyAnswer('e\u0301cole')).toBe(tidyAnswer('école'))
  })
})

describe('oneSlipApart', () => {
  it('is true for one letter changed, added or dropped, or two side by side swapped', () => {
    expect(oneSlipApart('aprendre', 'apprendre')).toBe(true)
    expect(oneSlipApart('apprrendre', 'apprendre')).toBe(true)
    expect(oneSlipApart('appremdre', 'apprendre')).toBe(true)
    expect(oneSlipApart('aprpendre', 'apprendre')).toBe(true)
  })

  it('is false for the same text, two slips, or two letters swapped apart', () => {
    expect(oneSlipApart('apprendre', 'apprendre')).toBe(false)
    expect(oneSlipApart('aprendr', 'apprendre')).toBe(false)
    expect(oneSlipApart('epprendra', 'apprendre')).toBe(false)
    expect(oneSlipApart('ab', 'abcd')).toBe(false)
  })
})

describe('judgeTyped', () => {
  it('is right for the answer or one of the others, however it’s tidied', () => {
    expect(judgeTyped('VAIS', ['vais'])).toEqual({ verdict: 'right' })
    expect(judgeTyped('  chat. ', ['le chat', 'chat'])).toEqual({ verdict: 'right' })
    expect(judgeTyped('l’école', ["l'école"])).toEqual({ verdict: 'right' })
  })

  it('is almost, for the accents, when only accents differ, at any length', () => {
    expect(judgeTyped('ecole', ['école'])).toEqual({ verdict: 'almost', reason: 'accents' })
    expect(judgeTyped('a', ['à'])).toEqual({ verdict: 'almost', reason: 'accents' })
    expect(judgeTyped('soeur', ['sœur'])).toEqual({ verdict: 'almost', reason: 'accents' })
    expect(judgeTyped('éléve', ['élève'])).toEqual({ verdict: 'almost', reason: 'accents' })
  })

  it('is almost, for the spelling, one slip away from an answer of four letters or more, accents aside', () => {
    expect(judgeTyped('aprendre', ['apprendre'])).toEqual({ verdict: 'almost', reason: 'spelling' })
    expect(judgeTyped('ecolle', ['école'])).toEqual({ verdict: 'almost', reason: 'spelling' })
    expect(judgeTyped('vias', ['vais'])).toEqual({ verdict: 'almost', reason: 'spelling' })
  })

  it('is wrong for short words one letter off, two slips, another word, or nothing', () => {
    expect(judgeTyped('le', ['la'])).toEqual({ verdict: 'wrong' })
    expect(judgeTyped('vas', ['va'])).toEqual({ verdict: 'wrong' })
    expect(judgeTyped('aprendr', ['apprendre'])).toEqual({ verdict: 'wrong' })
    expect(judgeTyped('allons', ['vais'])).toEqual({ verdict: 'wrong' })
    expect(judgeTyped('  ', ['vais'])).toEqual({ verdict: 'wrong' })
  })

  it('prefers right over almost, and accents over spelling, across every answer', () => {
    expect(judgeTyped('chats', ['chat', 'chats'])).toEqual({ verdict: 'right' })
    expect(judgeTyped('cote', ['côté', 'cotes', 'côte'])).toEqual({ verdict: 'almost', reason: 'accents' })
  })

  it('reads the answers of an item: its answer, then the others', () => {
    expect(typedAnswers({ answer: 'le chat', accept: ['chat'] })).toEqual(['le chat', 'chat'])
    expect(typedAnswers({ answer: 'vais' })).toEqual(['vais'])
  })
})

describe('acceptField and checkAccept', () => {
  const schema = z.strictObject({ answer: z.string(), accept: acceptField }).superRefine(checkAccept)
  const paths = (data: unknown) => {
    const result = schema.safeParse(data)
    return result.success ? [] : result.error.issues.map((issue) => issue.path.join('.'))
  }

  it('accepts other answers, or none', () => {
    expect(paths({ answer: 'le chat', accept: ['chat', 'un chat'] })).toEqual([])
    expect(paths({ answer: 'le chat' })).toEqual([])
  })

  it('refuses an answer repeated, the answer itself, an empty one, or more than 10', () => {
    expect(paths({ answer: 'le chat', accept: ['chat', 'Chat.'] })).toEqual(['accept.1'])
    expect(paths({ answer: 'le chat', accept: ['Le Chat'] })).toEqual(['accept.0'])
    expect(paths({ answer: 'le chat', accept: [' '] })).toEqual(['accept.0'])
    expect(paths({ answer: 'x', accept: Array.from({ length: 11 }, (_, n) => `a${n}`) })).toEqual(['accept'])
  })
})
