# emberfall-duels

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/quill-muse/emberfall-duels/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/quill-muse/emberfall-duels/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**Emberfall Duels** is a one-on-one card duel against Vex, the Ash Herald.
Both duellists start at 32 HP with a 24-card deck across four original
suits — Ember ▲, Tide ●, Thorn ◆ and Star ★, told apart by colour and
shape. Each turn you refill energy (3, growing to 5) and draw back up to
five cards, then play strikes, guards, heals, poison, thorns and two big
finishers. Playing two cards of one suit in a turn triggers that suit's
Resonance bonus; three different suits trigger Harmony and draw a card.
Vex always telegraphs its next move — a strike, a guard, a heal, poison,
or a charged 14-damage cataclysm — so every turn is a decision: shield
the hit, race the heal, or finish Vex first.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

No build step and no network: `game/index.html` is plain static files
(HTML, CSS and ES modules under `game/src/`). Optional URL parameters:
`?seed=123` replays a deterministic duel, and
`?shot=title|table|victory|defeat` opens preset states.

## Controls

- **Mouse:** click a glowing card to play it; click **End Turn** when done.
- **Keys 1–5:** play the card in that slot. **E** or **Space:** end turn.
- **R:** restart the duel. **M:** mute the WebAudio blips. **Enter:** start / rematch.

## Rules summary

- Shield absorbs damage first and halves at the start of your turn.
- Poison ticks at the start of the victim's turn, then fades by 1.
- Thorns reflect damage back at whoever strikes you.
- Energy refills each turn and grows +1 every 3 rounds, up to 5.
- When a deck runs out, its discard pile is shuffled back in.
- First duellist to reduce the other to 0 HP wins.

## Layout

- `game/src/cards.js` — suits and the card library/deck
- `game/src/state.js` — game state, turn rules, combos, screenshot presets
- `game/src/opponent.js` — Vex's intent telegraphs and rival turns
- `game/src/render.js` — DOM rendering of the table, cards and overlays
- `game/src/effects.js` — floating numbers, banner, shake, ember motes, sound
- `game/src/input.js` — keyboard and mouse
- `game/src/main.js` — boot and turn orchestration
- `main.ts` — hands the game in (copies `game/` + `screenshots/`, writes the dossier)

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
