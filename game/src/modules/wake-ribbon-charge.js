SS.modules['wake-ribbon-charge'] = (() => {
// Riding a rival's wake charges the sling. Charge rate peaks dead astern
// at tow distance and fades as you drift out of alignment.
const MODULE = 'wake-ribbon-charge';
function wakeAlignment(gapMeters, lateralDiff) {
  if (gapMeters < 3.5 || gapMeters > 24) return 0;
  const distFit = 1 - Math.abs(gapMeters - 11) / 15;
  const latFit = Math.max(0, 1 - Math.abs(lateralDiff) / 0.52);
  return Math.max(0, Math.min(1, distFit)) * latFit;
}
function chargeRate(alignment, sailWidth) {
  return alignment * 34 * (sailWidth || 1); // percent per second
}
function tick(ctx) {
  const p = ctx.player;
  ctx.derived.wakeAlignment = p.wakeAlignment || 0;
  ctx.derived.wakeChargeRate = chargeRate(ctx.derived.wakeAlignment, p.sailWidth);
}
return { MODULE, wakeAlignment, chargeRate, tick };
})();
