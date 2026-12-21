import { describe, expect, it } from 'vitest'
import { itemKey, itemSchema } from './schema'

const item = { prompt: 'Je ___ au marché.', subtitle: 'aller, présent', answer: 'vais', options: ['vais', 'va', 'vas'], tags: ['verbs'] }

/** Where each problem in an item is. */
const problems = (data: unknown) => {
  const result = itemSchema.safeParse(data)
  return result.success ? [] : result.error.issues.map((issue) => issue.path.join('.'))
}

describe('Fill In The Blank content', () => {
  it('accepts an item with options, or with only a prompt and an answer, filling in no tags', () => {
    expect(itemSchema.parse(item)).toEqual(item)
    expect(itemSchema.parse({ prompt: 'le chat', answer: 'the cat', accept: ['cat'] })).toEqual({ prompt: 'le chat', answer: 'the cat', accept: ['cat'], tags: [] })
  })

  it('allows one gap at most, and limits the prompt, subtitle and answer', () => {
    expect(problems({ ...item, prompt: 'Je ___ au ___.' })).toEqual(['prompt'])
    expect(problems({ ...item, prompt: 'x'.repeat(151) })).toEqual(['prompt'])
    expect(problems({ ...item, subtitle: 'x'.repeat(101) })).toEqual(['subtitle'])
    expect(problems({ ...item, answer: ' ', options: undefined })).toEqual(['answer'])
  })

  it('needs the answer among the options, written the same way, and 2 to 5 options', () => {
    expect(problems({ ...item, answer: 'Vais' })).toEqual(['answer'])
    expect(problems({ ...item, options: ['vais'] })).toEqual(['options'])
  })

  it('refuses another answer that is the answer again, or one of the wrong options', () => {
    expect(problems({ ...item, accept: ['Vais'] })).toEqual(['accept.0'])
    expect(problems({ ...item, accept: ['va'] })).toEqual(['accept.0'])
    expect(problems({ ...item, options: undefined, accept: ['va'] })).toEqual([])
  })

  it('knows two items with the same prompt as the same item', () => {
    expect(itemKey(item)).toBe('Je ___ au marché.')
  })
})
