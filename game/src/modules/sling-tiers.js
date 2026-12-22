SS.modules['sling-tiers'] = (() => {
// Sling tiers: the wake charge pays out in three named tiers, so the
// hold-or-pass call always has a price tag: T1 +14, T2 +26, T3 +38 km/h.
const MODULE = 'sling-tiers';
function slingTier(sling) {
  if (sling >= 80) return 3;
  if (sling >= 55) return 2;
  if (sling >= 30) return 1;
  return 0;
}
function tierKmh(tier) { return [0, 14, 26, 38][tier] || 0; }
function tick(ctx) {
  ctx.derived.slingTier = slingTier(ctx.player.sling);
  ctx.derived.slingTierKmh = tierKmh(ctx.derived.slingTier);
}
return { MODULE, slingTier, tierKmh, tick };
})();
