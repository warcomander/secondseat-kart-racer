// Logic test: drives the real simulator headlessly. Fails if any named
// mechanic module stops firing, if the circular tow economy breaks
// (draft -> meter -> 4 flawed powers -> gate crack -> championship),
// or if a race cannot be finished holding the throttle with assist.
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const src = join(here, '..', 'game', 'src');
globalThis.window = globalThis;
globalThis.SS = { core: {}, sim: {}, render: {}, audio: {}, modules: {} };
const load = (rel) => { eval(readFileSync(join(src, rel), 'utf8')); };
for (const n of ['rng', 'circuits', 'racers', 'items', 'powers']) load(`core/${n}.js`);
for (const f of readdirSync(join(src, 'modules')).filter((f) => f !== 'index.js').sort()) {
  load(`modules/${f}`);
}
load('modules/index.js');
load('sim/track-math.js');
load('sim/race.js');
const { createRace, stepRace, useItem, usePower } = SS.sim.race;
const { runModules, MODULES, MODULE_COUNT } = SS.modulesIndex;
const { CUPS, flatCircuitList } = SS.core.circuits;
const { ITEM_IDS } = SS.core.items;
const { POWERS, POWER_IDS } = SS.core.powers;
const { RACERS } = SS.core.racers;

let failures = 0;
function check(name, ok, detail) {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' — ' + detail : ''}`);
  if (!ok) failures++;
}

// Title numbers are systems
check('6 cups x 4 circuits = 24', CUPS.length === 6 && flatCircuitList().length === 24);
check('16 karts', RACERS.length === 16);
check('12 items', ITEM_IDS.length === 12, ITEM_IDS.join(','));
check('4 flawed powers with weaknesses', POWER_IDS.length === 4 && POWERS.every((p) => p.weakness && p.unlock && p.cost),
  POWERS.map((p) => `${p.name}@${p.unlock}:${p.weakness}`).join(' | '));
check('80+ mechanic modules', MODULE_COUNT >= 80, `${MODULE_COUNT} modules`);

{
  const race = createRace(0, 0, null);
  race.phase = 'racing';
  const ctx = { race, player: race.player, dt: 1 / 60, derived: {}, fired: new Set() };
  runModules(ctx);
  const missing = MODULES.map((m) => m.MODULE).filter((name) => !ctx.fired.has(name));
  check('all modules fire', missing.length === 0, missing.join(',') || `${ctx.fired.size} fired`);
  check('enumeration strip proves title', /24 CIRCUITS/.test(ctx.derived.enumeration)
    && /16 KARTS/.test(ctx.derived.enumeration) && /4 FLAWED POWERS/.test(ctx.derived.enumeration),
    ctx.derived.enumeration);
  check('power cards carry weaknesses', ctx.derived.powerCards.length === 4
    && ctx.derived.powerCards.every((c) => c.weakness), ctx.derived.powerCards.map((c) => c.weakness).join(' | '));
  check('banner is a decision', !!ctx.derived.banner.head, ctx.derived.banner.head);
}

// Start grid banner is one line; turbo bubble banner proves speed + closing metres
{
  const race = createRace(0, 0, null);
  race.phase = 'countdown';
  race.karts.forEach((k, i) => { k.prog = -8 - (i === 0 ? 8 : (i < 9 ? i - 1 : i)) * 9; });
  stepRace(race, { throttle: 0, brake: 0, steer: 0, drift: false }, 1 / 600);
  let ctx = { race, player: race.player, dt: 1 / 60, derived: {}, fired: new Set() };
  runModules(ctx);
  check('grid banner one line', /ON THE GRID · P9 OF 16/.test(ctx.derived.banner.head)
    && ctx.derived.banner.sub === '', ctx.derived.banner.head);
  race.phase = 'racing';
  race.karts.forEach((k, i) => { k.prog = 470 - i * 12; });
  race.player.prog = 500; race.player.speed = 45; race.player.boostT = 1.5;
  race.player.towMeter = 64;
  race.karts[1].prog = 515;
  race.karts[2].prog = 506.5;
  stepRace(race, { throttle: 1, brake: 0, steer: 0, drift: false }, 1 / 600);
  race.player.speed = 45; race.player.boostT = 1.5; race.player.towMeter = 64;
  ctx = { race, player: race.player, dt: 1 / 60, derived: {}, fired: new Set() };
  runModules(ctx);
  check('turbo bubble banner one line proves kmh + metres + tow',
    /TURBO BUBBLE 162 KM\/H · CLOSING 6M TO P2 · TOW 64%/.test(ctx.derived.banner.head)
    && ctx.derived.banner.sub === '',
    `${ctx.derived.banner.head} / ${ctx.derived.banner.sub}`);
}

// Circular economy: drafting fills the tow meter, chain multiplies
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
  let maxSling = 0; let maxMeter = 0; let maxChain = 1;
  for (let i = 0; i < 60 * 8; i++) {
    const steer = Math.max(-1, Math.min(1, (leader.lat - p.lat) * 2.2));
    stepRace(race, { throttle: 1, brake: 0, steer, drift: false, useItem: false }, 1 / 60);
    maxSling = Math.max(maxSling, p.sling);
    maxMeter = Math.max(maxMeter, p.towMeter);
    maxChain = Math.max(maxChain, p.draftChain);
    if (p.position === 1) break;
  }
  check('wake charges the sling', maxSling > 35, `max sling ${maxSling.toFixed(0)}%`);
  check('draft fills tow meter', maxMeter > 25, `max meter ${maxMeter.toFixed(0)}% chain x${maxChain}`);
  check('leader has no wake alignment', leader.wakeAlignment === 0 || leader.position !== 1,
    `leader alignment ${leader.wakeAlignment.toFixed(2)}`);
}

// Powers: locked below threshold, spend + weakness each
{
  const race = createRace(0, 1, null);
  race.phase = 'racing';
  const p = race.player;
  const ahead = race.karts[1];
  p.prog = 500; p.lat = 0; p.speed = 30; p.position = 2;
  ahead.prog = 524; ahead.lat = 0; ahead.speed = 30; ahead.position = 1;
  p.towMeter = 10;
  check('power locked below unlock', usePower(race, p, 'anchor') === false && p.towMeter === 10);
  p.towMeter = 100;
  check('anchor power spends 25', usePower(race, p, 'anchor') === true && p.towMeter === 75);
  check('anchor weakness: corner drag armed', p.anchorDragT > 0 && ahead.speed <= 12,
    `drag ${p.anchorDragT.toFixed(1)}s ahead speed ${ahead.speed}`);
  check('sail power shields', usePower(race, p, 'sail') === true && p.shield === true && p.towMeter === 50);
  // Barnacle weakness: slick tears the sail shield off and still slides
  race.hazards.push({ kind: 'slick', prog: p.prog + 1, lat: 0, expires: race.time + 14, owner: ahead });
  stepRace(race, { throttle: 1, brake: 0, steer: 0, drift: false }, 1 / 60);
  check('barnacle breaks sail shield', p.shield === false, `slideT ${p.slideT.toFixed(2)}`);
  p.towMeter = 100; p.curvatureAhead = 0.02; p.boostT = 0;
  usePower(race, p, 'tide');
  check('tide weakness: no surge in a bend', p.boostT === 0, `meter ${p.towMeter}`);
  p.towMeter = 100; p.curvatureAhead = 0.002;
  usePower(race, p, 'tide');
  check('tide surge fires on a straight', p.boostT > 0 && p.boostKind === 'tide-power');
  // Gull blind + fog reflection weakness
  const L = race.trackLength;
  p.prog = L * 0.82; p.lat = 0; ahead.prog = p.prog + 24; ahead.lat = 0; ahead.shield = false;
  p.towMeter = 100; p.blindT = 0; ahead.blindT = 0;
  usePower(race, p, 'gull');
  check('gull blinds ahead, fog blinds you too', ahead.blindT > 0 && p.blindT > 0,
    `ahead ${ahead.blindT}s you ${p.blindT}s meter ${p.towMeter}`);
}

// Power cracks the tidal gate
{
  const race = createRace(1, 0, null);
  race.phase = 'racing';
  race.time = 20; // gate flooded on the timer (open 0-15 of 26s cycle)
  const p = race.player;
  p.prog = race.trackLength * 0.56; p.lat = 0.7; p.speed = 34; p.nearGate = true;
  p.towMeter = 80;
  const before = race.gateForcedUntil;
  usePower(race, p, 'sail');
  check('power cracks gate open', race.gateForcedUntil > race.time && race.gateCracks === 1,
    `forced until ${race.gateForcedUntil.toFixed(1)} (was ${before})`);
}

// Items: horn spins once, rockets warn+spin, magnet pulls, whirlpool drags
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
  ahead.spinT = 0; ahead.shield = false; ahead.prog = p.prog + 24; ahead.lat = p.lat;
  p.item = 'rockets'; useItem(race, p);
  for (let i = 0; i < 60; i++) stepRace(race, { throttle: 1, brake: 0, steer: 0, drift: false }, 1 / 60);
  check('twin rockets spin after warning', ahead.spinT > 0 || ahead.speed < 22, `spinT ${ahead.spinT.toFixed(2)}`);
  p.item = 'magnet'; useItem(race, p);
  check('tow magnet latches', p.magnetT > 0);
  p.item = 'whirlpool'; useItem(race, p);
  check('whirlpool dropped', race.hazards.some((h) => h.kind === 'whirlpool'));
  p.blindT = 2; p.item = 'lantern'; useItem(race, p);
  check('lantern clears blindness', p.blindT === 0);
}

// Full race: finish 3 laps, championship banks, board has 24 cells
{
  const race = createRace(0, 0, { points: 10, refit: { sail: 0, tyre: 0, keel: 0 },
    boardResults: [], cupPoints: {}, championship: { MARLOWE: 86, YOU: 79 } });
  race.phase = 'countdown';
  race.countdownT = 0.01;
  let steps = 0;
  const maxSteps = 60 * 300;
  while (!race.player.finished && steps < maxSteps) {
    const p = race.player;
    const steer = Math.max(-0.6, Math.min(0.6, -p.lat * 0.55));
    stepRace(race, { throttle: 1, brake: 0, steer, drift: false,
      useItem: !!p.item && steps % 300 === 0,
      usePower: p.towMeter >= 75 && steps % 240 === 0 ? 'tide' : null }, 1 / 60);
    steps++;
  }
  check('race finishes 3 laps', race.player.finished,
    `P${race.player.position} after ${(steps / 60).toFixed(0)}s sim, powers ${race.player.powersUsed}, tow stolen ${Math.round(race.player.towStolen)}`);
  check('championship points banked', (race.championship.YOU || 0) > 79,
    `YOU ${race.championship.YOU} pts`);
  const ctx = { race, player: race.player, dt: 0, derived: {}, fired: new Set() };
  runModules(ctx);
  check('debrief grade computed', /^[SABCD]$/.test(ctx.derived.grade), `grade ${ctx.derived.grade}`);
  check('cup board has 24 cells', ctx.derived.boardCells.length === 24);
  check('championship standings sorted 16', ctx.derived.championship.length === 16
    && ctx.derived.championship[0].points >= ctx.derived.championship[15].points,
    ctx.derived.championship.slice(0, 3).map((r) => `${r.name} ${r.points}`).join(' / '));
}

// Every circuit builds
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
