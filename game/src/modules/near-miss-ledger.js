SS.modules['near-miss-ledger'] = (() => {
// Near misses while riding the wake bank style points for the debrief:
// threading past a rival inside the tow lane is the game's signature move.
const MODULE = 'near-miss-ledger';
function isNearMiss(gapMeters, lateralDiff, speedMs) {
  return Math.abs(gapMeters) < 3 && Math.abs(lateralDiff) > 0.18 && Math.abs(lateralDiff) < 0.4 && speedMs > 24;
}
function tick(ctx) {
  ctx.derived.nearMisses = ctx.player.nearMisses || 0;
}
return { MODULE, isNearMiss, tick };
})();
