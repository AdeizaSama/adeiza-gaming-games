import { loadPacks } from '../../sdk/content/loadPacks'
import { loadVariants } from '../../sdk/content/variant'
import { defineGame } from '../../sdk/game/defineGame'
import { BlankConfig } from './config'
import { machine, playable } from './machine'
import rules from './rules.md?raw'
import { itemKey, itemSchema } from './schema'
import { blankFreePlay, SettingsView } from './views/SettingsView'
import { TurnView } from './views/TurnView'

export default defineGame({
  meta: {
    id: 'fill-in-the-blank',
    name: 'Fill In The Blank',
    tagline: 'Pick it, flip it or write it: every question a different way.',
    icon: 'pencil-line',
    format: 'team-turns',
    players: { min: 2, max: 20 },
    complexity: 1,
    tags: ['learning', 'language'],
    contributors: ['AdeizaSama'],
  },
  content: {
    itemSchema,
    itemKey,
    packs: loadPacks(import.meta.glob('./content/*.json', { eager: true, import: 'default' }), itemSchema, itemKey),
    // Only items the chosen ways to answer can ask: with only multiple choice, those with options (ADR 0026).
    playable,
  },
  // The choice turn's settings plus the ways to answer (ADR 0026); Free Play too (ADR 0019).
  config: {
    schema: BlankConfig,
    view: SettingsView,
    freePlay: blankFreePlay,
  },
  rules,
  // The ways to play it on the home page (ADR 0018), one JSON file each.
  variants: loadVariants(import.meta.glob('./variants/*.json', { eager: true, import: 'default' })),
  machine,
  // One view for the question and its answer. The format's handoff gives the phone to the team playing.
  views: { turn: TurnView, reveal: TurnView },
})
