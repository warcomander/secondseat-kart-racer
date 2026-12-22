SS.modules['drift-spray-particles'] = (() => {
// Drift spray: wet cobble throws a silver rooster tail, sand dust a tan
// one. Spray rate follows slide angle and surface wetness.
const MODULE = 'drift-spray-particles';
function sprayRate(drifting, speedMs, sprayFactor) {
  return drifting ? Math.min(90, speedMs * 2.4 * (sprayFactor || 0.5)) : 0;
}
function tick(ctx) {
  ctx.derived.sprayRate = sprayRate(ctx.player.drifting, ctx.player.speed, ctx.derived.surface && ctx.derived.surface.spray);
}
return { MODULE, sprayRate, tick };
})();
