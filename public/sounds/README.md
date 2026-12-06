# Sounds

The app's sound effects (ADR 0022). The code asks for each by name (`soundNames` in `src/sdk/feedback/feedback.tsx`) and plays `public/sounds/<name>.mp3`, or `<name>.wav` if there's no MP3. A file that isn't here is silent: the app works without any of them.

| File | When it plays | Length | What to look for |
|---|---|---|---|
| `tap.mp3` | A tile picked, an answer ticked off, Next on a summary | under 0.1 s | A soft click or tick, not a beep |
| `correct.mp3` | A right answer, Got it, Knew it, an answer ticked on | about 0.4 s | A bright chime, one or two rising notes |
| `wrong.mp3` | A wrong answer | about 0.4 s | A low thud or soft buzz: clear, but not harsh |
| `skip.mp3` | Skip, Not yet | about 0.3 s | A short whoosh |
| `flip.mp3` | A card turned over | about 0.3 s | A card or paper swish |
| `tick.mp3` | Each of the last 10 seconds of a turn | under 0.1 s | A clock tick, quieter than the rest |
| `time-up.mp3` | Time ran out | about 1 s | A buzzer, bell or horn |
| `turn-start.mp3` | Start on the hand-off: a team's turn begins | about 0.5 s | A rising swoosh or a short "go" sting |
| `round-end.mp3` | A turn's summary appears | about 1 s | A short sting, two or three notes going down |
| `fanfare.mp3` | The results | 2–3 s | A trumpet fanfare or a cheering jingle |

## Adding one

- **Format:** MP3, mono, 96–128 kbps, 44.1 kHz. Trim silence from the start, or the sound lags behind the tap. A WAV with the same name works while you try sounds out, but it's about ten times bigger: every player downloads all ten sounds on their first tap, so convert it to MP3 before it ships (`ffmpeg -i correct.wav -ac 1 -b:a 112k correct.mp3`). If both are there, the MP3 plays.
- **Loudness:** close to the others. Tap and tick quieter, fanfare a little louder.
- **License:** CC0, or CC BY with credit. Add a line to `CREDITS.md` here: the file, where it's from, its license and its author.
- **Where to look:** Kenney.nl's audio packs (CC0), Pixabay sound effects, Freesound.org with the license filter set to Creative Commons 0.

The name is the file name: `correct.mp3` (or `correct.wav`), not `Correct.MP3` or `correct-chime.mp3`. A new kind of sound is code (a name in `soundNames`, and a primitive that asks for it).
