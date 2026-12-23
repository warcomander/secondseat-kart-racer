SS.modules['tide-surge-power'] = (() => {
const MODULE = 'tide-surge-power';
// POWER 3 TIDE SURGE (weakness: STRAIGHTS ONLY). The wave only carries
// you while the causeway runs straight; bend the road and it dumps you.
const STRAIGHT_CURVATURE_MAX = 0.011;
function surgeHolds(curvature) { return curvature <= STRAIGHT_CURVATURE_MAX; }
function tick(ctx) {
  ctx.derived.surgeHolds = surgeHolds(ctx.player.curvatureAhead || 0);
  ctx.derived.surgeActive = ctx.player.boostKind === 'tide-power' && ctx.player.boostT > 0;
}
return { MODULE, STRAIGHT_CURVATURE_MAX, surgeHolds, tick };
})();
