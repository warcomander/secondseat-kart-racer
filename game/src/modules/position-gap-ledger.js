SS.modules['position-gap-ledger'] = (() => {
// Positions and gaps: ranked by progress, gaps priced in seconds at the
// chasing kart's speed — the +0.4s the banner argues about.
const MODULE = 'position-gap-ledger';
function rankKarts(karts) {
  return [...karts].sort((a, b) => {
    if (a.finishOrder && b.finishOrder) return a.finishOrder - b.finishOrder;
    if (a.finishOrder) return -1;
    if (b.finishOrder) return 1;
    return b.prog - a.prog;
  });
}
function gapSeconds(ahead, behind) {
  const v = Math.max(6, behind.speed || 20);
  return Math.max(0, (ahead.prog - behind.prog) / v);
}
function tick(ctx) {
  const order = rankKarts(ctx.race.karts);
  ctx.derived.order = order;
  const i = order.indexOf(ctx.player);
  ctx.derived.gapAhead = i > 0 ? gapSeconds(order[i - 1], ctx.player) : 0;
  ctx.derived.gapBehind = i < order.length - 1 ? gapSeconds(ctx.player, order[i + 1]) : 0;
}
return { MODULE, rankKarts, gapSeconds, tick };
})();
