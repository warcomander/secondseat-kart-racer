# WAKESTEAL GP — steal the leader's wake

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/warcomander/secondseat-kart-racer/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/warcomander/secondseat-kart-racer/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

A 3D kart racer on the Pellharbour tidal causeways, built for the make.fun
"best kart racer game" bounty. The inversion: **steal the leader's wake —
first place crawls capped at 117 km/h, second place tows at +38.** Tuck
behind a rival and their wake ribbon charges your sling gauge; pass too
early and you inherit the leader's capped engine with no tow at all. Hold
two seconds, release the sling, stack the wakesteal chain to x5, and fly past.

## The game

- **6 cups × 4 circuits = 24 harbour causeways**, each with its own layout,
  surface (wet cobble, sand dust, dry tarmac) and grip printed on the HUD.
- **16 karts on the grid**, distinct colours and numbers, rival drivers who
  hunt the wake and charge their own slings.
- **12 comeback items** that read before they hit: tide surge, gull flock,
  barnacle slick, fog horn (spin exactly once), anchor drop, spare sail,
  twin rockets, tow magnet, crab claw, lantern flare, whirlpool, tailwind.
  The back of the grid draws the strong items; the leader draws defence.
- **Drift mini-boost in 2 tiers** — but drifting breaks wake alignment.
- **Tidal-gate shortcut** on a flood timer: it saves 64 m, and there is no
  wake inside it.
- **3 laps**, lap counter, minimap, standings, gap readouts, and a finish
  you can cross first. Between races: a debrief grade and refit choices
  (sail, tyre, keel) bought with points.
- 63 named mechanic modules under `game/src/modules/`, one job per file,
  all ticking in the frame pipeline.

## Controls

WASD / arrows drive · Space drift · Shift or E use item · M mute ·
R restart · Enter start / next race.

## Run it

Open `game/index.html` in desktop Chrome (works from `file://`, no network),
or serve the folder: `node serve.ts` then http://localhost:8080.

Hand-in: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` writes the
dossier with the vendored make.fun library.

Tests: `node tests/logic.test.js` (simulator + module pipeline),
`python3 tests/shots.py` (the 4 screenshots, real renders),
`node tests/wintest.mjs` (headless playthrough to the finish).

Three.js is vendored under `game/vendor/` (MIT, see THREE-LICENSE.txt).
Everything else — code, art, sounds — is original and procedural.
