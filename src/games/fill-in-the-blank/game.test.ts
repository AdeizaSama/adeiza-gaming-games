import { describe, expect, it } from 'vitest'
import { variantSettings } from '../../sdk/game/settings'
import { BlankConfig } from './config'
import game from './index'
import { machine, playable } from './machine'
import { blankFreePlay, SettingsView } from './views/SettingsView'
import { TurnView } from './views/TurnView'

describe('Fill In The Blank game definition', () => {
  it('is a valid game with its TCF pack, its settings, Free Play, playable items and one view for question and answer', () => {
    expect(game.meta.id).toBe('fill-in-the-blank')
    expect(game.content.packs.map((pack) => pack.id)).toEqual(['tcf'])
    expect(game.content.playable).toBe(playable)
    expect(game.machine).toBe(machine)
    expect([game.config.schema, game.config.view, game.config.freePlay]).toEqual([BlankConfig, SettingsView, blankFreePlay])
    expect([game.views.turn, game.views.reveal]).toEqual([TurnView, TurnView])
    expect(game.rules).toContain('## Write it')
  })

  it('has TCF Practice, with Free Play, every way to answer, and a topic per tag of its pack', () => {
    const [variant] = game.variants
    expect(variant.id).toBe('tcf-practice')
    expect(variant.freePlay).toBe(true)
    expect(variant.open).toContain('kinds')
    expect(variantSettings(BlankConfig, variant).kinds).toEqual(['choice', 'flip', 'typed'])
    expect(variant.topics?.map((topic) => topic.label)).toEqual([
      'Environnement',
      'Passé composé',
      'Subjonctif',
      'Participe présent et gérondif',
      'Mots de liaison',
      'Métiers',
    ])
  })

  it('gives every item exactly one of the topics’ tags, so each topic plays its own and every item is reachable', () => {
    const topicTags = game.variants[0].topics!.flatMap((topic) => topic.tags)
    for (const item of game.content.packs[0].items) {
      expect(item.tags.filter((tag) => topicTags.includes(tag)), item.prompt).toHaveLength(1)
    }
  })
})
