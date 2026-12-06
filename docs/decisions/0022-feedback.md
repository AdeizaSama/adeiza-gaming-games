# 0022. Feedback: sound, motion and celebration

- **Status:** Accepted
- **Date:** 2026-11-22

## Context

A right answer and a wrong one look different (green, red), but nothing else happens. In a noisy room, with the phone held at arm's length or passed around, players miss it. Party games usually answer a tap with a sound, a small movement, and a celebration at the end.

Three things make this harder than adding sounds to buttons:

- **Resume** (ADR 0006): a saved game reopens showing what was on screen, a picked answer included. Feedback tied to "a result is showing" would replay on every refresh.
- **Players who don't want motion**: phones have a reduced-motion setting, and today every animation follows it. Some players want to switch animations off in the app without changing their phone.
- **Boundaries** (standard §9): the shared primitives in the SDK must work in any game, in tests, and never read the device's storage; the app owns settings.

## Decision

### Feedback comes from taps

A primitive plays a sound (and, on phones that can, a short buzz) **when it's tapped**, in the tap's handler, not when the result appears. Reopening a saved game shows the result silently.

| Where | Tap | Sound | Motion |
|---|---|---|---|
| `MultipleChoice` | an option | `correct` or `wrong` | the pick pops (right) or shakes (wrong) |
| `PickCard` | a tile; Check | `tap`; `correct` if every pick is right, else `wrong` | wrong picks shake |
| `FlipCard` | Show the answer; Knew it; Not yet | `flip`; `correct`; `skip` | the card turns |
| `FlashCard` | Got it; Skip | `correct`; `skip` | |
| `Handoff` | Start | `turn-start` | the name pops in |
| `Summary` | Next | `round-end` as it appears (once); `tap` on Next | |

Two come from the clock, not a tap: `Countdown` ticks each second from the warning (10 seconds by default) and plays `time-up` at zero. And the results celebrate when they appear: `fanfare` and confetti. A refresh on the results screen celebrates again; we accept that.

Haptics: `correct` is one short buzz, `wrong` two. They follow the Sound switch: one switch for "the phone reacts".

### The SDK asks; the app answers

`src/sdk/feedback/` defines the sound names and a React context:

```ts
const { play, celebrate } = useFeedback()
play('correct')
```

With no provider, both do nothing: tests and games are silent unless they ask otherwise. The app provides the real ones: a Web Audio player for `public/sounds/<name>.mp3` (or, with no MP3, `<name>.wav`, so a sound can be tried before it's compressed), haptics, confetti (`canvas-confetti`, loaded only when the results first celebrate), and the player's settings. The SDK never reads storage.

**Web Audio, not `<audio>`:** an `<audio>` element on a phone starts late enough that a tap and its sound feel apart. Web Audio plays a decoded sound at once. Each file is fetched and decoded the first time it's needed; a file that's missing or isn't audio (the host answers a missing file with the app's page) is silent, not an error.

### Two switches, and a volume

- **Sound**, a button on every page, play included. It opens a picker: Off, Low, Medium or High (20%, 40% and 60% of each file's own loudness; buzzes don't change). On, at Medium, by default: a party game in silence feels broken, and the choice is never more than two taps away. Its icon shows the level; picking one plays a chime at it.
- **Animations**, in the Theme dialog. On a first visit it follows the phone's reduced-motion setting; after that, the player's choice.

The app writes the choice on `<html>` as `data-motion="on"` or `"off"` (and `index.html` puts it back before the first paint, like the theme). Tailwind's `motion-safe:` and `motion-reduce:` variants read that attribute instead of the phone's setting, and theme parts' animations (the starfield) sit under `[data-motion='on']` instead of `@media (prefers-reduced-motion: no-preference)`. The theme parts check (ADR 0011) moves to the new rule.

**Rejected:** a third switch for haptics (one more thing to explain for little gain), and sounds in theme files (a theme is a look; sounds are the same in every theme for now).

## Consequences

- **Easier:** every game gets feedback from the primitives it already uses. A game's own view can call `useFeedback()` too.
- **Harder:** primitives now have a side effect on tap; their tests provide a spy to check it.
- **Content:** sound files are content, CC0 or CC BY, credited in `public/sounds/CREDITS.md`. Until they're added, the app is silent.
- **SDK change:** `src/sdk/feedback/` and the primitives' taps.
