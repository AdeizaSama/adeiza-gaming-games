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

**What:** `src/sdk/content/variant.ts` gets an optional `topics` field: an array of `{ id, label, tags }`, at least two, ids unique. Validated entirely by the zod schema (`VariantFile.safeParse`, the same path `checkVariant` already runs) — `defineGame` needs no new check, because `topics` never touches a game's config schema the way `settings`/`open` do. `pnpm generate-schemas` regenerates `schemas/variant.schema.json`.

**Why no `defineGame` change:** `open` is checked against a game's `openableSettings` (teams/packs/tags excluded); `topics` isn't a setting at all, so it was never going into that check in the first place.

### How to verify

`pnpm test src/sdk/content/variant.test.ts` — six tests, two new (topics accepted and defaulted; at least two, ids unique).

---

## Step 3: The setup screen shows the toggle

**What:**

- `src/app/setup/savedSetup.ts`: `loadTopic(setupId, topics)` / `saveTopic(setupId, topicId)`, storage key `ku-zo-wasa:setup-topic:<setupId>`. Falls back to the first topic if nothing is saved, or the save no longer names one of the variant's topics.
- `src/app/setup/SetupScreen.tsx`: when `variant.topics` is set, a "Topic" section renders a single-select row (`role="radiogroup"`) in the same spot the hidden "Only play" tag row would be. The picked topic's `tags` become the effective filter for both the live item count and what `onStart` receives — the variant's own `tags` (always `[]` for a topic-driven variant) and the hidden tag row are untouched underneath.

**Why a radio group, not more tag pills:** tag pills are a multi-select, any combination; a topic choice is exactly one of a few named options, so it needed its own widget rather than reusing the pills with different data.

### How to verify

`pnpm test src/app/setup/variantSetup.test.tsx` — eight tests, three new.

---

## Step 4–6: Content — three animation packs

**What:** `game-time-hub`'s existing anime and comics_cartoons content (D1: a reference, reshaped per-game, not copied), ported with one-off scratch scripts (not committed):

- **Charades** (`src/games/charades/content/animation.json`, 581 items): 383 anime + 200 comics_cartoons terms, merged where the same name appeared in both lists (e.g. "Sailor Moon" as both a character and a show), `available_types` remapped to `modes` (`describe`→`describe`, `act_perform`→`act`, `sing_hum`→`sing`).
- **Name Ten** (`src/games/name-ten/content/animation.json`, 87 categories): 50 anime + 37 comics_cartoons categories. All already fit the 10–20 answers / 60-char category / 50-char answer limits with no duplicates — verified with a script before porting, nothing needed fixing.
- **Trivia Night** (`src/games/trivia-night/content/animation.json`, 307 items): 163 anime questions ported as-is; `game-time-hub` has zero comics/cartoons trivia questions, so 144 were written fresh — Marvel, DC and classic/modern Western cartoons, calibrated to the same difficulty as the anime set (needs real familiarity with the material; not "which issue number", not "what is Spider-Man's real name"), each fact-checked against its own options before saving.

**The tag rename:** `game-time-hub` spells the shared genre tag `comics_cartoons` (an underscore). Every tag in this codebase must be kebab-case (`Tag`'s regex), so it became `comics-cartoons` everywhere it's used: item tags, and later the topic ids/tags in the variant files.

**Fallout (flag):** a game's own setup ticks every pack by default, so adding a second pack to Charades, Name Ten and Trivia Night changed their default item counts (and, for Charades, its tag-filter counts: nine comics/cartoons theme songs now also match the existing "song" tag). Five hardcoded counts across `App.test.tsx` and `setup.test.tsx` needed updating — not a bug, the shared-tag design working as intended (standard §10: "the same in every game").

### How to verify

`pnpm validate-content`, then `pnpm test`.

---

## Step 7: The three variants

**What:** `variants/animation.json` for Charades, Name Ten and Trivia Night. Each lists `topics`: Both (`tags: []`), Anime (`tags: ["anime"]`), Comics & Cartoons (`tags: ["comics-cartoons"]`) — "Both" is simply unfiltered, since the pack contains only those two tag groups. `open` mirrors each game's existing Back to School variant (Charades also opens `mode`; Trivia also opens `questions` and offers Free Play). `categories: ["party"]` (Trivia also `"trivia"`) — no category fit "anime"/"comics" specifically, and three variants didn't seem worth a new one.

**Fallout (flag):** adding a fourth (or second) variant to each game shifted the alphabetically-sorted variant-id lists several tests hardcoded (`animation` sorts first), Browse's variant count (8 → 11) and card order, and one error-message test listing a game's variant ids. All updated to match, not worked around.

### How to verify

`pnpm validate-content`, `pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm build`.

---

## Results

552 runtime tests (+5) + 31 compile-time checks (unchanged); bundle 777 KB JS (up from the new packs' JSON — not code-split, flagged for the maintainer, no test gates bundle size today).

## Flags for the maintainer

- The toggle approach (vs. three separate variants per game) was the maintainer's explicit choice after the agent laid out both; the `topics` design itself (shape, defaults, where it lives) is the agent's, per usual.
- `topics` is deliberately generic, not anime/comics-specific, because the maintainer wants it again for French flash cards and French trivia — not built this chapter.
- The 144 comics/cartoons trivia questions are newly authored content, not ported from an existing source; they're the one part of this chapter worth a read-through before merging.
- No new picture or category was added for the three variants; they show the game's default picture (or icon) and sit under "Party" (Trivia also "Trivia") on Browse.

