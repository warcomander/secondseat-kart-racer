SS.modules['tidal-gate-shortcut'] = (() => {
// The tidal gate: a shortcut causeway that floods and drains on a timer.
// Inside it there is no wake to ride — the cut trades tow for distance.
const MODULE = 'tidal-gate-shortcut';
const GATE_CYCLE_SECONDS = 26;
const GATE_OPEN_SECONDS = 15;
function gateStateAt(time) {
  const phase = time % GATE_CYCLE_SECONDS;
  const open = phase < GATE_OPEN_SECONDS;
  return { open, secondsLeft: open ? GATE_OPEN_SECONDS - phase : GATE_CYCLE_SECONDS - phase, phase };
}
function shortcutGainMeters() { return 64; } // distance the cut saves
function tick(ctx) {
  ctx.derived.gate = gateStateAt(ctx.race.time);
  ctx.derived.shortcutGain = shortcutGainMeters();
}
return { MODULE, GATE_CYCLE_SECONDS, GATE_OPEN_SECONDS, gateStateAt, shortcutGainMeters, tick };
})();
