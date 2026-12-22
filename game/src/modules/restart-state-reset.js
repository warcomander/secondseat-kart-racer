SS.modules['restart-state-reset'] = (() => {
// Restart returns every kart to the grid with sling, items and hazards
// cleared — the same clean state the countdown expects.
const MODULE = 'restart-state-reset';
function resetKart(kart, slot) {
  kart.prog = slot.prog; kart.lat = slot.lat; kart.speed = 0;
  kart.sling = 0; kart.item = null; kart.spinT = 0; kart.boostT = 0;
  kart.blindT = 0; kart.shield = false; kart.finished = false;
  kart.finishOrder = 0; kart.driftT = 0; kart.drifting = false;
  return kart;
}
function tick(ctx) {
  ctx.derived.resetReady = ctx.race.phase !== 'racing' || ctx.player.finished;
}
return { MODULE, resetKart, tick };
})();
