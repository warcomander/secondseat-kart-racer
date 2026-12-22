SS.modules['weather-sunset-clock'] = (() => {
// The harbour sunset deepens lap by lap: sky, sun and lamp glow follow
// the race clock so lap 3 reads later than lap 1.
const MODULE = 'weather-sunset-clock';
function sunsetPhase(lap, lapFraction) {
  return Math.max(0, Math.min(1, ((lap - 1) + lapFraction) / 3));
}
function tick(ctx) {
  ctx.derived.sunset = sunsetPhase(ctx.derived.lap || 1, ctx.derived.lapFraction || 0);
}
return { MODULE, sunsetPhase, tick };
})();
