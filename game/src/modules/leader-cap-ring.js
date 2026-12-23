SS.modules['leader-cap-ring'] = (() => {
// Leader cap ring: the leader's capped top speed in km/h, printed on the
// NO WAKE tag and the HUD so the inversion reads as a number, not a slogan.
const MODULE = 'leader-cap-ring';
function capKmh(keelLevel) { const top = SS.modules['leader-engine-cap'].LEADER_TOP_MS; return Math.round((top + (keelLevel || 0) * 0.7) * 3.6); }
function tick(ctx) {
  ctx.derived.leaderCapKmh = capKmh(ctx.race.refit.keel);
  const order = ctx.derived.order || ctx.race.karts;
  ctx.derived.cappedKart = order[0] ? order[0].name : '';
}
return { MODULE, capKmh, tick };
})();
