SS.modules['sling-release-window'] = (() => {
// The sling only pays out inside its release window: steer out of the wake
// (or fill it) with at least 40% banked and the tow converts to boost.
const MODULE = 'sling-release-window';
const RELEASE_MIN = 40;
function shouldRelease(charge, alignment, wasRiding) {
  if (charge >= 100) return true;
  return wasRiding && alignment < 0.12 && charge >= RELEASE_MIN;
}
function boostSeconds(charge) { return 0.8 + charge / 55; }
function tick(ctx) {
  ctx.derived.slingArmed = ctx.player.sling >= RELEASE_MIN;
  ctx.derived.slingBoostSeconds = boostSeconds(ctx.player.sling);
}
return { MODULE, RELEASE_MIN, shouldRelease, boostSeconds, tick };
})();
