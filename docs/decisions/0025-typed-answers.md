# 0025. Typed answers

- **Status:** Accepted
- **Date:** 2026-12-21

## Context

Every way to answer so far is a tap: an option (`MultipleChoice`), a tile (`PickCard`), or an honest Knew it
(`FlipCard`). Learners also need to **write** the answer: spelling, accents and agreement are what a French exam
marks, and a tap can't test them.

A typed answer has to be compared with the right one, and what a player types on a phone is never exactly what a
content file says: a capital from the keyboard, a space at the end, a curly apostrophe (iPhones type `’` where a pack
has `'`), a French keyboard's non-breaking space before `?`. A player who wrote the right word must not be told it's
wrong.

And some wrong answers are nearly right: "ecole" for "école", "aprendre" for "apprendre". Telling a learner "wrong"
for those hides what they got right.

## Decision

### `judgeTyped`: right, almost or wrong

`src/sdk/content/typed.ts` compares what was typed with the answer and any other answers a content item accepts:

```ts
judgeTyped('L’ecole', ["l'école"]) // { verdict: 'almost', reason: 'accents' }
```

1. **Both sides are tidied first:** Unicode NFC, curly apostrophes and quotes made straight, every kind of space made
   a plain one, spaces at the ends and repeated spaces dropped, a final `.`, `!`, `?` or `…` dropped, and capitals
   ignored. None of these is a mistake a learner made.
2. **Right:** the tidied text is one of the tidied answers.
3. **Almost, accents:** it's one of them once accents are taken off both (é, è, ê and e are the same; ç and c; œ and
   oe). Any length: "a" for "à" is almost.
4. **Almost, spelling:** once accents are off, it's one letter away from one of them: one letter added, dropped,
   changed, or two side by side swapped. Only for answers of at least four letters: "le" for "la" is a different
   word, not a slip.
5. **Wrong:** anything else, including an empty answer.

Almost is worth **no points**. It changes what the player is told, not the score: "Almost: check the accents" or
"Almost: check the spelling", with the answer. Points for almost were rejected: the game is practice for an exam that
gives none.

Articles aren't dropped by themselves. If "chat" should count for "le chat", the item lists it as another answer.

### `accept`: the other right answers

A content helper, `acceptField`, for a game's item schema: up to 10 other answers, each 1–80 characters, none
repeated and none the same as the answer (compared tidied, as `judgeTyped` does). A test checks it.

### `TypedAnswer`: a prompt and a box to write in

A new SDK primitive (`src/sdk/interactions/TypedAnswer.tsx`): the prompt on a card, a text box under it, **Check**
and **Show answer** (for a player who doesn't know: it counts as wrong). After Check, the box locks, and the card
says Right!, Almost (with the reason) or Not quite, and the answer.

- **It sits at the top of the screen**, not spread over it: on a phone the keyboard covers the bottom half, and the
  box and its buttons must stay above it.
- The box turns off autocorrect, autocomplete and spell check: the phone mustn't fix a mistake the player made, or
  put in one they didn't.
- Enter checks, as Check does.
- Sound and motion as `MultipleChoice` (ADR 0022): `correct` and a bounce when right; `wrong` and a shake when almost
  or wrong.

The primitive only shows a verdict; the machine works it out and keeps it, so a refresh shows the same result.

## Consequences

- **Easier:** any game can ask for a written answer and judge it the same way: Fill In The Blank first, Trivia Night
  later if it wants a "type it" mode.
- **Harder:** what counts as one letter away is a rule players will argue with. It's in one function with its tests,
  so a change is one place.
- The standard's primitives (§6) list `TypedAnswer`.
