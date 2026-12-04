# Astral Survey

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/yitong070601-glitch/space-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/yitong070601-glitch/space-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

Chart the Halcyon Reach — six worlds, one small ship, and a fuel gauge that makes every route a decision. Fly the survey ship **Kestrel** out from Meridian Station, **scan** each world to learn what it holds, then hold a slow, close pass to **survey** it. Ore, ice and data go in the hold; every find lands in the discovery log. Survey all six worlds to complete the mission — before the fuel runs out or the asteroids find you.

## How it plays

- **Title screen** — the mission is spelled out up front, with the full How to Play panel (rules, controls, scoring). Press Enter or hit LAUNCH.
- **Fly** — thrust with drift you can feel: the ship keeps its momentum, so every burn is a commitment and stopping takes planning. Steer with the keyboard or hold the mouse to fly toward it.
- **Scan** — press E (or click SCAN) within range of a world to reveal what it holds: oceans, lava rivers, singing forests, a derelict ring still broadcasting.
- **Survey** — hold a slow, close pass over a scanned world and its survey ring fills; the find lands in the discovery log and the resources go in the hold.
- **Fuel is the puzzle** — thrust burns it, six drifting canisters refill it, and docking slow at Meridian Station refuels and patches the hull. Run dry far from help and you are adrift.
- **Hazards** — 26 drifting asteroids; a hit costs 18 hull and bounces you off course.
- **Mission complete** — survey all six worlds: Thalassa, Cinder, Verdant, Frostbite, Aurum and The Hollow. Final score counts resources, +100 per survey, and a time bonus.

## Controls

| Key | Action |
| --- | --- |
| W / ↑ | Thrust |
| A D / ← → | Steer |
| S / ↓ | Brake |
| E or Space | Scan the nearest world in range |
| Mouse (hold) | Fly toward the pointer |
| Mouse (click SCAN) | Scan |
| P / Esc | Pause |
| R | Play again (results screen) |
| M | Mute |

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080. No build step, no dependencies, no network requests at runtime — plain static files, with tiny WebAudio blips (mutable, no audio files).

## Structure

- `game/index.html` — canvas, title / play / pause / end screens + styling
- `game/src/config.js` — every tuning number: ship, fuel, the six worlds, canisters
- `game/src/world.js` — state, physics, scanning, surveying, fuel, hull, asteroids, win/lose
- `game/src/render.js` — starfield, planets, ship, HUD, discovery log, minimap, screens
- `game/src/input.js` — keyboard + mouse controls
- `game/src/sound.js` — synthesized WebAudio blips
- `game/src/shots.js` — screenshot presets (`?shot=start|play|mid|end`) driving the real game code
- `game/src/random.js` — deterministic seeded RNG
- `game/src/main.js` — boot, fixed-step loop, screen flow
- `main.ts` — copies `game/` + `screenshots/` to `/output` and writes `dossier.json`
- `screenshots/` — 4 real renders: title, gameplay, mid-game, mission complete

<sub>Entered on [make.fun](https://make.fun/?ref=17b4dpbb&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
