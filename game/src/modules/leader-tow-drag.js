SS.modules['leader-tow-drag'] = (() => {
const MODULE = 'leader-tow-drag';
// Every kart riding the leader's wake drags the leader down: first
// place literally tows the pack, priced in km/h on the HUD.
function dragKmh(riders) { return Math.min(14, riders * 3.5); }
function ridersBehind(race) {
  const leader = race.karts.find((k) => k.position === 1);
  if (!leader) return 0;
  return race.karts.filter((k) => k !== leader && (k.wakeAlignment || 0) > 0.25
    && leader.prog - k.prog > 0 && leader.prog - k.prog < 26).length;
}
function tick(ctx) {
  const riders = ridersBehind(ctx.race);
  ctx.derived.towRiders = riders;
  ctx.derived.leaderDragKmh = dragKmh(riders);
}
return { MODULE, dragKmh, ridersBehind, tick };
})();
