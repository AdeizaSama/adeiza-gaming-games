# Fill In The Blank

Practise a language question by question, three ways mixed: pick the answer from a few options, flip a card and say honestly whether you knew it, or write it. Alone in Free Play, or in teams.

The full rules players see are in [rules.md](rules.md), on the game's How to play screen.

## Rules in short

- **Each question is asked one way**, picked at random among the ways chosen (`kinds`: multiple choice, flip cards, write it). Only items with options can be multiple choice.
- **Multiple choice:** tap the answer. **Flip cards:** flip, then Knew it or Not yet. **Write it:** type the answer and Check, or Show answer.
- **Written answers** ignore capitals, extra spaces, curly apostrophes and a final full stop. Accents count. An answer whose only mistake is its accents, or one slip (a letter added, dropped, changed, or two swapped) in a word of four letters or more, is **almost**: it scores nothing, and says what to check ([ADR 0025](../../../docs/decisions/0025-typed-answers.md)).
- **Points:** the `points` setting (default 1) for each right pick, Knew it, or right written answer.
- A turn is five questions (a setting, 1 to 10 in teams), or as many as fit against the clock. Free Play is 10, 20 or 50 questions, or against the clock.
- **Variants:** TCF Practice (the TCF pack), with Free Play and six topics.
- Settings players can open in a variant: `rounds`, `seconds`, `mode`, `questions`, `points`, `order`, `kinds`.

## Content guidelines

Packs are in [content/](content/), one JSON file each. [CONTRIBUTING.md](../../../CONTRIBUTING.md#1-add-or-improve-content-no-code) explains how to add or change one.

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

- **`prompt`:** a sentence with one gap, three or more underscores (`___`), or a word or phrase to answer ("the school"). At most 150 characters. Two items with the same prompt are the same item.
- **`subtitle`** (optional): the hint that makes the answer one answer: the verb and tense ("aller, présent"), the choice ("le, la, l' ou les ?"), or what to do ("In French, with its article"). Without it, "Je ___ au marché" could be vais, suis allé, irai…
- **`answer`:** what fills the gap, exactly as it should be written, accents included. When it's shown, it's put in the gap.
- **`accept`** (optional): other answers that are just as right when written, e.g. `["la grand mère"]` for "la grand-mère". Don't list capitals, spacing or final punctuation: those are ignored already. Don't list an answer that's only nearly right: the game calls those almost by itself.
- **`options`** (optional): 2 to 5 to pick from, the answer among them, written the same way. Make the wrong ones mistakes learners really make ("faisez" for "faites"). None of them may be in `accept`. Leave options out when there are no good wrong answers: the item is then only flipped or written.
- **Make it hard enough to learn from.** A wrong option should be a mistake a learner really makes (`a né` for `est née`, `aie` for `ait`, `une infirmière` after `Elle est`), not a word nobody would pick. Leave out what's too easy to need practice.
- **`tags`:** give each item one topic tag (in the TCF pack: `environnement`, `passe-compose`, `subjonctif`, `participe-present`, `connecteurs`, `metiers`), and make the variant's topics from them, so players can pick what to practise. A test checks the TCF pack.

## Files

| File | What it is |
|---|---|
| `index.ts` | The game's definition: meta, content (with `playable`), settings, Free Play, rules, variants, machine and views |
| `schema.ts` | What a content item is: a prompt, its answer, other answers, options and tags |
| `config.ts` | The settings: the choice turn's (mode, questions, points, option order), plus the ways to answer |
| `machine.ts` | Picking how each question is asked, picks, flips, judging written answers, and scoring |
| `rules.md` | How to play, for players |
| `views/` | The question (each way to ask), the settings and Free Play's on setup |
| `variants/` | The ways to play it, listed in Browse, one JSON file each |
| `content/` | The packs |
