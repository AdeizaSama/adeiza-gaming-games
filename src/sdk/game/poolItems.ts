import type { ItemKey } from '../content/duplicates'
import type { Pack } from '../content/pack'
import { choosePoolItems } from '../formats/team-turns/pool'
import type { Settings } from './settings'

/** What `poolItems` reads from a game: its content. */
export interface PoolContent<Item, Config> {
  packs: readonly Pack<Item>[]
  itemKey: ItemKey<Item>
  /** Optional (ADR 0026): whether an item can be played with these settings. Leave out to play every item. */
  playable?: (item: Item, settings: Settings<Config>) => boolean
}

/**
 * The items a game plays with these settings: the chosen packs' items, each once, filtered by tag
 * (`choosePoolItems`), then only those the game's `playable` accepts, if it has one (ADR 0026). The setup screen's
 * count, Start and Play again all use it, so they never disagree.
 */
export function poolItems<Item extends { tags?: readonly string[] }, Config extends { packs: string[]; tags: string[] }>(
  content: PoolContent<Item, Config>,
  settings: Settings<Config>,
): Item[] {
  const items = choosePoolItems(content.packs, settings, content.itemKey)
  const { playable } = content
  return playable ? items.filter((item) => playable(item, settings)) : items
}
