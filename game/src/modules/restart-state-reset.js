SS.modules['restart-state-reset'] = (() => {
// Restart returns every kart to the grid with sling, items and hazards
// cleared — the same clean state the countdown expects.
const MODULE = 'restart-state-reset';
function resetKart(kart, slot) {
  kart.prog = slot.prog; kart.lat = slot.lat; kart.speed = 0;
  kart.sling = 0; kart.item = null; kart.spinT = 0; kart.boostT = 0;
  kart.towMeter = 0; kart.draftChain = 1; kart.rideSeconds = 0; kart.towStolen = 0;
  kart.powersUsed = 0; kart.anchorDragT = 0; kart.sailShieldT = 0; kart.magnetT = 0;
  kart.rocketWarnT = 0; kart.lanternT = 0; kart.champBanked = false;
  kart.blindT = 0; kart.shield = false; kart.finished = false;
  kart.finishOrder = 0; kart.driftT = 0; kart.drifting = false;
  return kart;
}
function tick(ctx) {
  ctx.derived.resetReady = ctx.race.phase !== 'racing' || ctx.player.finished;
}
return { MODULE, resetKart, tick };
})();
