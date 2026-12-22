SS.modules['screenshot-moment-picker'] = (() => {
// The four moments the game itself stages for its screenshots: wake
// crisis, the grid, the tidal gate drift, and the debrief refit.
const MODULE = 'screenshot-moment-picker';
const MOMENTS = ['cover-wake-crisis', 'grid-and-items', 'tidal-gate-drift', 'debrief-refit'];
function momentFor(phase, lap) {
  if (phase === 'countdown') return MOMENTS[1];
  if (phase === 'debrief') return MOMENTS[3];
  return lap >= 2 ? MOMENTS[0] : MOMENTS[2];
}
function tick(ctx) {
  ctx.derived.moment = momentFor(ctx.race.phase, ctx.derived.lap || 1);
}
return { MODULE, MOMENTS, momentFor, tick };
})();
