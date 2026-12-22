SS.modules['boost-speed-lines'] = (() => {
// Boost must read: speed lines, exhaust flame and a widening wake ribbon
// scale with how far past tow speed the kart is travelling.
const MODULE = 'boost-speed-lines';
function speedLineIntensity(speedMs, boosting) {
  if (!boosting) return 0;
  return Math.max(0, Math.min(1, (speedMs - 34) / 12));
}
function tick(ctx) {
  ctx.derived.speedLineIntensity = speedLineIntensity(ctx.player.speed, ctx.player.boostT > 0);
}
return { MODULE, speedLineIntensity, tick };
})();
