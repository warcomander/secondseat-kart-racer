SS.modules['boost-speed-lines'] = (() => {
// Boost must read: speed lines, exhaust flame and a widening wake ribbon
// scale with how far past tow speed the kart is travelling.
const MODULE = 'boost-speed-lines';
function speedLineIntensity(speedMs, boosting) {
  const base = Math.max(0, Math.min(1, (speedMs - 33) / 11));
  return boosting ? Math.min(1, base + 0.45) : base * 0.85;
}
function tick(ctx) {
  ctx.derived.speedLineIntensity = speedLineIntensity(ctx.player.speed, ctx.player.boostT > 0);
}
return { MODULE, speedLineIntensity, tick };
})();
