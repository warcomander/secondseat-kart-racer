SS.modules['power-cost-ledger'] = (() => {
const MODULE = 'power-cost-ledger';
// Spending is priced: each power costs meter, so a full bar is a choice
// between one gull blind or a chain of cheaper powers.
const { POWERS } = SS.core.powers;
function affordable(meter) { return POWERS.filter((p) => meter >= p.unlock && meter >= p.cost).map((p) => p.id); }
function tick(ctx) {
  ctx.derived.affordablePowers = affordable(ctx.player.towMeter || 0);
  ctx.derived.powersSpent = ctx.player.powersUsed || 0;
}
return { MODULE, affordable, tick };
})();
