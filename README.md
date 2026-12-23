# TOWROPE GP — first place tows the whole pack

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/warcomander/secondseat-kart-racer/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/warcomander/secondseat-kart-racer/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

A 3D kart racer on the Pellharbour tidal causeways, built for the make.fun
"best kart racer game" bounty. The inversion: **first place tows the whole
pack.** The leader's engine is capped and every kart riding the leader's
wake drags the leader down further — so you steal the tow, fill the
**TOW METER**, and spend it.

## The circular economy

Draft a rival's wake (chain multiplier x1-x5 for unbroken rides) and the
tow meter fills. The meter unlocks **4 flawed powers**, each weakness
printed on its HUD card and enforced by the simulator:

- **Anchor Drop** (25) — crushes the rival ahead, but *slow in corners 4s*.
- **Sail Shield** (50) — shield + wider wake, but *breaks on barnacle*.
- **Tide Surge** (75) — wave boost, but *straights only*.
- **Gull Blind** (100) — blinds the kart ahead, but *blind in fog too*.

Spending any power at the tidal gate **cracks the gate open** for 8s,
flooded or not. Championship points bank at every finish, reshuffle the
24-cell board, and reverse the next grid — the points leader starts
buried in the pack they have to tow.

## The game

- **6 cups x 4 circuits = 24 harbour causeways**, own layout, surface, grip.
- **16 karts**, rivals who hunt wakes, fill their own meters, spend powers.
- **12 comeback items**: tide surge, gull flock, barnacle slick, fog horn
  (spin exactly once), anchor drop, spare sail, twin rockets, tow magnet,
  crab claw, lantern flare, whirlpool, tailwind. Back of grid draws strong.
- **Drift mini-boost in 2 tiers** — but drifting breaks wake alignment.
  Every boost wraps the kart in a **turbo bubble**: soap-film shell, rim
  rings, rising inner bubbles and speed streaks, with the banner proving
  km/h and closing metres on the kart ahead.
- **Circuit menu** (C from the title): all 6 cups x 24 circuits over the
  living harbour, arrows or click to select, Enter to race any of them.
- **Podium ceremony**: top 3 karts on stepped 1-2-3 blocks under the
  winners' arch, confetti, race result and championship readouts, then
  Enter to the debrief + refit.
- **Tidal-gate shortcut** saves 64 m, no wake inside, power-crackable.
- **3 laps**, minimap, standings, championship table, debrief + refit.
- 84 named mechanic modules under `game/src/modules/`, one job per file,
  all ticking in the frame pipeline (logic test fails if any stops).

## Controls

WASD / arrows drive · Space drift · Shift or E item · **1-4 powers** ·
C circuit menu · M mute · R restart · Enter start / podium / next race.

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
