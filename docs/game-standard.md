# The Game Standard

The contract every game, content pack and theme in Ku Zo Wasa follows. If you're adding a game, read all of it. If you're adding content or a theme, read [Content packs](#10-content-packs) or [Themes](#11-themes) and [CONTRIBUTING.md](../CONTRIBUTING.md).

> **Status:** the standard is settled, and the tooling that enforces it (CI, lint rules, content validation) is in place. The SDK is built as far as the first game needs: the team-turns format, its views, and the primitives in §6 marked Built. Parts still being built are marked where they appear. Where this document and the code disagree, open an issue.

Changes to this standard, the SDK (`src/sdk/`) or the content pack format need a decision record in [`docs/decisions/`](decisions/README.md) (context, decision, consequences). These are the contracts every contributor builds on.

---

## 1. Three levels: Format → Game → Variant

| Level | What it decides | Example | Who makes one |
|---|---|---|---|
| **Format** | The outer loop: how turns, rounds and scoring flow ([§7](#7-formats)) | `team-turns`, `host-led` | Core maintainers, rarely |
| **Game** | What happens inside a turn: interaction, events, scoring rules, content shape | Charades, Name Ten, Trivia Night, Pairs, Fill In The Blank | Developers |
| **Variant** | Settings + content only. Same rules. A JSON file; what Browse lists ([ADR 0018](decisions/0018-variants.md)) | "Charades: Back to School", "Masculin ou féminin ?" | Anyone, no code |

A format is the outer loop, a game fills in the turn, and a variant fills in the settings and content. Name Ten is not a Charades variant: its turn is different, so it's a separate game in the same format. Masculin ou féminin ? is a Trivia Night variant: the same turn, with its own pack and defaults. In code and docs, say **Game** (`defineGame`).

## 2. Anatomy of a game

A game is three separable things:

| Part | What it is | Who edits it | Written in |
|---|---|---|---|
| **Machine** | The game's flow: a declarative phase graph plus typed guards and actions | Developers | TypeScript, no React |
| **Content** | Items the machine consumes (terms, categories, questions, roles) | Anyone | JSON content packs, validated by a zod schema |
| **Views** | How each phase looks, built from shared interaction primitives | Developers and designers | React, themed by tokens |

**Why a hybrid machine.** The phase graph is declarative: phases, the events each accepts, and where they lead. The conditions and effects are **named, typed TypeScript functions** (guards and actions) defined by each game, not JSON condition objects. A JSON condition language can't express real rules (trivia steals, Mafia night resolution, "mafia ≥ town") without turning into an untyped programming language with a central interpreter that every new game has to edit. The result: the flow stays readable at a glance and can be drawn as a diagram, while the logic stays type-checked and lives with its game.

The runner is a small state-machine runner in `src/sdk/machine/`. It uses the same concepts as XState (states, events, transitions, guards, actions) but is not XState.

## 3. Game definition

Every game exports exactly one definition from `src/games/<id>/index.ts`:

```ts
export default defineGame({
  meta: {
    id: "charades",                 // kebab-case, permanent
    name: "Charades",
    tagline: "Act it out. Beat the clock.",
    icon: "drama",                   // a lucide icon name (lucide.dev/icons), listed in src/app/library/gameIcon.ts
    format: "team-turns",            // §7
    players: { min: 2, max: 20 },
    complexity: 1,                   // 1–5
    tags: ["party", "acting"],
    contributors: ["AdeizaSama"],    // GitHub handles of the game's creators
  },
  content: {
    itemSchema,                      // zod schema for ONE content item, from ./schema.ts
    itemKey,                         // (item) => item.text, from ./schema.ts: what makes two items the same
    packs: loadPacks(                // checks every pack (§10) and returns them sorted by id
      import.meta.glob("./content/*.json", { eager: true, import: "default" }),
      itemSchema,
      itemKey,
    ),
    // playable: (item, settings) => …, // optional: only the items these settings can play (ADR 0026)
  },
  config: {
    schema: CharadesConfig,          // zod schema for setup options, defaults included (§7)
    view: SettingsView,              // the game's own settings on setup (optional, ADR 0008)
    // freePlay: choiceFreePlay,     // optional: lets its variants be played alone (ADR 0019)
  },
  rules,                             // import rules from "./rules.md?raw": how to play (ADR 0009)
  variants: loadVariants(            // the ways to play it, listed in Browse (ADR 0018), one JSON file each
    import.meta.glob("./variants/*.json", { eager: true, import: "default" }),
  ),
  machine,                           // ./machine.ts
  views: {                           // one per phase (ADR 0005)
    turn: TurnView,                  // ./views/: required for each of the game's own phases
    review: ReviewView,              // Charades' own phase after the turn (ADR 0007)
    // turn_summary: SummaryView,    // optional: replaces the format's default for its phase
  },
});
```

`defineGame` is in `src/sdk/game/`. Besides type-checking, it checks what types can't, and throws one error listing every problem: `meta` (kebab-case id that isn't `games` or `custom`, the library's own pages, complexity 1–5, `players.max` ≥ `players.min`, at least one contributor), at least one pack, each variant (an id unique in the game that isn't `play` or `rules`, packs that exist, settings that pass the config schema, open settings the game has), and rules that aren't empty and use only the supported markdown. A game's tests import it, so a broken game fails CI.

**Defaults live in the config schema** (zod's `.default()`), not in a separate list, so they can't drift apart. A game that wants different defaults from the format's extends its schema.

**Settings view** ([ADR 0008](decisions/0008-settings-and-presets.md)): a game with settings of its own (Charades' mode and points) gives a component that the setup screen shows below the format's settings. It receives `settings` (every setting but the teams) and `onChange`, and on a variant's setup `open`: the settings the variant lets players change, the only ones it shows (`isOpen`). The setup screen keeps, saves and checks them with the rest.

**Variants** ([ADR 0018](decisions/0018-variants.md)) are JSON files in `variants/`: a name and tagline, categories (what Browse filters by, from `src/sdk/content/categories.json`, [ADR 0021](decisions/0021-library-pages.md)), packs (and optionally tags), the settings that differ from the game's defaults, and `open`, the settings players may change. Browse (`/games`) lists them, filtered by category; Custom game (`/custom`) lists each game; the home page features two ([ADR 0021](decisions/0021-library-pages.md)). A variant's setup (`/:gameId/:variantId`) shows teams and its open settings only; a game's own setup (`/:gameId`) shows every setting. Variants replaced presets.

**Free Play** ([ADR 0019](decisions/0019-free-play.md)): a variant with `"freePlay": true` has two tabs on its setup, Competitive and Free Play (one player, at their own pace). Only a game that gives `config.freePlay` (its Free Play settings view, and where Free Play starts) can have such variants; `defineGame` checks. The choice turn gives `choiceFreePlay`: 10, 20 or 50 questions with no clock, or against the clock.

**Topics** ([ADR 0023](decisions/0023-variant-topics.md), [ADR 0024](decisions/0024-pick-several-topics.md)): `tags` can never be an open setting (above) — a variant's content is fixed, invisible to players. A variant that wants a visible, player-picked slice of its own pack instead lists `topics`: named tag groups, e.g. `[{ "id": "anime", "label": "Anime", "tags": ["anime"] }, …]`, at least two, each with at least one tag. The setup screen shows them as toggles on both tabs (Competitive and Free Play); players pick any number, all at first, and at least one stays picked. The items played are those with a tag of any picked topic. Remembered per variant like the rest of its setup. A variant with topics has no `tags` of its own. Resolved entirely in the content/setup layer: it adds no setting to any game's config schema.

```json
{
  "$schema": "../../../../schemas/variant.schema.json",
  "id": "masculin-feminin",
  "name": "Masculin ou féminin ?",
  "tagline": "French for beginners: is the word masculine or feminine?",
  "categories": ["learning", "french", "words"],
  "packs": ["masculin-feminin"],
  "settings": { "questions": 10, "seconds": 60, "order": "alphabetical" },
  "open": ["rounds", "seconds", "questions"],
  "freePlay": true,
  "contributors": ["AdeizaSama"]
}
```

**Views** ([ADR 0005](decisions/0005-views.md)): each of the game's own phases needs a view; the format provides default views for its phases (handoff, turn summary, results), and a game lists one only to replace it. `defineGame` fills in the defaults and checks every phase has a view. A view receives `context` (to show), `send` (to report what players did) and `points` (the game's scoring).

**Rules** ([ADR 0009](decisions/0009-rules.md)): `rules.md` says how to play, for players, and is shown on the game's How to play screen. It uses a small part of markdown: `#`, `##` and `###` headings, paragraphs, `- ` and `1. ` lists, and `**bold**`. `defineGame` reports anything else (tables, links, code, italics…) with its line number, so it fails the game's tests instead of showing raw symbols.

**Contributors.** Credit is recorded at both levels, as a list of GitHub handles:

- `meta.contributors`: who created the game (its rules, machine and views).
- A variant file's `contributors`: who created that variant.

Both are required and must have at least one handle. Add yourself when you make a substantial change; don't remove anyone. Content packs use the same `contributors` field for the people who wrote them ([§10](#10-content-packs)).

## 4. Machine contract

Vocabulary:

| Term | Meaning | Example |
|---|---|---|
| **Context** | The game's data (serializable JSON) | scores, current team, round, remaining items |
| **Phase** | Which step the game is in; one phase = one view | `handoff`, `turn`, `turn_summary` |
| **Event** | Something that happened, sent by a view | `got`, `skip`, `time_up`, `next` |
| **Transition** | What an event does in a given phase: run actions, maybe move to another phase | `time_up` in `turn` → `turn_summary` |
| **Guard** | A named yes/no question about context, used to pick a transition | `turnsRemaining`, `mafiaOutnumberTown` |
| **Action** | A named function that returns updated context | `markGot`, `advanceTeam` |

Shape (`defineMachine` is in `src/sdk/machine/`; what `input` contains is set by the game's format). A small dice game, played until the score reaches a target:

```ts
export const machine = defineMachine<DiceContext, DiceEvent, { target: number }>()({
  initial: "playing",
  context: ({ input }) => ({ score: 0, target: input.target }),
  phases: {
    playing: {
      interaction: "prompt_card",
      on: {
        roll:  [{ when: "reachedTarget", to: "done" }, { actions: ["rollDie"] }],
        reset: { actions: ["resetScore"] },
      },
    },
    done: { interaction: "leaderboard", final: true },
  },
  guards:  { reachedTarget: ({ context }) => context.score >= context.target },
  actions: {
    rollDie:    ({ context, rng }) => ({ ...context, score: context.score + rng.int(1, 6) }),
    resetScore: ({ context }) => ({ ...context, score: 0 }),
  },
});
```

**Games in a format don't write the whole machine.** A team-turns game passes only its turn to `teamTurns`, which adds the format's phases, guards and actions and returns a machine like this one ([§7](#7-formats)). Everything in this section applies to the result.

You write the context, event and input types. The phase, guard and action names are worked out from the keys of `phases`, `guards` and `actions`, so they're never listed twice. (The two sets of brackets, `defineMachine<…>()({ … })`, are how TypeScript lets you give some types and have it work out the rest.)

Rules:

- **Guards and actions are deterministic.** Given the same context, event, `rng` state and `now`, they always give the same result. No React, DOM, `Math.random`, `Date.now`, `localStorage`, or I/O. Randomness (`rng`) and time (`now`) are passed in by the runner. This makes every game repeatable and testable.
  - **Guards** only read. They never draw from `rng`.
  - **Actions** return a new context and never change the one they're given. Drawing from `rng` is the one allowed side effect: it moves the random sequence forward, and the runner saves where it is.
  - The `Rng` (`src/sdk/rng.ts`) offers `next()` (0 to 1), `int(min, max)` (inclusive) and `shuffle(items)` (returns a shuffled copy); it is seeded, so the same seed always gives the same draws.
- **Context is serializable**: plain JSON (strings, numbers, booleans, `null`, arrays, plain objects), never `Date`s, `Map`s, functions or class instances. The app saves `{ phase, context, rngState }` after every change, one game per device ([ADR 0006](decisions/0006-save-and-resume.md)), so a refresh, back swipe or closed tab resumes the game with the same random draws it would have had.
- **Changing the shape of a saved context means bumping `saveVersion`** (`src/app/play/savedGame.ts`): a field added, renamed or removed in a format's or game's context, its items or its turn record. Older saves are then thrown away with a notice instead of loaded wrong. Saves are also checked on load for an unknown game, an unknown phase and settings the game's schema rejects.
- **Events are a discriminated union** (`{ type: "got" } | { type: "skip" } | …`). Views send events; they never change context directly.
- **Guarded transitions are checked in order;** the first match wins, and a transition with no `when` is the fallback. A transition's actions run in the order listed, each getting the context the previous one returned.
- **Events a phase doesn't list are ignored.** So is an event whose transitions all have failing guards. The state stays exactly as it was.
- **Guard and action names are type-checked** against the `guards` and `actions` objects. A typo is a compile error, not a runtime surprise.
- **Timers:** an action stores `turnEndsAt` in context; the view shows the countdown and sends `time_up`. The machine decides what that means.
- **Final phases** (`final: true`) end the game; the app reads the result from context. A final phase can't list events (it's a type error), and every event after the game ends is ignored.
- **Running a machine:** `start(machine, { input, seed })` gives the starting state; `send(machine, state, event, { now })` returns the next state without changing the one passed in; `isFinal(machine, state)` says whether the game has ended. All three are in `src/sdk/machine/runner.ts`. In the app, `src/sdk/game/useGameSession.ts` wraps them for React: `newGame(machine, input)` starts a game with a random seed, and `useGameSession(machine, state, { onChange })` plays a new or saved game, passing `Date.now()` with each event and reporting each change so the app can save it ([ADR 0006](decisions/0006-save-and-resume.md)). That file is the only place a seed is picked or the clock is read for the machine.
- **`validateMachine(machine)`** (`src/sdk/machine/validateMachine.ts`) finds mistakes TypeScript can't, such as a transition placed after the fallback, where it can never run. It returns a list of problems; every game's tests check that the list is empty.
- Each guard and action stays small and does one thing. Complex rules (e.g. Mafia night resolution) are a composition of small named actions, not one big function.

## 5. Phases

A phase is a named step that maps to one view. Shared vocabulary (use these names where they fit, and add game-specific phases when needed):

| Phase | Purpose |
|---|---|
| `setup` | Teams/players, config, pack selection. Provided by the app. |
| `handoff` | "Pass the phone to Team B." A privacy gate between turns. Critical on a single device. |
| `turn` | Active play. |
| `turn_summary` | What happened this turn, with corrections (e.g. undo a mis-tap). |
| `round_summary` | Optional standings between rounds. |
| `results` | Final scores and winner. Play again or back to library. |

## 6. Interaction primitives

Views are composed from shared primitives in `src/sdk/interactions/`. A game may build custom UI only when no primitive fits, and must say why in its pull request.

A primitive takes plain props (text, callbacks) and knows nothing about machines; a view connects it to a game ([ADR 0005](decisions/0005-views.md)). Primitives are built when the first game needs them.

| Primitive | Used for | Status |
|---|---|---|
| `Instruction` | Rules or a step explanation with a continue action, in a small part of markdown ([ADR 0009](decisions/0009-rules.md)) | Built |
| `Handoff` | Pass-the-device screen; hides the previous turn's secret info. Its line above the name can change (Name Ten: "Hand the phone to a judge from") | Built |
| `FlashCard` | Big term with got/skip (charades). Its hint can have a tone (a theme color for the badge and the card's outline) and an icon, for cards played differently: Charades' modes | Built |
| `PromptCard` | A prompt with a running count and a board of answers that tick when tapped (Name Ten's judge, [ADR 0012](decisions/0012-name-ten.md)). Two columns of tiles that fill the screen's height, each at least 44px ([ADR 0013](decisions/0013-fit-the-screen-and-standings.md)) | Built |
| `MultipleChoice` | A question over 2 to 5 options, as tiles two to a row (2x1, 2x2; the last of an odd number takes the whole row); after a tap, the answer in green and a wrong pick in red (Trivia Night, [ADR 0015](decisions/0015-trivia-night.md)). The question takes about two thirds of the height, the options the rest, each at least 44px | Built |
| `FlipCard` | A flash card for learning: one side, Show the answer, then both sides with Not yet and Knew it (Pairs, [ADR 0020](decisions/0020-pairs.md)) | Built |
| `PickCard` | Pick a set number of tiles out of many, Check, then right, wrong and missed shown (Pairs' match-up and odd-one-out, [ADR 0020](decisions/0020-pairs.md)) | Built |
| `TypedAnswer` | A prompt (its gap, three or more underscores, drawn as a line) and a box to write the answer in; Check or Show answer, then Right!, Almost (accents or spelling) or Not quite, with the answer filled in. Sits at the top of the screen so the keyboard doesn't cover it; autocorrect off ([ADR 0025](decisions/0025-typed-answers.md)). Judged by `judgeTyped` in `src/sdk/content/typed.ts` | Built |
| `Countdown` | Shared timer display with warnings; reports when time is up (it reads the clock only to show it) | Built |
| `Summary` | Turn/round recap: who played, what they scored, and every team's score so far with the rounds played ([ADR 0013](decisions/0013-fit-the-screen-and-standings.md)). Next is off for 2 seconds after it appears ([ADR 0016](decisions/0016-a-pause-after-time-runs-out.md)) | Built |
| `Review` | A turn card by card, locked until the host taps Adjust, to fix mis-taps before they count ([ADR 0007](decisions/0007-turn-review.md)). Adjust and Done are off for 2 seconds after it appears ([ADR 0016](decisions/0016-a-pause-after-time-runs-out.md)) | Built |
| `Leaderboard` | Team/player standings; tied scores share a place | Built |
| `SecretReveal` | One-player-at-a-time private reveal (future: Mafia roles) | Planned |
| `Vote` | Pick a player or option (future: Mafia) | Planned |

**Feedback** ([ADR 0022](decisions/0022-feedback.md)): primitives answer taps with a sound, a short buzz and a small movement, by asking `useFeedback()` from `src/sdk/feedback/` for `play(name)` (one of `soundNames`) or `celebrate()`. They ask **in the tap's handler**, never because a result is showing, so a game reopened on a result stays quiet. Movements are `motion-safe:animate-…` classes (shake, pop, flip-in, pop-in), so they follow the Animations switch. With no provider (tests, a game's own tests) feedback does nothing; the app plays `public/sounds/<name>.mp3` (or `.wav` if there's no MP3) and shoots confetti, each only with its switch on. A game's own view may ask too.

## 7. Formats

A format is the outer loop shared by several games: setup, turn order, rounds, scoring, ending. A game picks one format and fills in what happens inside a turn. Formats live in `src/sdk/formats/` and provide shared phases, context, guards, actions and views. A game may **add** phases (e.g. Trivia Night's `reveal`) but must not change the format's loop. If it needs to, it belongs in a different format.

| Format | Shape | Games |
|---|---|---|
| `team-turns` | Teams take timed turns over N rounds; each turn uses items from the pool; points per turn | Charades, Name Ten, Trivia Night, Pairs, Fill In The Blank |
| `host-led` | One device held by a host; secret roles; cyclic phases with eliminations and win conditions | Mafia/Werewolf. Built after the team-turns games. |

**team-turns: what the format provides**

| Area | Provided |
|---|---|
| Setup | `TeamTurnsConfig` (`src/sdk/formats/team-turns/config.ts`): team names (2–10, in playing order), rounds (1–10, default 3), seconds per turn (10–300, default 60), packs, and tags (default: none, which plays every item). Games extend it with their own settings. Shown on one shared setup screen (`src/app/setup/`), which offers turn lengths in 15-second steps and fills in the team names last used on the device. Two optional settings for Free Play ([ADR 0019](decisions/0019-free-play.md)): `solo` (exactly one player; the default hand-off and turn summary then move on by themselves, and the results show the score) and `timer: false` (no clock: `startTimer` sets no end). |
| Phases | `handoff → turn → turn_summary → results`, including the loop and the end. `turn` is the game's. A game may add phases after its turn (Charades' and Name Ten's `review`, [ADR 0007](decisions/0007-turn-review.md)) and one before it, named `beforeTurn` (Name Ten's `category`, [ADR 0014](decisions/0014-a-phase-before-the-turn.md)). An optional `round_summary` is added when a game needs it. |
| Context | `TeamTurnsContext`: `config` (the settings), `scores`, `current` (whose turn), `round`, `turnEndsAt`, `pool`, `item` (the card on screen), and `turn` (the game's record of the current turn) |
| Item pool | The chosen packs' items, each item once (an item in two packs is kept from the first pack chosen), filtered to the chosen tags if any. Drawn in a shuffled order without repeats. When every item has been drawn, they're shuffled back in and drawing continues, with the item just shown placed last. |
| Guards/actions | `turnsRemaining`; `resetTurn` (fresh turn record), `startTimer` (the turn ends `seconds` from now; a phase before the turn must run it on its way into `turn`), `drawItem`, `bankPoints` (adds the turn's points to the team's score), `advanceTeam`. A game's phases may use them, usually `drawItem`. |
| Choice turn | For multiple-choice games, a whole turn in `src/sdk/formats/team-turns/choice/` ([ADR 0017](decisions/0017-a-shared-choice-turn-and-this-or-that.md)): settings with the game's defaults (`choiceConfig`), the machine (`choiceTurns`), the turn view (`choiceTurnView`) and the settings view. A question's fields are `choiceFields` in `src/sdk/content/choices.ts`. Trivia Night uses it. |
| Views | Default views for `handoff`, `turn_summary` and `results` in `src/sdk/formats/team-turns/views/` (a game may replace any of them). The turn summary is read-only, with every team's score so far ([ADR 0013](decisions/0013-fit-the-screen-and-standings.md)); mis-taps are fixed before it, in a game's review. |

**team-turns: how a game plugs in** ([ADR 0004](decisions/0004-team-turns-builder.md)). A game passes its turn to `teamTurns` (`src/sdk/formats/team-turns/teamTurns.ts`), which returns the whole machine:

```ts
export const machine = teamTurns<CharadesItem, CharadesTurn, CharadesEvent>()({
  newTurn: () => ({ got: [], skipped: [] }),   // the game's record of one turn, fresh each turn
  points: (turn) => turn.got.length,           // what a turn's record is worth
  phases: {
    turn: {
      interaction: "flash_card",
      on: {
        got:     { actions: ["markGot", "drawItem"] },
        skip:    { actions: ["markSkipped", "drawItem"] },
        time_up: { to: "turn_summary" },
      },
    },
  },
  guards:  {},
  actions: { markGot: …, markSkipped: … },
});
```

- The game lists only its own events; `teamTurns` adds `start`, `time_up` and `next`.
- `phases` must include `turn`, which `handoff` starts. A game may add phases (Trivia Night's `reveal`). Its transitions go only to its own phases or to `turn_summary`; a game phase can't be final.
- The game handles `time_up` in its turn, because what running out of time means depends on the game.
- `onStart` (optional) lists game actions to run when a turn starts, right after the format draws its first item: the only point where a game can react to that draw (Charades picks the card's mode).
- **Points come from the turn record and the settings.** The format adds `points(turn, config)` to the team's score when players leave `turn_summary`. A game that lets players fix mis-taps does it in its own phase before the summary, so corrections change the score (Charades' review, [ADR 0007](decisions/0007-turn-review.md)).
- A phase, guard or action with the same name as one of the format's is a type error.
- The game's items come from `choosePoolItems(packs, config, itemKey)` (`pool.ts`), run once when a game starts; the machine is started with `{ config, items }`, and refuses to start with no items.

**team-turns: what each game fills in**

| | Charades | Name Ten | Trivia Night |
|---|---|---|---|
| Turn interaction | FlashCard | PromptCard (a board of answers) | MultipleChoice |
| Items per turn | Many, until time runs out | One category | A set number (default 1), or many until time runs out |
| Events | `got`, `skip`; in review `toggle`, `done` | Before the turn `play`, `skip`; `toggle`, `lock_in`; in review `toggle`, `done` | `answer(index)`; on the result `continue` |
| Scoring | Points per result by mode (default: describe 2, act and sing 3, skip −1), never below 0 per turn | 1 per answer on the board got | Points per right answer (1–5, default 1); a wrong answer costs nothing |
| Extra config | Mode (Describe or Mix it up), points per result | Answers on the board (10–15) | Mode (questions or against the clock), questions a turn (1–10), points, option order (shuffled or A to Z); a 30-second turn by default |
| Extra phases | `review` ([ADR 0007](decisions/0007-turn-review.md)) | `category` before the turn ([ADR 0014](decisions/0014-a-phase-before-the-turn.md)); `review`; its own handoff to a judge ([ADR 0012](decisions/0012-name-ten.md)) | `reveal`, the result after each pick ([ADR 0015](decisions/0015-trivia-night.md)) |

**A proposed game that fits no existing format is deferred**, not shoehorned. Open an issue describing it, and it becomes the evidence for the next format.

## 8. v1 games

These six are the whole v1 scope, built in this order. Masculin ou féminin ? is a Trivia Night variant ([ADR 0018](decisions/0018-variants.md)):

| # | Game | Format | Content item | Turn interaction | Notes |
|---|---|---|---|---|---|
| 1 | Charades | team-turns | `{ text, tags[], modes[] }` | FlashCard | Modes: describe / act / sing |
| 2 | Name Ten | team-turns | `{ category, answers[], tags[] }` | PromptCard | A judge from another team holds the phone |
| 3 | Trivia Night | team-turns | `{ question, subtitle?, options[], answer, tags[] }` | MultipleChoice | One question a turn, a set number, or against the clock. Steals (a missed question passing to the next team) need a format extension |
| 4 | Pairs | team-turns | `{ front, back, tags[] }` | FlipCard, PickCard | Flip cards, match-up or odd-one-out, a setting a variant picks ([ADR 0020](decisions/0020-pairs.md)). Two-way packs (a word and its partner) or one-way (a word and its group) |
| 5 | Fill In The Blank | team-turns | `{ prompt, subtitle?, answer, accept[]?, options[]?, tags[] }` | MultipleChoice, FlipCard, TypedAnswer | Each question asked one of the ways chosen, mixed; only items with options as multiple choice ([ADR 0026](decisions/0026-fill-in-the-blank.md)). Typed answers can be almost ([ADR 0025](decisions/0025-typed-answers.md)) |
| 6 | Mafia | host-led | roles + theme skins | SecretReveal, Vote | Needs the host-led format first |

Out of scope for v1: multiplayer or multi-device play; accounts, backends or any collection of personal data; image or media content.

## 9. Repo layout

```
src/
  app/                 app shell: routing (App.tsx), library pages: home, Browse, Custom game (library/), setup screen (setup/), game screen (play/), persistence
    registry/          the list of games and their pictures; the only part of app/ that reads games/
  sdk/                 defineGame and useGameSession (game/), machine runner (machine/), Rng, content packs and the categories list (content/), formats with their default views (formats/<format>/)
    interactions/      shared phase primitives (§6)
    feedback/          sound names and useFeedback (§6, ADR 0022)
  ui/                  low-level components (button, dialog, …). Only what's used.
  games/
    <id>/
      index.ts         the single defineGame export
      machine.ts       phase graph + guards + actions
      machine.test.ts  required; a game on a shared turn (the choice turn) plays a full game on its own content
      schema.ts        itemSchema + itemKey (§10); imports zod and sdk/ only
      config.ts        the game's settings schema, if it has settings of its own (§7)
      views/           phase views, and the settings view (ADR 0008)
      content/*.json   content packs
      variants/*.json  variants: the ways to play it, listed in Browse (ADR 0018)
      images/          optional pictures for its cards: game.webp, <variant-id>.webp (ADR 0021)
      rules.md         player-facing rules
      README.md        for contributors: what the game is, content guidelines
  themes/*.json        visual themes (§11)
public/sounds/         the sound effects, one MP3 (or WAV) per name in soundNames, and their credits (ADR 0022)
schemas/               JSON Schemas generated from the zod schemas (§10)
scripts/               validate-content, generate JSON Schemas
docs/decisions/        decision records
.github/               CI, PR template, issue templates, CODEOWNERS
```

**Boundaries** (enforced by `pnpm lint`; anything not listed is an error):

| Folder | May import from |
|---|---|
| `games/<id>/` | its own folder, `sdk/`, `ui/`. A game never imports another game. |
| `games/<id>/schema.ts` | `sdk/` and zod only. Scripts load it on its own, so it never imports the rest of its game or React. |
| `sdk/` | `sdk/`, `ui/`. Never `games/` or `app/`. |
| `ui/` | `ui/` only. |
| `app/` | `app/`, `app/registry/`, `sdk/`, `ui/`. Never a game directly. |
| `app/registry/` | `games/`, `sdk/`. |
| `themes/` | Nothing: theme files are data (JSON). The app loads them; the SDK checks them. |
| `scripts/` (outside `src/`) | `scripts/`, `sdk/`, and `games/<id>/schema.ts`. Never a game's other files or `app/`. |

Packages from npm (React, zod, …) are allowed everywhere, except React in `schema.ts`.

## 10. Content packs

One file per pack: `src/games/<id>/content/<pack-id>.json`.

```json
{
  "$schema": "../../../../schemas/charades.pack.schema.json",
  "id": "anime",
  "name": "Anime",
  "description": "Characters, places and moves from popular anime.",
  "language": "en",
  "maturity": "everyone",
  "contributors": ["github-handle"],
  "items": [
    { "text": "Goku", "tags": ["character"], "modes": ["describe"] }
  ]
}
```

**Pack fields** are the same for every game; `items` follow the game's `itemSchema`. Decided in [ADR 0003](decisions/0003-content-packs.md).

| Field | Rule |
|---|---|
| `$schema` | Optional. If present, `../../../../schemas/<game>.pack.schema.json`, so editors can help (see below). |
| `id` | kebab-case, and equal to the file name: `anime.json` has `"id": "anime"`. This also keeps ids unique within a game. |
| `name`, `description` | Not blank. Shown to players. |
| `language` | The language players read the pack in, as a code: `en`, `en-NG`, `pt-BR`, `yo`, `zh-Hans`. |
| `maturity` | `everyone`, `teen` or `adult`. The library filters by it. |
| `contributors` | At least one GitHub username, without `@`. |
| `items` | At least one. |

- **Unknown fields are errors**, in packs and (for v1 games) in items, so a misspelled field name is reported instead of ignored. This is about field names only; item text can be in any language or script.
- **Item tags** use the SDK's `Tag` format (kebab-case: `snack`, `tv-show`), the same in every game.

**What each game provides.** A game's `schema.ts` exports `itemSchema` (the zod schema for one item) and `itemKey`, a function from an item to the text that identifies it (`(item) => item.text` for Charades). It imports only zod and `sdk/`, because scripts load it on its own (§9).

**Duplicates.** Two items are the same when their keys match, ignoring case and extra spaces, and treating the two ways of typing an accented letter as one. Accents themselves count: `ọkọ` and `oko` are different items.

- The same item twice **in one pack** is an error.
- The same item **in two packs** is fine. If players pick both, the game uses it once, from the pack listed first.

**Checks.** `checkPack` in `sdk/content/` is the one definition of a valid pack: the schema, then `id` against the file name, then duplicates.

- The app loads a game's packs with `loadPacks`, which uses `checkPack` and throws if any pack has problems.
- `pnpm validate-content` (a required CI check, §12) also checks each file is valid JSON and that its `$schema` path is right, then uses `checkPack`. It lists every problem in plain words with the item it's in, e.g. `items.3 ("Goku"): "text" is missing`.

**JSON Schemas for editors** are **generated** from the zod schemas into `schemas/<game>.pack.schema.json` with `pnpm generate-schemas`, so editors autocomplete, explain fields on hover and underline mistakes while you type, and so a future content editor can render forms from them. They are committed; a test fails if they are out of date. A few rules only run in CI because JSON Schema can't express them: text made only of spaces, `id` matching the file name, and duplicates.

**Policy and licence.**

- Content policy: no private individuals, no hate content. Text only in v1, no images or media.
- Content packs are licensed CC BY 4.0.

**Content editor (planned):** a git-backed editor on top of these same files, so non-coders can review and edit content in a form while every change is still a reviewed pull request. The pack format must keep this possible: flat JSON, one pack per file, schema-described.

## 11. Themes

`src/themes/<id>.json` holds design tokens only (colors, fonts, radius, motion). Each theme is **light or dark**, never both: picking a theme picks exactly what players see, whatever the phone's dark-mode setting ([ADR 0010](decisions/0010-theme-files.md)). The app writes the chosen theme's tokens as CSS variables on `<html>`; components use variables, never raw colors. Five themes ship: Sunrise (light), Sunset (dark), Sticky Notes (light), Space Travel (dark) and Chalkboard (dark). A first visit opens on Sunrise or Sunset by the phone's dark-mode setting; after that the theme changes only when a player picks one.

**Contrast** ([ADR 0010](decisions/0010-theme-files.md)): `pnpm validate-content` checks every pair of colors the app draws text in (the list is `contrastPairs` in `src/sdk/theme/contrast.ts`) against WCAG 2.2 level AA: at least 4.5 : 1 for text, 3 : 1 for large text, the focus outline and the outlines of buttons and text fields. A component that starts drawing a new pair adds it to the list. A theme with a `gradient` also has its page text checked on each end of the gradient.

**The tokens:**

| Token | Used for |
|---|---|
| `background`, `foreground` | The page, and text on it |
| `card`, `card-foreground` | Raised surfaces such as the item card |
| `primary`, `primary-foreground` | The main action on a screen |
| `secondary`, `secondary-foreground` | Other actions |
| `muted`, `muted-foreground` | Quiet backgrounds, secondary text |
| `success`, `warning`, `destructive` (each with `-foreground`) | Got it, time running out, skip or quit |
| `border`, `input`, `ring` | Borders, form fields, the keyboard focus outline |
| `radius` | Corner rounding (`rounded-sm` to `rounded-xl` scale from it) |
| `fonts.body`, `fonts.heading` | The text font, and the font for headings and the word on a card (`font-heading`), each from the font list in `src/sdk/theme/fonts.ts` |
| `shadow` | `flat`, `soft` or `bold` shadows under cards (`shadow-sm`) and dialogs (`shadow-lg`) |
| `border` | `thin` (2px) or `thick` (3px) outlines. Components use `border-line`, never a fixed width like `border-2` |
| `gradient` | Optional: the page fades from one color token to another |
| `duration` | How long transitions take |

**Parts** ([ADR 0011](decisions/0011-theme-parts.md)): looks a theme picks by name, built in `src/app/theme/parts.css`. Each defaults to the plain look.

| Part | Options | Applies to |
|---|---|---|
| `surface` | `plain`, `paper`, `sticky-note`, `glass`, `chalkboard` | Every element with `bg-card` except text fields |
| `button` | `solid`, `chunky`, `sticker`, `glass`, `chalk` | The `Button` component, by `data-variant`; ghost buttons stay plain |
| `background` | `flat`, `lined-paper`, `dot-grid`, `chalk-dust`, `starfield` | A fixed layer behind the page |
| `decoration` | `none`, `tape`, `pushpin`, `planets`, `chalk-smudge` | Elements marked `data-feature`: the flash card and dialogs |
| `icons` | `thin`, `regular`, `bold` | Every icon's line weight |

Parts only paint: a test fails on any parts CSS that changes size, spacing or position, on decorations that could take space or taps, and on animation in a rule that doesn't start with `[data-motion='on']`, the app's Animations switch ([ADR 0022](decisions/0022-feedback.md)). **For components:** a card uses `bg-card` so it gets the theme's surface; a card that's the focus of a screen gets `data-feature` for decorations; buttons use `Button`.

Tailwind's built-in palette is switched off, so classes like `bg-red-500` produce nothing; a test fails if any file uses one. A theme pull request is one JSON file. **Fonts** come from a list of system fonts and open-licensed (OFL) fonts bundled from npm; a font downloads only when text on the page uses it. Adding a font to the list is a code change. Game-specific skins (e.g. Mafia's werewolf names) are **content**, not themes.

## 12. Engineering rules

**Checks on every pull request (all required):** typecheck · lint · test · validate-content · build. The pull request template's checklist names the same checks; a pull request that adds or changes a check updates the template too.

- `main` is protected. All changes via pull request. Pull requests are squash-merged by default. A pull request whose commits are each meaningful on their own and follow Conventional Commits (such as a tutorial chapter, one commit per step) is merged with a merge commit instead, which keeps its commits and their IDs and marks where the pull request begins and ends. Rebase merging is not used: it rewrites every commit with a new ID.
- [Conventional Commits](https://www.conventionalcommits.org/) (`feat(charades): …`, `content(charades): …`, `fix(sdk): …`).
- TypeScript `strict`. No `any` without a comment explaining why.
- Every machine has a test that plays a full game from the initial phase to a final phase with a fixed seed, a test that `validateMachine(machine)` returns no problems, and tests for each guard and action.
- A new runtime dependency must be justified in the pull request description. Prefer none.
- Changes to `sdk/` or the content pack format need a decision record in `docs/decisions/`.
- Mobile-first: works one-handed on a 360px-wide phone, tap targets ≥ 44px, animates only with the Animations switch on (`motion-safe:`; on a first visit it follows the phone's reduced-motion setting, ADR 0022), readable at arm's length.
- No `TODO` without a linked issue.
- No secrets. The site is fully static and needs no environment variables to build or run. Never commit `.env*` files.

## 13. Definition of Done (per game)

- [ ] Fits an existing format, or is explicitly deferred
- [ ] `defineGame` export with meta, content, config schema (defaults included), rules, variants, machine, views
- [ ] At least one variant in `variants/`, so the game is in Browse
- [ ] Guards and actions are deterministic; full-playthrough test, `validateMachine` test, and per-guard and per-action tests
- [ ] At least one content pack passing validation
- [ ] Views use interaction primitives (custom UI justified)
- [ ] Works through setup → turns → results on a phone, including resume after refresh
- [ ] Looks right under every shipped theme
- [ ] `README.md` for the game: rules summary, content guidelines, how to add a pack
