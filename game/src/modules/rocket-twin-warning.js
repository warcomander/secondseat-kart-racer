SS.modules['rocket-twin-warning'] = (() => {
const MODULE = 'rocket-twin-warning';
// Twin rockets telegraph before they spin: the victim gets a warning
// window to break line or raise a sail.
const ROCKET_WARN_SECONDS = 0.7;
function tick(ctx) {
  ctx.derived.rocketWarn = (ctx.player.rocketWarnT || 0) > 0;
}
return { MODULE, ROCKET_WARN_SECONDS, tick };
})();
