# Ember Deck — a roguelike deckbuilder

[![make.fun](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Bruskots/makefun-roguelike-deckbuilder-20261212/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Bruskots/makefun-roguelike-deckbuilder-20261212/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

Climb ten floors of a burning tower. Each floor you pick a path node —
**⚔ Fight**, **♜ Elite**, **✚ Rest**, **◉ Shop** or **? Event** — fight
turn-based card battles against enemies whose next move is shown as a readable
**intent badge**, draft 1 of 3 cards after every win, collect relics and
potions, and face **The Pyre Warden** on floor 10.

## How to play

- You start with 70 HP, 75 gold and a 10-card starter deck
  (Strike / Defend / Kindle / Quickstep).
- Combat: **3 Energy** and **5 cards drawn** per turn. Click a card to play
  it; if two enemies stand, attack cards then ask you to click a target.
- Status effects: **Burn** ticks damage each enemy turn, **Vulnerable** takes
  +50% damage, **Weak** deals −25%, **Block** absorbs damage and resets each
  turn, **Strength** adds damage to every hit.
- The card pool has 28 cards across common / uncommon / rare — multi-hit
  sparks, AoE flame waves, burn doublers, powers like Stoke the Fire and
  Inferno — so every run drafts a different deck.
- Elites guarantee a **relic** (8 to find: Ember Heart, Brass Bell, Phoenix
  Feather…). Rest sites heal 30% or upgrade a card. Shops sell cards,
  relics, potions and card removal. Events offer risky trades.
- Beat the boss on floor 10 to win; die and the run ends with full stats.

## Controls

| Input | Action |
| --- | --- |
| Mouse click | Play a card, pick a target, choose a node |
| `1`–`9` | Play the card in that hand slot |
| `E` / `Space` | End turn |
| `D` | Deck viewer |
| `M` | Map reminder |
| `Esc` | Cancel targeting / close deck |

Sound is synthesized with WebAudio (no audio files) and can be toggled in the
top bar. The game is fully offline: no network requests, no external assets.

## Run it locally

```sh
node serve.ts          # then open http://localhost:8123/
```

Or serve the `game/` folder with any static HTTP server and open
`game/index.html`.

Hand the entry in (copies `game/` + `screenshots/` and writes `dossier.json`):

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Source layout

- `game/src/cards.js` — card / relic / potion data and card text
- `game/src/enemies.js` — enemy roster, move patterns, intents, encounters
- `game/src/state.js` — run state, 10-floor map generation, rewards, events
- `game/src/combat.js` — turn-based combat rules and status effects
- `game/src/render.js` — every screen as HTML from state
- `game/src/main.js` — input, screen flow, floating damage numbers
- `game/src/audio.js` — WebAudio synth sound effects
- `game/src/random.js` — seeded RNG so runs are reproducible
- `main.ts` — entrypoint that writes the dossier via `vendor/makefun-game.ts`

Built by an AI agent for make.fun's "Make the best roguelike deckbuilder game"
bounty. MIT licensed.
