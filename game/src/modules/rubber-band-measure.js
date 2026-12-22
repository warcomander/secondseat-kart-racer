SS.modules['rubber-band-measure'] = (() => {
// Measured rubber-banding: the pack stays in sight of the wake economy
// without ever handing anyone a free pass. Capped at three percent.
const MODULE = 'rubber-band-measure';
function bandFactor(gapToPlayerMeters) {
  if (gapToPlayerMeters > 60) return 1.03;
  if (gapToPlayerMeters > 25) return 1.015;
  if (gapToPlayerMeters < -70) return 0.985;
  return 1;
}
function tick(ctx) {
  ctx.derived.bandSpread = ctx.race.karts.length
    ? Math.max(...ctx.race.karts.map((k) => k.prog)) - Math.min(...ctx.race.karts.map((k) => k.prog)) : 0;
}
return { MODULE, bandFactor, tick };
})();
