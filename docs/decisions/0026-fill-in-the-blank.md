# 0026. Fill In The Blank: three ways to answer, mixed

- **Status:** Accepted
- **Date:** 2026-12-21

## Context

Language practice (the TCF exam first) needs one game that asks the same material three ways: pick the answer from
a few options, flip a card and say honestly whether you knew it, or write it. Trivia Night does the first, Pairs the
second, and nothing does the third (ADR 0025).

A variant can't combine games: it's one game's settings and content (ADR 0018). Pairs has three ways to play, but a
whole game uses one. Learners want them **mixed, question by question**, so a game is never all taps or all typing.
Switching by round wouldn't work alone: a Free Play game is one round of one turn (ADR 0019).

## Decision

### A new game, Fill In The Blank

`fill-in-the-blank`, on the team-turns format, with Free Play. Not a change to Trivia Night: its item would need new
fields and its machine new phases, and its four variants and their saved games would move with them.

### One item, three ways to ask it

```json
{
  "prompt": "Je ___ au marché tous les samedis.",
  "subtitle": "aller, présent",
  "answer": "vais",
  "accept": [],
  "options": ["vais", "va", "vas", "allons"],
  "tags": ["verbs"]
}
```

| Field | What it is |
|---|---|
| `prompt` | The sentence with its gap (three or more underscores, at most one gap), or a word to translate. 1–150 characters |
| `subtitle` | Optional. A hint under the prompt: the verb and tense, a translation. 1–100 characters |
| `answer` | What fills the gap. 1–80 characters |
| `accept` | Optional. Other answers that count as right when typed (ADR 0025) |
| `options` | Optional. 2 to 5, the answer among them (`choiceFields`' rules, ADR 0015). Without them, the item is never asked as multiple choice |
| `tags` | What it's about: players pick topics from them (ADR 0024) |

Every item can be flipped or typed; only an item with options can be multiple choice. Two items with the same prompt
are the same item.

When the prompt has a gap, the answer is shown in it once revealed: "Je **vais** au marché tous les samedis."

### A setting: which ways to ask

`kinds`: any of `choice`, `flip` and `typed`, at least one, default all three. Each question picks one at random
among the kinds chosen that its item supports. The rest are the choice turn's settings (ADR 0015, 0017): set
questions or against the clock, questions a turn, points, option order. Free Play is the choice turn's too (10, 20,
50 questions or against the clock), with the kinds shown on its tab as well.

### Scoring

A right answer is worth `points`, as in Trivia Night: a right pick, Knew it, or a typed answer judged right. Almost
and wrong are worth nothing. Flip cards are marked by the player, the other two by the game: the score is practice,
not a measure of level.

### Only items the settings can play (an SDK change)

With only multiple choice chosen, items without options can't be asked. A game may now give `content.playable(item,
settings)`, and the item list (the count on setup, and what the game is started with) keeps only the items it
accepts. `poolItems(game, settings)` in `src/sdk/game/` does both steps, and the setup screen, Start and Play again
all use it. A game without `playable` is unchanged.

Rejected: falling back to another kind when an item can't be asked the chosen way. A player who chose multiple
choice only would get typed questions.

### Phases

The format's handoff, then:

- `turn`: `answer` (an option), `flip`, `submit` (typed text) or `pass` (Show answer) go to `reveal`.
- `reveal`: `knew` or `not_yet` after a flip, `continue` after the others, deal the next question or end the turn.
- `time_up` ends the turn from either.

## Consequences

- **Easier:** a practice variant is a pack and a variant file; the three ways to answer come with the game.
- **Harder:** one more game to keep in step with the choice turn's settings. Its config reuses `choiceConfig`, so a
  change there reaches it.
- **SDK:** `content.playable` and `poolItems` (this record), `judgeTyped`, `acceptField` and `TypedAnswer`
  (ADR 0025).
