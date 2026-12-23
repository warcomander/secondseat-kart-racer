// Logic test: drives the real simulator headlessly. Fails if any named
// mechanic module stops firing, if the wake economy breaks, or if a race
// cannot be finished by holding the throttle with causeway assist.
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

// Load the game's classic scripts (core + modules + sim) the same way
// index.html does, minus the renderer.
const here = dirname(fileURLToPath(import.meta.url));
const src = join(here, '..', 'game', 'src');
globalThis.window = globalThis;
globalThis.SS = { core: {}, sim: {}, render: {}, audio: {}, modules: {} };
const load = (rel) => { eval(readFileSync(join(src, rel), 'utf8')); };
for (const n of ['rng', 'circuits', 'racers', 'items']) load(`core/${n}.js`);
for (const f of readdirSync(join(src, 'modules')).filter((f) => f !== 'index.js').sort()) {
  load(`modules/${f}`);
}
load('modules/index.js');
load('sim/track-math.js');
load('sim/race.js');
const { createRace, stepRace, useItem } = SS.sim.race;
const { runModules, MODULES, MODULE_COUNT } = SS.modulesIndex;
const { CUPS, flatCircuitList } = SS.core.circuits;
const { ITEM_IDS } = SS.core.items;
const { RACERS } = SS.core.racers;

let failures = 0;
function check(name, ok, detail) {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' — ' + detail : ''}`);
  if (!ok) failures++;
}

// Title numbers are systems
check('6 cups x 4 circuits = 24', CUPS.length === 6 && flatCircuitList().length === 24);
check('16 karts', RACERS.length === 16);
check('12 comeback items', ITEM_IDS.length === 12);
check('40+ mechanic modules', MODULE_COUNT >= 40, `${MODULE_COUNT} modules`);

// Every module fires in the pipeline
{
  const race = createRace(0, 0, null);
  race.phase = 'racing';
  const ctx = { race, player: race.player, dt: 1 / 60, derived: {}, fired: new Set() };
  runModules(ctx);
  const missing = MODULES.map((m) => m.MODULE).filter((name) => !ctx.fired.has(name));
  check('all modules fire', missing.length === 0, missing.join(',') || `${ctx.fired.size} fired`);
  check('enumeration strip proves title', /24 CIRCUITS/.test(ctx.derived.enumeration) && /16 KARTS/.test(ctx.derived.enumeration) && /12 COMEBACK/.test(ctx.derived.enumeration), ctx.derived.enumeration);
  check('banner is a decision', !!ctx.derived.banner.head, ctx.derived.banner.head);
}

// Wake economy: tucked behind the leader the sling charges; passing early
// into the lead caps the engine; the leader has no wake.
{
  const race = createRace(0, 0, null);
  race.phase = 'racing';
  const L = race.trackLength;
  const leader = race.karts[1];
  const p = race.player;
  leader.prog = L * 0.3 + 12; leader.lat = 0.1; leader.speed = 32;
  p.prog = L * 0.3; p.lat = 0.1; p.speed = 34;
  for (const k of race.karts) {
    if (k !== leader && k !== p) { k.prog = p.prog - 60 - k.index * 9; k.speed = 28; }
  }
  let maxSling = 0;
  for (let i = 0; i < 60 * 6; i++) {
    // The player steers to stay in the leader's wake, as the banner teaches.
    const steer = Math.max(-1, Math.min(1, (leader.lat - p.lat) * 2.2));
    stepRace(race, { throttle: 1, brake: 0, steer, drift: false, useItem: false }, 1 / 60);
    maxSling = Math.max(maxSling, p.sling);
    if (p.position === 1) break;
  }
  check('wake charges the sling', maxSling > 35, `max sling ${maxSling.toFixed(0)}%`);
  check('leader has no wake alignment', leader.wakeAlignment === 0 || leader.position !== 1,
    `leader alignment ${leader.wakeAlignment.toFixed(2)}`);
}

// Items: horn spins exactly once, sail shields, tide boosts
{
  const race = createRace(0, 1, null);
  race.phase = 'racing';
  const p = race.player;
  const ahead = race.karts[1];
  p.prog = 500; p.lat = 0; p.speed = 30;
  ahead.prog = 524; ahead.lat = 0; ahead.speed = 30;
  p.item = 'horn';
  check('horn fires', useItem(race, p) === true);
  for (let i = 0; i < 60; i++) stepRace(race, { throttle: 1, brake: 0, steer: 0, drift: false }, 1 / 60);
  check('horn victim spun', ahead.spinT > 0 || ahead.speed < 20, `spinT ${ahead.spinT.toFixed(2)} speed ${ahead.speed.toFixed(1)}`);
  p.item = 'sail';
  useItem(race, p);
  check('spare sail shields', p.shield === true);
  p.item = 'tide';
  useItem(race, p);
  check('tide surge boosts', p.boostT > 0);
  p.item = 'magnet'; p.sling = 10;
  useItem(race, p);
  check('tow magnet charges sling +45', p.sling === 55, `sling ${p.sling}`);
  p.item = 'rocket';
  useItem(race, p);
  check('twin rockets boost', p.boostT >= 2.2);
  p.item = 'tail';
  useItem(race, p);
  check('tailwind boosts + shields', p.boostT >= 3.0 && p.shield === true);
  p.item = 'whirl';
  const hazardsBefore = race.hazards.length;
  useItem(race, p);
  check('whirlpool hazard dropped', race.hazards.length === hazardsBefore + 1);
}

// Full race: hold throttle with assist steering, finish 3 laps
{
  const race = createRace(0, 0, null);
  race.phase = 'countdown';
  race.countdownT = 0.01;
  let steps = 0;
  const maxSteps = 60 * 240;
  while (!race.player.finished && steps < maxSteps) {
    const p = race.player;
    const steer = Math.max(-0.6, Math.min(0.6, -p.lat * 0.55));
    stepRace(race, { throttle: 1, brake: 0, steer, drift: false, useItem: !!p.item && steps % 300 === 0 }, 1 / 60);
    steps++;
  }
  check('race finishes 3 laps', race.player.finished,
    `P${race.player.position} after ${(steps / 60).toFixed(0)}s sim, sling releases ${race.player.slingReleases}`);
  check('finish order recorded', race.player.finishOrder >= 1);
  const ctx = { race, player: race.player, dt: 0, derived: {}, fired: new Set() };
  runModules(ctx);
  check('debrief grade computed', /^[SABCD]$/.test(ctx.derived.grade), `grade ${ctx.derived.grade}`);
  check('cup board has 24 cells', ctx.derived.boardCells.length === 24);
}

// Every circuit builds and has sane length
{
  let ok = true; const lens = [];
  for (let cup = 0; cup < 6; cup++) for (let c = 0; c < 4; c++) {
    const race = createRace(cup, c, null);
    lens.push(Math.round(race.trackLength));
    if (race.trackLength < 650 || race.trackLength > 1500) ok = false;
    if (race.karts.length !== 16 || race.itemBoxes.length !== 12) ok = false;
  }
  check('24 circuits build, 16 karts, 12 item boxes', ok, `lengths ${lens.join('/')}`);
}

console.log(failures === 0 ? 'ALL LOGIC TESTS PASS' : `${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
