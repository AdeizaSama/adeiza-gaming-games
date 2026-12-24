# Ku Zo Wasa

**Party games for one phone.** Play at **[kuzowasa.com](https://www.kuzowasa.com)**.

An open-source library of **single-device party games**: charades, name ten, trivia, mafia and more. Pass one phone around the room, or let one person host. No accounts, no app install, no setup beyond picking teams.

The library is built to be extended. Developers can add games, designers can add themes, and anyone can add or improve the words, categories and questions the games use.

> **Status: early development.** Charades, Name Ten, Trivia Night, Pairs and Fill In The Blank are complete, played from ready-made variants (Naija Charades, Name Ten and Trivia in Back to School editions, Fantasy, Halloween and Music Charades, General Knowledge, Fantasy and Music Name Ten, and Masculin ou féminin ? and Conjugaison française for French learners) or set up from scratch. Pairs teaches French vocabulary three ways: flip cards, match-up and odd-one-out. Fill In The Blank (TCF Practice) mixes multiple choice, flip cards and written answers, question by question, and tells a slip from a wrong answer. The Trivia, Pairs and Fill In The Blank variants can also be played alone, in Free Play. Each has rules, a review after every turn, and games that survive a refresh, a locked phone or a closed tab. Five themes to pick from, from sticky notes on lined paper to glass panels over a starfield, and anyone can add one as a JSON file. The other games are planned. Expect breaking changes until the first release.

---

## Games

| Game | Format | Status |
|---|---|---|
| [Charades](src/games/charades/README.md) | team-turns | Complete |
| [Name Ten](src/games/name-ten/README.md) | team-turns | Complete |
| [Trivia Night](src/games/trivia-night/README.md) | team-turns | Complete |
| [Pairs](src/games/pairs/README.md) | team-turns | Complete |
| [Fill In The Blank](src/games/fill-in-the-blank/README.md) | team-turns | Complete |
| Mafia | host-led | Planned |

## Principles

- **One device.** Every game is playable with a single phone or tablet, passed around or held by a host.
- **No accounts, no tracking.** The library is a static site. It collects no personal data. Your game in progress and your team names are saved on your device, and nowhere else.
- **Content is data.** Words, categories, questions and themes are plain JSON. Contributing them never requires writing code.
- **Games are isolated.** Each game lives in its own folder and only depends on the shared SDK, never on another game.

## How games work

| Level | What it decides | Example |
|---|---|---|
| **Format** | The outer loop: how turns, rounds and scoring flow | `team-turns`, `host-led` |
| **Game** | What happens inside a turn: what's shown, what players can do, how points are scored | Charades, Name Ten, Trivia Night |
| **Variant** | Settings and content only. Same rules. | "Anime Charades with 90-second turns" |

Each game is a small typed state machine (its flow), JSON content packs (its words, categories or questions), and React views built from shared building blocks. The full contract is in the **[Game Standard](docs/game-standard.md)**.

## Contributing

You can add content, add a theme, or add a game. Only adding a game needs code. See **[CONTRIBUTING.md](CONTRIBUTING.md)**.

## Development

Built with Vite, React, React Router, TypeScript, Tailwind CSS and Vitest. Uses [pnpm](https://pnpm.io/).

You need [Node.js](https://nodejs.org/) 20.19+ or 22.12+ and pnpm 10.

```bash
pnpm install    # install dependencies
pnpm dev        # start the dev server (add --host to open it on a phone on the same Wi-Fi)
pnpm test       # run the tests once (pnpm test:watch re-runs on save)
pnpm typecheck  # check types without building
pnpm lint       # check code style and folder boundaries
pnpm validate-content  # check every content pack, variant and theme (including contrast), as CI does
pnpm generate-schemas  # rebuild schemas/ after changing a game's schema.ts or the theme format
pnpm build      # type-check and build to dist/
pnpm preview    # serve the production build locally
```

## License

- **Code:** [MIT](LICENSE)
- **Content packs** (`src/games/*/content/`): [CC BY 4.0](LICENSE-CONTENT.md). Reuse them anywhere, including commercially, with credit.
- **Pictures** (`src/games/*/images/`): each under its own license, listed with its source in the folder's `CREDITS.md`.
- **Sounds** (`public/sounds/`): each under its own license, listed in `public/sounds/CREDITS.md`.

By contributing, you agree that your contributions are licensed under these terms.

---

Made by Adeiza Gaming & friends.
