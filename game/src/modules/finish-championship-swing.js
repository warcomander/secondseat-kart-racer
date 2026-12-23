SS.modules['finish-championship-swing'] = (() => {
const MODULE = 'finish-championship-swing';
// What this finish is worth in the title fight: points you bank minus
// points the championship leader banks from the same race.
function swing(yourPlace, leaderPlace) {
  const pts = SS.modules['championship-points-16'].champPoints;
  return pts(yourPlace) - pts(leaderPlace);
}
function tick(ctx) {
  const table = ctx.derived.championship || [];
  const leaderName = table.length ? table[0].name : null;
  const leaderKart = ctx.race.karts.find((k) => k.name === leaderName);
  ctx.derived.champSwing = swing(ctx.player.position, leaderKart ? leaderKart.position : 1);
}
return { MODULE, swing, tick };
})();
