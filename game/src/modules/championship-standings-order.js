SS.modules['championship-standings-order'] = (() => {
const MODULE = 'championship-standings-order';
// The championship table: every racer's banked points, sorted, with the
// gap to the leader — this is the board the debrief reshuffles.
function standings(championship, karts) {
  return karts.map((k) => ({ name: k.name, isPlayer: k.isPlayer, color: k.color,
      points: (championship && championship[k.name]) || 0 }))
    .sort((a, b) => b.points - a.points)
    .map((r, i, arr) => ({ ...r, place: i + 1, gap: arr[0].points - r.points }));
}
function tick(ctx) {
  ctx.derived.championship = standings(ctx.race.championship || {}, ctx.race.karts);
  const you = ctx.derived.championship.find((r) => r.isPlayer);
  ctx.derived.champPlace = you ? you.place : 16;
}
return { MODULE, standings, tick };
})();
