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

---

## Step 2: An Animations setting the page can read

**What:**

- `src/app/settings/deviceSetting.ts`: `deviceSetting(key, starting)`, a switch remembered on this device as `on` or `off`, that tells every listener when it changes (React components read it with `use()`). `motion` is the first: on a first visit, what the phone's reduced-motion setting says.
- `applyMotion` writes it on `<html>` as `data-motion`. `main.tsx` applies it at start and on every change; `index.html` does it before the first paint, like the theme.
- `src/app/index.css`: Tailwind's `motion-safe:` and `motion-reduce:` redefined with `@custom-variant` to read `data-motion` instead of the phone's setting. Every existing `motion-safe:animate-pulse` and `motion-reduce:transition-none` follows the switch without changing.
- `src/app/theme/parts.css`: the starfield drifts under `[data-motion='on'][data-background='starfield']` instead of inside `@media (prefers-reduced-motion: no-preference)`. The theme parts check (`paintOnly.ts`) now asks for that.

**Why an attribute:** a web page can read the phone's reduced-motion setting but can't change it. CSS can read an attribute the page sets, so the attribute becomes the one place both the phone's setting and the player's choice end up.

### How to verify

`pnpm test src/app/settings src/app/theme`. Run `pnpm build` and search the CSS in `dist/assets/` for `prefers-reduced-motion`: there's none; `data-motion=on` is there instead.

---

## Step 3: The Animations switch

**What:** `src/app/theme/ThemePicker.tsx`: under the themes, an Animations switch ("Shakes, confetti and moving backgrounds."). A checkbox with `role="switch"`, so a screen reader says on or off. It reads `motion.use()` and sets `motion.set()`; `main.tsx` is already listening and changes `data-motion`.

**Why in the Theme dialog:** how the app looks and how it moves are one decision for most players, and the dialog is already where it's made.

### How to verify

`pnpm test src/app/theme/picker.test.tsx`. Run `pnpm dev`, pick Space Travel, open Theme and switch Animations off: the stars stop drifting behind the dialog.

---

## Step 4: How the SDK asks for feedback

**What:** `src/sdk/feedback/feedback.tsx`:

- `soundNames`: the ten sounds a primitive can ask for (tap, correct, wrong, skip, flip, tick, time-up, turn-start, round-end, fanfare). Each is a file the app will look for.
- `useFeedback()` gives `play(name)` and `celebrate()`. With no `FeedbackProvider` around, both do nothing.

**Why a context:** primitives live in the SDK, which can't read storage or know about the app's switches (standard §9). A context lets a primitive say "this was right" and leaves what that sounds like to whoever is listening. Tests and games get silence for free; a test that wants to check a sound gives its own provider with a spy.

### How to verify

`pnpm test src/sdk/feedback`.

---

## Step 5: Sound, and a button for it on every page

**What:**

- `src/app/feedback/soundPlayer.ts`: plays `public/sounds/<name>.mp3` with Web Audio. Nothing loads until the first sound (phones only start audio from a tap); then every sound is fetched and decoded once. A missing file, or one that isn't audio, is remembered as silent.
- `src/app/feedback/appFeedback.ts`: what a primitive's `play` and `celebrate` do in the app. With Sound on, the sound, and a short buzz for `correct`, `wrong` and `time-up` (phones that can vibrate; not iPhones). With Animations on, confetti (next step).
- `sound` in `src/app/settings/deviceSetting.ts`: on by default.
- `App.tsx` wraps every page in `FeedbackProvider` with the app's feedback.
- `src/app/feedback/SoundToggle.tsx`: the Sound button, on the home page (beside Theme), Browse, Custom game, setup, rules, the play screen (beside Quit, and on the results) and Page not found.

**Why the host's missing file matters:** `vercel.json` sends every address that isn't a file to `index.html`, so `/sounds/correct.mp3` before it exists answers with the app's page and a success code. Checking the response isn't enough; decoding it fails, and that failure is what makes it silent.

**Found on the way:** the pictures commit renamed two variants (Charades: Back to School, Name Ten: Back To School) and four tests still looked for the old names, so `main` was failing. Fixed in its own commit before this step; later, Name Ten's became "Back to School" too, to match.

### How to verify

`pnpm test src/app/feedback`. Run `pnpm dev`: every page has the speaker button; on a phone, tap it on the play screen and it stays off on every other page.

---

## Step 6: The animations, and confetti

**What:**

- `src/app/index.css`: four keyframes, each a Tailwind `animate-…` utility: `shake` (a wrong pick, side to side), `pop` (a right pick, a small bounce), `flip-in` (a card turning to show its back), `pop-in` (a name growing in). Components use them as `motion-safe:animate-shake`, so they follow the Animations switch.
- `src/app/feedback/confetti.ts`: two bursts from the bottom corners, with `canvas-confetti` (ISC license, 4.2 KB gzip). Imported with `import()` the first time it's needed, so Vite puts it in a file of its own that only the results screen loads. The app's `celebrate` now calls it, with Animations on.

**Why only transform and opacity:** a phone can animate those on its graphics chip without working out the page's layout again, so they stay smooth on a cheap phone. A test reads `index.css` and fails on any keyframe that moves something else.

### How to verify

`pnpm test src/app/feedback/animations.test.ts`. `pnpm build` lists a `confetti.module-….js` of its own.

---

## Step 7: The primitives answer back

**What:** the shared primitives ask for feedback with `useFeedback()`, in their tap handlers:

| Primitive | Sound | Motion |
|---|---|---|
| `MultipleChoice` | `correct` or `wrong` on the pick | the pick bounces or shakes |
| `PickCard` | `tap` on a tile; on Check, `correct` if every pick is right, else `wrong` | after Check, right picks bounce and wrong ones shake |
| `FlipCard` | `flip`; `correct` for Knew it; `skip` for Not yet | the card turns over |
| `FlashCard` | `correct` for Got it; `skip` for Skip | each new word grows in |
| `Handoff` | `turn-start` on Start | the team's name grows in |
| `Summary` | `round-end` as it appears; `tap` on Next | |
| `Countdown` | `tick` each second from the warning; `time-up` at zero | (its pulse, already there) |

`src/sdk/interactions/useOnce.ts` runs something once when a screen first shows, even in React's development mode, which shows each component twice to check it. The summary's sting uses it; the results' fanfare will too.

The Countdown's own `navigator.vibrate(300)` is gone: the app's feedback buzzes for `time-up`, and only with Sound on.

**Why the tap and not the result:** `MultipleChoice` shows its result from `picked`, which the machine keeps. Play the sound when `picked` is set, and every refresh replays the last answer's buzz. In the tap handler, it plays once, when the player answers. The Countdown works the same way: a turn already over when the timer appears (a game reopened later) ends in silence.

### How to verify

`pnpm test src/sdk/interactions/feedback.test.tsx`. Move `play(...)` in `MultipleChoice` into the render, and the "after a refresh" test fails.

---

## Step 8: The board, the review and the results

**What:**

- `PromptCard` (Name Ten's board): an answer ticked on chimes `correct` and bounces; ticked off, a `tap`.
- `Review` (Charades and Name Ten): changing a card's result clicks.
- The format's `ResultsView`: a `fanfare` and `celebrate()` as it appears, once (`useOnce`). In Free Play, confetti only for a score above 0.

Every game's own views were checked: Charades, Trivia Night and Pairs play entirely through primitives (`FlashCard`, `MultipleChoice`, `FlipCard`, `PickCard`, `Countdown`), so they have their feedback already. Their own plain buttons (Lock in, Continue, Next question) stay quiet: a click on every button would bury the sounds that mean something.

### How to verify

`pnpm test src/sdk`. Play a Free Play round of French Match-Up to the end with Animations on: confetti from both bottom corners.

---

## Step 9: The sound list, credits and docs

**What:**

- `public/sounds/README.md`: the ten files to add, when each plays, how long it should be and what to look for; the format (MP3, mono, 96–128 kbps, silence trimmed) and where to find CC0 sounds. A test fails if the table and `soundNames` disagree. `public/sounds/CREDITS.md`: an empty table for the files' sources and licenses.
- `src/games/*/images/CREDITS.md`: a line for each picture, its source, license and author still to be filled in.
- The standard's §6 (feedback: ask in the tap's handler; `motion-safe:` classes) and §9 (`sdk/feedback/`, `public/sounds/`); CONTRIBUTING's "Add a sound (no code)"; README's license section.

Files in `public/` are served as they are, at the same path: `public/sounds/correct.mp3` is `/sounds/correct.mp3`. No build step touches them, which is why the code can name them before they exist.

### How to verify

`pnpm test`. Drop any short MP3 into `public/sounds/` as `correct.mp3`, run `pnpm dev`, and answer a Trivia question right.

---

## Step 10: Sound files, and how loud

**What:**

- **The sound files**, all ten, in `public/sounds/` as WAV. `soundPlayer` tries `<name>.mp3` first, then `<name>.wav`: a sound can be tried out before it's compressed, and the smaller MP3 wins once it's there.
- **A volume.** The Sound button opens a picker: Off, Low, Medium or High. Each level is a share of the file's own loudness (20%, 40%, 60%) through a Web Audio gain node; new players start on Medium. Picking a level plays a chime at it. `storedSetting` in `src/app/settings/deviceSetting.ts` stores a choice of several values the way `deviceSetting` stores a switch (which is now built on it); `volume` is the first.

**Why the files are big for now:** WAV isn't compressed. The ten files are 2.6 MB, and every player downloads all of them on their first tap. As MP3s (mono, 112 kbps) they're about a tenth of that; converting is one ffmpeg line per file (see `public/sounds/README.md`).

**A bug caught by the tests:** the picker first read the volume only when sound was on (`sound.use() ? volume.use() : 'off'`). React needs a component to call the same hooks in the same order every time it draws, so picking Off crashed the page. Both are read every time now, then combined.

### How to verify

`pnpm test src/app/feedback src/app/settings`. Run `pnpm dev`, tap the speaker, try Low and High: the chime changes loudness.

---

## Content: the A1 lexicon in Français–anglais

**What:** `src/games/pairs/content/francais-anglais.json` grows from 190 nouns to 495 pairs: 305 from an A1 word list (nouns, verbs, linking and time words), and five meanings made fuller from it ("le bureau": office; desk). A small script merged them; the content test then checked the result.

- **Tags:** each pair has one part of speech (`nouns` 312, `verbs` 112, `linking-words` 71) and a topic: the old ones (family, food, town…) plus jobs, appearance, leisure, admin, everyday, and for verbs everyday, etre-verbs, shopping, feelings, activities, reflexive; for linking words joining, storytelling, opinions, time, small-words. On a variant's setup these are the tags players can pick.
- **Genders:** every `l'` noun now says its gender: "l'école (f)", "l'an (m) / l'année (f)". A new test checks.
- **The rule kept:** no English meaning twice. The list had one clash, "only" for both *seulement* and *ne… que*; the second is now "only (around a verb)".
- The être verbs lost their `*` (odd on a tile) and gained the `etre-verbs` tag instead.

French Flash Cards and French Match-Up play every pack item, so they now include verbs and linking words.

---

## Chapter summary

| Step | What | SDK change? |
|---|---|---|
| 1 | ADR 0022: feedback | |
| 2 | An Animations setting the page can read (`data-motion`) | |
| 3 | The Animations switch in the Theme dialog | |
| 4 | `useFeedback`: how the SDK asks | Yes: `src/sdk/feedback/` |
| 5 | Sound with Web Audio, buzzes, and a Sound button on every page | |
| 6 | Shake, pop, flip and pop-in; confetti | |
| 7 | The primitives answer taps | Yes: primitives' taps, `useOnce` |
| 8 | Name Ten's board, reviews, and the results celebrate | Yes: `PromptCard`, `Review`, `ResultsView` |
| 9 | The sound list, credits and docs | |
| 10 | Sound files (WAV, with an MP3-first fallback) and a volume picker | |

Also: one commit fixing four tests that still used the Back to School variants' old names.

**What we learned:**

- Feedback belongs to the moment something happens, not to what's on screen: a saved game redraws its last screen, and anything tied to drawing replays.
- When a setting must reach CSS and the platform's own setting can't be changed, an attribute on `<html>` is the meeting point; redefining Tailwind's variants kept every existing class working.
- A host that answers missing files with the app's page means "the file exists" can't be checked by status; decoding is the real test.

**Tests:** 547 runtime tests and 31 compile-time checks.
