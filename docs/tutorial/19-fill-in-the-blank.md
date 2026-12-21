# 19 — Fill In The Blank

**Goal of this chapter:** a game for language practice (the TCF exam first) where every question is asked one of three ways, mixed: pick the answer from options, flip a card, or write it. Written answers are judged right, almost or wrong. Along the way, topics become pick-several.

**Branch:** `chapter/19-fill-in-the-blank`

**Where this fits.** Trivia Night asks by multiple choice, Pairs by flip cards, and nothing asks for a written answer. A variant can't combine two games (ADR 0018: a variant is one game's settings and content), so mixing the three ways is a new game. This chapter builds what that game needs, plus a small starter pack so it can be played; a full TCF pack is content for later.

---

## Step 1: Three decisions

**What:** [ADR 0024](../decisions/0024-pick-several-topics.md), [ADR 0025](../decisions/0025-typed-answers.md), [ADR 0026](../decisions/0026-fill-in-the-blank.md). No code yet.

| Decision | Why |
|---|---|
| A new game, not a "combo variant" | A variant is one game's settings and content; mixing ways to answer is new rules |
| The way to ask switches **per question** | A Free Play game is one round of one turn (ADR 0019): switching per round would never switch |
| Topics are picked several at once, all at first | A practice pack with four topics would otherwise need a "Both" for every combination |
| Written answers can be **almost**: accents only, or one slip in a word of four letters or more | A learner who knew the word is told what to fix; almost scores nothing |
| A game may say which items its settings can play (`content.playable`) | With only multiple choice picked, items without options can't be asked, and the count on setup must say so |

### How to verify

Read the three ADRs.

---

## Step 2: Pick several topics

**What:**

- `src/sdk/content/variant.ts`: each topic needs at least one tag (an empty one meant "everything", which picking every topic now says), and a variant with `topics` can't also have `tags`.
- `src/app/setup/savedSetup.ts`: `loadTopics` / `saveTopics` (a list of ids, key `ku-zo-wasa:setup-topics:<setup id>`) and `topicTags`, the picked topics' tags, each once.
- `src/app/setup/SetupScreen.tsx`: the Topics row is toggle buttons (`aria-pressed`), all pressed at first; tapping the last pressed one does nothing. The row shows on both tabs, and the picked topics now filter Free Play too.
- The three Animation variants lose their Both topic.

**Two things found while reading the code:** ADR 0023 said a variant's `tags` still apply under its topics, but the setup screen replaced them; and Free Play built its items from the variant's `tags`, ignoring topics. Neither had shown up yet (no variant had both, and none with topics offered Free Play). ADR 0024 settles the first (topics or tags, not both); the second is fixed.

### How to verify

`pnpm test src/sdk/content/variant.test.ts src/app/setup/variantSetup.test.tsx`. Then open Animation Trivia: Anime and Comics & Cartoons are both pressed; untick one and the count changes.

---

## Step 3: Judging a written answer

**What:** `src/sdk/content/typed.ts`.

- `tidyAnswer`: what's not a learner's mistake goes first: capitals, spaces at the ends and doubled ones, a final `.`, `!`, `?` or `…`, curly apostrophes (iPhones type `’`), French keyboards' non-breaking spaces, and accents typed as two characters (Unicode NFC).
- `judgeTyped(typed, answers)`: right if the tidied text is a tidied answer; almost (accents) if it is once accents are off both; almost (spelling) if it's then one slip (`oneSlipApart`: a letter added, dropped, changed, or two side by side swapped) from an answer of at least four letters; else wrong.
- `acceptField` and `checkAccept`: the content rules for other right answers (at most 10, none repeated, none the answer again).

**Why four letters:** in short words one letter is another word: "le" for "la" is a gender mistake, not a slip.

### How to verify

`pnpm test src/sdk/content/typed.test.ts`.

---

## Step 4: `TypedAnswer`

**What:** `src/sdk/interactions/TypedAnswer.tsx`, a new primitive: the prompt on a card, a box, **Check** (or Enter) and **Show answer**. Then the box locks and the card says Right!, Almost (what to check) or Not quite, with the answer filled into the gap. `src/sdk/content/gap.ts` finds the gap (three or more underscores), and `GapText` draws it as a line.

- It sits at the top of the screen, not spread over it: the phone's keyboard covers the bottom half.
- Autocorrect, autocomplete and spell check are off: the phone mustn't fix a learner's mistake, or make one.
- It plays `correct` or `wrong` on the tap, so it judges the text too (the same `judgeTyped`); the machine keeps the verdict that counts.

The blank's underline uses the theme's line width, `[border-bottom-width:var(--line)]`: a theme test refuses fixed border widths like `border-b-3`, and caught it (the fix is in step 5's commit).

### How to verify

`pnpm test src/sdk/interactions/typedanswer.test.tsx`.

---

## Step 5: Only the items the settings can play

**What:** `content.playable(item, settings)`, optional in `defineGame`, and `poolItems(game.content, settings)` in `src/sdk/game/poolItems.ts`: the chosen packs' items by tag, then only those `playable` keeps. The setup screen's count, Start (`SetupPage`) and Play again (`PlayPage`) all call it, so they can't disagree. A game without `playable` gets what it got before.

### How to verify

`pnpm test src/sdk/game/poolItems.test.ts`.

---

## Step 6: The game's rules

**What:** `src/games/fill-in-the-blank/`:

- `schema.ts`: `{ prompt, subtitle?, answer, accept?, options?, tags }`. At most one gap; with options, the answer is one of them, and no other accepted answer is a wrong option (it can't be wrong to tap and right to type).
- `config.ts`: `choiceConfig({ seconds: 120, questions: 5 })` plus `kinds` (choice, flip, typed; at least one; all by default).
- `machine.ts`: when a question comes up, `deal` picks its kind at random among the chosen kinds its item supports (`kindsFor`). `turn` takes `answer`, `flip`, `submit` or `pass`; `reveal` takes `knew` / `not_yet` after a flip, `continue` after the others. A right pick, Knew it or a right written answer is worth `points`. `playable` is `kindsFor(...).length > 0`.

### How to verify

`pnpm test src/games/fill-in-the-blank`.

---

## Step 7: Playing it

**What:**

- `views/TurnView.tsx`: the count and clock, then `MultipleChoice`, `FlipCard` (its back is the sentence with the gap filled) or `TypedAnswer`, and Next question / End turn after a pick or a written answer.
- `views/SettingsView.tsx`: "Ways to answer" as checkboxes (the last one ticked can't be unticked), then the choice turn's settings; Free Play shows its length and the ways to answer.
- `rules.md`, `README.md`, the `pencil-line` icon, and the game in the registry.
- `content/francais-starter.json`: 25 items (verbs, articles, prepositions, vocabulary), 19 with options. A starter, to play and test with; step 9 replaces it.
- `variants/tcf-practice.json`: TCF Practice, with topics, Free Play, and `kinds` open.

**Fallout:** Browse lists twelve variants and Custom game five games; their tests say so. The test catalog's Browse rows still said eight variants from before chapter 18, and are corrected.

### How to verify

`pnpm test`, then `pnpm dev`, open Browse → TCF Practice, try each tab, untick ways to answer and topics, and play a few questions. On a phone, check that the box and its buttons stay above the keyboard.

---

## Step 8: Checks and docs

`pnpm typecheck`, `pnpm lint`, `pnpm test` (599 tests), `pnpm validate-content`, `pnpm generate-schemas` (adds `schemas/fill-in-the-blank.pack.schema.json`), `pnpm build`. The Game Standard lists `TypedAnswer` (§6), `playable` (§3), Fill In The Blank (§8) and pick-several topics (§3); README and CONTRIBUTING name the game.

---

## Step 9: The home page and the real TCF pack

**What:**

- `src/app/library/featured.ts`: Animation Charades is featured on the home page instead of Charades: Back to School.
- `content/tcf.json` replaces the starter: 152 items, 135 with options, in six topics. TCF Practice's topics follow.

| Topic (tag) | Items | What it practises |
|---|---|---|
| Environnement (`environnement`) | 36 | The environment's vocabulary and expressions, asked in English, answered in French with the article. Other right answers where French has two ("les combustibles fossiles"), and `CO2` for `CO₂`, which no phone keyboard types |
| Passé composé (`passe-compose`) | 25 | Irregular participles, être or avoir, agreement (with a direct object before the verb, with pronominal verbs, descendre with and without an object) |
| Subjonctif (`subjonctif`) | 23 | Irregular subjunctives, and the traps that take the indicative (je pense que, espérer que). Every hint asks "indicatif ou subjonctif ?" so it never gives the mood away |
| Participe présent et gérondif (`participe-present`) | 15 | étant, ayant, sachant; en + participe; the verbal adjective (fatigant, convaincants) |
| Mots de liaison (`connecteurs`) | 26 | depuis / pendant / il y a, parce que / à cause de / grâce à, bien que / malgré, pour que / pour, dès que, jusqu'à ce que… The hint is the English sense; the options share it but not the grammar |
| Métiers (`metiers`) | 27 | No article after être ("Elle est infirmière"), and the feminine forms |

**Why no present tense:** it's too easy to practise. The wrong options are the mistakes learners make (`a né`, `aie` for `ait`, `savant` for `sachant`, `ingénieuse` for `ingénieure`), so multiple choice isn't a giveaway.

The pack is written with a small script (not committed) and checked by `pnpm validate-content`: every answer among its options, no accepted answer that's also a wrong option.

### How to verify

`pnpm test` (the play test types an answer for ten random questions and expects Right! each time), then open TCF Practice and play a topic at a time.

