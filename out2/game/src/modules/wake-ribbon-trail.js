SS.modules['wake-ribbon-trail'] = (() => {
// Each kart drags a visible wake ribbon astern; the trail length grows
// with speed so the tow lane you must ride is drawn on the water stones.
const MODULE = 'wake-ribbon-trail';
function trailLengthMeters(speedMs) { return 6 + speedMs * 0.55; }
function tick(ctx) {
  ctx.derived.trailLength = trailLengthMeters(ctx.player.speed);
}
return { MODULE, trailLengthMeters, tick };
})();
