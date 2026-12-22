SS.modules['leader-engine-cap'] = (() => {
// The inversion, as a rule: first place has no wake to ride, so the
// leader's engine is capped below tow speed. Second is the fastest seat.
const MODULE = 'leader-engine-cap';
const LEADER_TOP_MS = 32.5;
const TOW_TOP_MS = 37.5;
const BOOST_TOP_MS = 46;
function topSpeedFor(position, boosting, keelLevel) {
  if (boosting) return BOOST_TOP_MS;
  if (position === 1) return LEADER_TOP_MS + (keelLevel || 0) * 0.7;
  return TOW_TOP_MS;
}
function tick(ctx) {
  ctx.derived.leaderCapped = ctx.player.position === 1;
  ctx.derived.topSpeedMs = topSpeedFor(ctx.player.position, ctx.player.boostT > 0, ctx.race.refit.keel);
}
return { MODULE, LEADER_TOP_MS, TOW_TOP_MS, BOOST_TOP_MS, topSpeedFor, tick };
})();
