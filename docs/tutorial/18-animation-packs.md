# 18 — Animation packs & topics

**Goal of this chapter:** three new variants ported from `game-time-hub`'s existing anime/comics_cartoons content — Animation Charades, Animation Name Ten, Animation Trivia — each with an Anime / Comics & Cartoons / Both toggle on its own setup screen.

**Branch:** `chapter/18-animation-packs`

**Where this fits.** Every variant so far fixes its content (ADR 0018: `tags` can never be an open setting — a player who wants something else uses the game's own custom setup). This chapter adds a second way to narrow a variant's content that *is* meant to be player-visible: a small, named, closed set of tag groups. The maintainer wants the same mechanism again later for French flash cards and French trivia, so it's built generically, not hard-coded to anime/comics.

---

## Step 1: Deciding where the toggle lives

**What:** [ADR 0023](../decisions/0023-variant-topics.md). No code yet.

| Decision | Why |
|---|---|
| A real in-game toggle, not three separate variants per game | The maintainer wants one "Animation X" entry per game, not three home-page cards |
| `topics` is a new, optional variant field, resolved in the content/setup layer | `tags` stays in `neverOpen` (ADR 0018) untouched; no game's config schema, machine or settings view needs to change |
| Generic (`{ id, label, tags }`), not anime/comics-specific | Reusable later for French topics, without rework |
| Trivia Night's missing comics/cartoons content is authored by the agent, same difficulty band as the anime set | `game-time-hub` has 163 anime trivia questions and zero comics/cartoons ones |

### How to verify

Read the ADR.

---

## Step 2: `topics` on the variant schema

**What:** `src/sdk/content/variant.ts` gets an optional `topics` field; `src/sdk/game/defineGame.ts` checks it. Details filled in as built.

---
