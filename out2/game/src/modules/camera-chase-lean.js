SS.modules['camera-chase-lean'] = (() => {
// Chase camera lean: the camera rolls a degree into drifts and pulls
// back under boost so speed is felt, not just numbered.
const MODULE = 'camera-chase-lean';
function chaseDistance(boosting, speedMs) {
  return 9.2 + (boosting ? 1.6 : 0) + Math.max(0, speedMs - 30) * 0.05;
}
function chaseRoll(driftDirection, drifting) {
  return drifting ? driftDirection * 0.045 : 0;
}
function tick(ctx) {
  ctx.derived.chaseDistance = chaseDistance(ctx.player.boostT > 0, ctx.player.speed);
  ctx.derived.chaseRoll = chaseRoll(ctx.player.driftDir || 0, ctx.player.drifting);
}
return { MODULE, chaseDistance, chaseRoll, tick };
})();
