SS.modules['causeway-edge-lamps'] = (() => {
// Harbour lamps along the causeway edge brighten as the sunset deepens,
// keeping the track edge readable on the last lap.
const MODULE = 'causeway-edge-lamps';
function lampGlow(sunset) { return 0.25 + sunset * 0.75; }
function tick(ctx) {
  ctx.derived.lampGlow = lampGlow(ctx.derived.sunset || 0);
}
return { MODULE, lampGlow, tick };
})();
