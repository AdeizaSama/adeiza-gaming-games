# 0023. Variant topics

- **Status:** Accepted
- **Date:** 2026-12-15

## Context

ADR 0018 lets a variant filter its packs by `tags`, but fixes the filter in the file: `tags` is one of the settings a
variant can never open (§"A variant's setup screen"), because a free tag multiselect would just be the game's own
custom setup again.

Some variants need more than one fixed filter: a single home-page entry ("Animation Charades") whose own setup lets
players choose a slice of the same pack ("Anime", "Comics & Cartoons", or "Both") without turning into the free
multiselect ADR 0018 ruled out. French content later needs the same thing (a flash-card or trivia pack split by
topic, e.g. family / food / verbs). The shape is the same every time: a small, named, closed set of tag groups, not
an open-ended filter.

## Decision

### A variant may offer `topics`

An optional field, alongside `tags`:

```json
{
  "topics": [
    { "id": "anime", "label": "Anime", "tags": ["anime"] },
    { "id": "comics_cartoons", "label": "Comics & Cartoons", "tags": ["comics_cartoons"] },
    { "id": "both", "label": "Both", "tags": [] }
  ]
}
```

- At least two entries. Each `id` is unique within the file (kebab-case or snake_case, matching `Tag`'s rules isn't
  required since it's not itself a tag). `label` is what players see on the button. `tags` is the effective tag
  filter while that topic is selected (empty means no filter: play the whole pack).
- A variant with `topics` still has its own `tags` field, applied underneath every topic (so a variant can scope a
  shared pack to a baseline, then let players narrow further). Most variants that use `topics` will leave `tags: []`
  and let each topic's own `tags` do the filtering, as in the example above.
- `open` is unaffected: `tags` itself stays in `neverOpen` (ADR 0018). `topics` isn't a "setting" in the `open`
  sense — it doesn't go through `defineGame`'s settings schema at all, because it isn't part of a game's config. It's
  resolved entirely in the content/setup layer, the same way `freePlay` (ADR 0019) sits beside a variant's settings
  rather than inside them.

### Setup screen

When a variant has `topics`, its setup screen shows a row of buttons (one per topic, single-select, like the mode
choice on a settings view) instead of the hidden tag row. The first topic is the default. The choice is remembered
per variant setup, the same way the Free Play tab is. Switching topics updates the live item count exactly like
changing tags does today — it's the same `choosePoolItems` pipeline underneath, just fed a different tag list.

A game with no `topics` sees no change: `tags` behaves exactly as ADR 0018 describes.

### Checks

`defineGame` checks a variant's `topics`: at least two entries, ids unique, every topic's `tags` are valid `Tag`
strings. It does not check that a topic's tags actually match any item — an empty result is still a valid (if
unhelpful) topic, same as an empty-match tag filter today.

## Consequences

- **Easier:** a themed variant with a few fixed slices of one pack is still a content-only change (new pack + one
  variant file); no new setting, no code in any game. Reusable for future packs split the same way (French topics are
  the next candidate, not built yet).
- **Harder:** two parallel ways to narrow a variant's content now exist — `tags` (fixed, invisible to players) and
  `topics` (fixed set, player-visible). Contributors need to know which one a variant wants; CONTRIBUTING says so.
- **Amends:** ADR 0018 (variants) — adds `topics` without changing anything `tags`/`open` already decided.
