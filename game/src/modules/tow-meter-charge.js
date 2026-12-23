SS.modules['tow-meter-charge'] = (() => {
const MODULE = 'tow-meter-charge';
// Drafting fills the tow meter: the longer and cleaner the wake ride,
// the faster the meter climbs toward the next flawed power.
function meterRate(alignment, chain) { return alignment * 30 * (1 + 0.22 * ((chain || 1) - 1)); }
function tick(ctx) {
  ctx.derived.towMeter = Math.round(ctx.player.towMeter || 0);
  ctx.derived.towRate = meterRate(ctx.player.wakeAlignment || 0, ctx.player.draftChain || 1);
}
return { MODULE, meterRate, tick };
})();
