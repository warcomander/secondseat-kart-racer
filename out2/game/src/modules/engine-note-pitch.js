SS.modules['engine-note-pitch'] = (() => {
// Procedural engine note: pitch follows revs, revs follow speed and
// throttle, and the sling release bends the note up a fifth.
const MODULE = 'engine-note-pitch';
function engineHz(speedMs, throttle, boosting) {
  const base = 55 + speedMs * 4.6 + throttle * 26;
  return boosting ? base * 1.5 : base;
}
function tick(ctx) {
  ctx.derived.engineHz = engineHz(ctx.player.speed, ctx.player.throttle || 0, ctx.player.boostT > 0);
}
return { MODULE, engineHz, tick };
})();
