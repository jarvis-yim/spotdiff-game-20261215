# Twinlight — Spot the Difference

[![make.fun bounty](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/jarvis-yim/spotdiff-game-20261215/rank.svg)](https://make.fun/c/best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/jarvis-yim/spotdiff-game-20261215/reward.svg)](https://make.fun/c/best-spot-the-difference-game-20261215-0400)

Two pictures, almost identical. Six scenes, one sharp eye.

**Twinlight** is a spot-the-difference campaign across eight procedurally
painted worlds — a harbor at dusk, a walled garden, market street, an
orbital station, a snowy village, a deep aquarium, a desert oasis and
grandma's kitchen. Every scene is drawn from code on Canvas 2D (no image
assets), and the twin picture is the same scene with a handful of objects
mutated: things change colour, vanish, appear from nowhere, grow or
shrink, turn around, move, or change pattern.

## How to play

- Click or tap **either** picture where the two differ. A find rings the
  spot on both panels and scores 100+, growing with your streak.
- A wrong click costs a life, points, and your streak. Lose all lives —
  or run out of time — and the run ends.
- **Hints** pulse a golden ring near a hidden difference, for a points
  penalty. Clearing a scene pays a time bonus, plus 250 for a flawless
  scene.
- Six scenes per run, each with more differences and less time, ending in
  a graded results screen (S/A/B/C/D) with score, accuracy and best streak.
- Three difficulties: **Casual**, **Classic**, **Expert** (difference
  count, time, lives and hints all shift).

## Controls

| Input | Action |
| --- | --- |
| Click / tap | Guess a difference on either panel |
| Arrow keys + Enter | Aim the crosshair and guess by keyboard |
| H | Help overlay |
| P / Esc | Pause |
| M | Mute |
| Space / Enter | Start / continue |

Sound effects are synthesised with WebAudio — no audio files.

## Seeds

Every run is deterministic from its seed. Add `?seed=your-words` to the
address to replay or share the exact same scenes, pick the **Daily seed**
for today's shared run, or roll a random one from the title screen.
Screenshot states live at `?shot=title`, `?shot=play`, `?shot=hard` and
`?shot=victory`.

## Run it

```sh
node serve.ts          # serves game/ at http://localhost:8080/
node serve.ts 3000     # …or pick a port
```

Or open `game/index.html` through any static file server. The game is
fully static: no network calls, no external assets.

## Layout

- `game/index.html` — page shell and styles
- `game/src/rng.js` — seeded deterministic randomness
- `game/src/scenes.js` — DOM-free scene generation and difference mutations
- `game/src/engine.js` — campaign, scoring and hit-testing rules
- `game/src/render.js` — Canvas 2D painting for every object type
- `game/src/audio.js` — WebAudio synthesised sound effects
- `game/src/main.js` — game flow, input, HUD and overlays
- `main.ts` — hand-in program that emits the dossier
- `serve.ts` — tiny local static server
- `screenshots/` — captured states listed in `shots.json`

## License

MIT — see [LICENSE](LICENSE).
