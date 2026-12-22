SS.modules['drift-mini-boost-tiers'] = (() => {
// Two drift tiers: hold the slide past each threshold, release for the
// mini-boost. Tier 2 is worth roughly a half-filled sling.
const MODULE = 'drift-mini-boost-tiers';
const TIER_SECONDS = [0.7, 1.6];
function driftTier(driftSeconds) {
  if (driftSeconds >= TIER_SECONDS[1]) return 2;
  if (driftSeconds >= TIER_SECONDS[0]) return 1;
  return 0;
}
function tierBoostSeconds(tier) { return tier === 2 ? 1.5 : tier === 1 ? 0.8 : 0; }
function tick(ctx) {
  ctx.derived.driftTier = driftTier(ctx.player.driftT || 0);
}
return { MODULE, TIER_SECONDS, driftTier, tierBoostSeconds, tick };
})();
