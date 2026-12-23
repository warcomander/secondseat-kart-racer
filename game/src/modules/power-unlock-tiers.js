SS.modules['power-unlock-tiers'] = (() => {
const MODULE = 'power-unlock-tiers';
// Meter thresholds unlock the 4 flawed powers at 25/50/75/100.
const { POWERS, unlockedPowers } = SS.core.powers;
function nextUnlock(meter) { return POWERS.find((p) => meter < p.unlock) || null; }
function tick(ctx) {
  const meter = ctx.player.towMeter || 0;
  ctx.derived.unlockedPowers = unlockedPowers(meter).map((p) => p.id);
  const next = nextUnlock(meter);
  ctx.derived.nextPower = next ? { name: next.name, at: next.unlock, weakness: next.weakness } : null;
}
return { MODULE, nextUnlock, tick };
})();
