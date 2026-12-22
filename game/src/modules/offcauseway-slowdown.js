SS.modules['offcauseway-slowdown'] = (() => {
// The causeway edge is honest: run wide onto the wet shoulder and the
// harbour water drags you down until you steer back onto the stones.
const MODULE = 'offcauseway-slowdown';
function shoulderDrag(lat) {
  const over = Math.abs(lat) - 0.92;
  return over > 0 ? Math.min(14, over * 46) : 0;
}
function tick(ctx) {
  ctx.derived.shoulderDrag = shoulderDrag(ctx.player.lat);
}
return { MODULE, shoulderDrag, tick };
})();
