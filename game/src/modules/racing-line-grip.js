SS.modules['racing-line-grip'] = (() => {
// The racing line worth learning: curvature ahead sets the honest speed,
// and the wide entry through the hairpin keeps the wake aligned longer.
const MODULE = 'racing-line-grip';
function cornerSpeed(curvature, grip) {
  if (curvature < 0.004) return 60;
  return Math.max(15, Math.sqrt((grip * 26) / curvature));
}
function idealLat(curvatureSign) { return -curvatureSign * 0.55; }
function tick(ctx) {
  ctx.derived.cornerSpeedAhead = cornerSpeed(ctx.player.curvatureAhead || 0, ctx.race.circuit.grip);
}
return { MODULE, cornerSpeed, idealLat, tick };
})();
