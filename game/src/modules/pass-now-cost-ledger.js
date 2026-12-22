SS.modules['pass-now-cost-ledger'] = (() => {
// What passing right now costs, priced in km/h: the tow you throw away,
// the leader cap you inherit, and becoming the item target.
const MODULE = 'pass-now-cost-ledger';
function passNowCost(charge, gapSeconds) {
  const towThrown = Math.round(charge * 0.38);
  const capCost = gapSeconds < 0.8 ? 18 : 9;
  return { towThrown, capCost, verdict: charge >= 70 ? 'HOLD' : charge >= 40 ? 'YOUR CALL' : 'PASS' };
}
function tick(ctx) {
  ctx.derived.passCost = passNowCost(ctx.player.sling, ctx.player.gapAheadSec || 9);
}
return { MODULE, passNowCost, tick };
})();
