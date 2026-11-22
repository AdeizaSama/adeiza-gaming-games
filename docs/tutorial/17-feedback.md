# 17 — Feedback: sound, motion and celebration

**Goal of this chapter:** the phone reacts. A chime for a right answer and a buzz for a wrong one, a shake, a card that turns, a ticking clock, and confetti with a fanfare at the end. A Sound button on every page, and an Animations switch in the Theme dialog.

**Branch:** `chapter/17-feedback`

**Where this fits.** Chapter 16 made the library look finished; this one makes playing feel alive. The sounds themselves are files to add: the code names them, and the app stays silent until they're there.

---

## Step 1: Deciding where feedback comes from

**What:** [ADR 0022](../decisions/0022-feedback.md). No code yet.

| Decision | Why |
|---|---|
| Sounds play on taps, not when a result appears | A reopened game shows its last result; it mustn't buzz again |
| The SDK asks (`useFeedback`), the app answers | Primitives work in any game and in tests, and never read storage |
| Web Audio, files fetched once, silent when missing | `<audio>` lags on phones; a missing file mustn't break a game |
| Sound on by default, a button on every page | A party game in silence feels broken |
| Animations switch writes `data-motion` on `<html>` | A page can't change the phone's reduced-motion setting, but CSS can read an attribute |
| Haptics follow the Sound switch | One switch for "the phone reacts" |

### How to verify

Read the ADR.
