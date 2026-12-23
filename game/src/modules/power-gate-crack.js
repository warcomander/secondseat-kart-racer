SS.modules['power-gate-crack'] = (() => {
const MODULE = 'power-gate-crack';
// Spending any power near the tidal gate cracks it open for 8 seconds,
// flooded or not — the meter buys the shortcut the timer refused.
const GATE_CRACK_SECONDS = 8;
function gateForcedOpen(race) { return race.time < (race.gateForcedUntil || 0); }
function tick(ctx) {
  ctx.derived.gateCracked = gateForcedOpen(ctx.race);
  ctx.derived.gateCrackLeft = Math.max(0, (ctx.race.gateForcedUntil || 0) - ctx.race.time);
}
return { MODULE, GATE_CRACK_SECONDS, gateForcedOpen, tick };
})();
