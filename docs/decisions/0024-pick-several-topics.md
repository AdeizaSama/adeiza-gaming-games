# 0024. Pick several topics

- **Status:** Accepted
- **Date:** 2026-12-21

## Context

ADR 0023 gave a variant `topics`: a closed set of tag groups shown on its setup screen, **one** picked at a time. The
Animation variants needed three entries for that: Anime, Comics & Cartoons, and Both, where Both was a topic with no
tags (play everything).

That works for two topics, but not for more. A French practice variant split into family, food, verbs and time
needs a "Both" for every combination ("family and food", "verbs and time"…), which no one will write. Players want
to tick the topics they want.

Two more problems came up while reading the code:

- ADR 0023 says a variant's own `tags` still apply under its topics. The setup screen replaces them instead. No
  variant has both, so nothing is broken yet, but the ADR and the code disagree.
- In Free Play (ADR 0019) the setup screen builds the items from the variant's `tags`, not from its topics. No
  variant with topics offers Free Play yet, so nobody has seen it, but a practice variant will.

## Decision

### Topics are picked like tags: several at once

The Topic row on a variant's setup screen becomes a row of toggle buttons (`aria-pressed`), like the tag row on a
game's own setup. Players tick any number. At least one stays picked: tapping the last one does nothing. The items
played are those with at least one tag of any picked topic.

- **Every topic starts picked**, so a variant plays everything until players narrow it.
- **A topic must have at least one tag.** A topic with none meant "everything" when only one could be picked; now
  picking every topic says that. The Animation variants lose their Both topic.
- What players pick is remembered per variant, under a new key (`ku-zo-wasa:setup-topics:<setup id>`), as a list of
  topic ids. Ids the variant no longer has are dropped; if none are left, every topic is picked. The old one-topic
  key is ignored, so a player who had picked Anime finds every topic picked once.

### A variant has topics or tags, not both

The variant check refuses a file with `topics` and a non-empty `tags`. A variant that needs a baseline filter under
its topics can put those tags into each topic. This replaces ADR 0023's "applied underneath every topic", which the
code never did.

### Free Play uses the topics too

A variant's Free Play tab shows the same Topic row, and the picked topics filter its items, as on the Competitive
tab. Both tabs share one choice of topics.

## Consequences

- **Easier:** a practice variant with many topics is one file with one topic per tag group, and players combine them.
- **Harder:** nothing for players; contributors lose the empty "Both" topic, and the variant check tells them why.
- **Amends:** ADR 0023 (one topic at a time, empty topics, tags under topics).
