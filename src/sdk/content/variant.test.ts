import { describe, expect, it } from 'vitest'
import { checkVariant, loadVariants } from './variant'

const variant = {
  id: 'quick-food',
  name: 'Quick Food',
  tagline: 'Food, fast.',
  categories: ['party'],
  packs: ['food'],
  settings: { seconds: 30 },
  open: ['rounds'],
  contributors: ['AdeizaSama'],
}

/** Where each problem in a variant file is. */
const problems = (file: string, data: unknown) => {
  const result = checkVariant(file, data)
  return result.ok ? [] : result.problems.map((problem) => problem.path)
}

describe('checkVariant', () => {
  it('accepts a variant file, filling in no tags, no settings and no open settings', () => {
    expect(checkVariant('variants/quick-food.json', variant)).toEqual({ ok: true, variant: { ...variant, tags: [], freePlay: false } })
    const least = { id: 'quick-food', name: 'Quick Food', tagline: 'Food, fast.', categories: ['party'], packs: ['food'], contributors: ['AdeizaSama'] }
    expect(checkVariant('quick-food.json', least)).toEqual({ ok: true, variant: { ...least, tags: [], settings: {}, open: [], freePlay: false } })
  })

  it('needs its id to be its file name, at least one pack, a name and contributors, and no unknown fields', () => {
    expect(problems('variants\\food.json', variant)).toEqual(['id'])
    expect(problems('quick-food.json', { ...variant, packs: [] })).toEqual(['packs'])
    expect(problems('quick-food.json', { ...variant, name: ' ', contributors: [] })).toEqual(['name', 'contributors'])
    expect(problems('quick-food.json', { ...variant, presets: [] })).toHaveLength(1)
  })

  it('needs at least one category, each from the list and listed once', () => {
    expect(problems('quick-food.json', { ...variant, categories: undefined })).toEqual(['categories'])
    expect(problems('quick-food.json', { ...variant, categories: [] })).toEqual(['categories'])
    expect(problems('quick-food.json', { ...variant, categories: ['nigerian'] })).toEqual(['categories.0'])
    expect(problems('quick-food.json', { ...variant, categories: ['party', 'party'] })).toEqual(['categories'])
  })
})

describe('checkVariant topics (ADR 0023, 0024)', () => {
  const topics = [
    { id: 'anime', label: 'Anime', tags: ['anime'] },
    { id: 'comics', label: 'Comics & Cartoons', tags: ['comics-cartoons'] },
  ]

  it('accepts topics, and a variant without them', () => {
    expect(checkVariant('quick-food.json', { ...variant, topics })).toEqual({
      ok: true,
      variant: { ...variant, tags: [], freePlay: false, topics },
    })
    expect(checkVariant('quick-food.json', variant)).toEqual({ ok: true, variant: { ...variant, tags: [], freePlay: false } })
  })

  it('needs at least two topics, each id listed once', () => {
    expect(problems('quick-food.json', { ...variant, topics: [topics[0]] })).toEqual(['topics'])
    expect(problems('quick-food.json', { ...variant, topics: [topics[0], { ...topics[1], id: 'anime' }] })).toEqual(['topics'])
  })

  it('needs each topic to have a tag, and refuses topics with the variant’s own tags', () => {
    expect(problems('quick-food.json', { ...variant, topics: [topics[0], { ...topics[1], tags: [] }] })).toEqual(['topics.1.tags'])
    expect(problems('quick-food.json', { ...variant, topics: [topics[0], { id: 'both', label: 'Both' }] })).toEqual(['topics.1.tags'])
    expect(problems('quick-food.json', { ...variant, tags: ['anime'], topics })).toEqual(['tags'])
  })
})

describe('loadVariants', () => {
  it('loads every file, sorted by id, and throws one error listing every problem', () => {
    const files = { './variants/quick-food.json': variant, './variants/all-food.json': { ...variant, id: 'all-food' } }
    expect(loadVariants(files).map((loaded) => loaded.id)).toEqual(['all-food', 'quick-food'])
    expect(() => loadVariants({ './variants/a.json': variant, './variants/b.json': { ...variant, id: 'b', packs: [] } })).toThrow(
      /a\.json, id: The id must match the file name: "a"[\s\S]*b\.json, packs:/,
    )
  })
})
