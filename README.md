# Prism Breaker

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/xiacai520/arcade-game-01/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/xiacai520/arcade-game-01/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

**Prism Breaker** is an original neon brick-breaker arcade game, built for make.fun's [Make the best arcade game](https://make.fun/c/best-arcade-game-20261201-2000) bounty ($100 in USDC). One rule learned in ten seconds, a hundred rounds to master: smash every brick, chain breaks into a combo multiplier, and break **prism bricks** — each one splits your ball in two.

## How to play

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network: `game/` is plain static files and runs offline in any desktop browser.

| Control | Action |
| --- | --- |
| ← → or A / D | Move the paddle (mouse works too) |
| Space | Launch the ball / fire the laser when armed |
| Enter | Start / restart |
| R | Instant restart |
| P | Pause |
| M | Mute |

## The game

- **Score, lives, wave** — score top left, wave top centre, lives (credits) top right; the game-over screen shows the final score, wave reached, bricks smashed and best combo.
- **Combo multiplier** — consecutive breaks within 2.5 seconds raise the multiplier up to x8; a lost ball resets it. Risk pays: the longer you keep the ball up, the more each brick is worth.
- **Prism bricks** — breaking one splits the ball in two (up to 5 balls). **Hard bricks** take two hits, **mover bricks** slide sideways, **bonus bricks** always drop a power-up capsule.
- **Power-ups** — WIDE (wider paddle), MULTI (extra ball), LASER (Space fires bolts for 10s), SLOW (slower ball), 1UP (extra life, rare).
- **Waves** — five patterns that cycle with rising ball speed; clearing a wave pays a bonus and an extra life every 5,000 points.
- **Feel** — synthesized WebAudio sound effects and a bass loop (no audio files), particle bursts, screen shake on losing a life, instant restarts.

## Layout

- `game/` — the playable game: `index.html` plus `src/` modules (`config`, `random`, `audio`, `input`, `level`, `engine`, `render`, `main`, `shots`). No libraries vendored; everything is hand-written.
- `screenshots/` — 4 real renders of the game (title / play / power-up / game over), taken in headless Chromium from deterministic `?shot=` scenes.
- `main.ts` — the entry program (Node 22, standard library only): copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the kit's `vendor/makefun-game.ts`.
- `serve.ts` — a tiny static server for local play-testing.

## Build the dossier locally

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
