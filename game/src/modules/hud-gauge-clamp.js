SS.modules['hud-gauge-clamp'] = (() => {
// HUD gauges never lie past their rails: sling, speed and gap readouts
// clamp to the ranges the poster layout was drawn for.
const MODULE = 'hud-gauge-clamp';
function clampPercent(v) { return Math.max(0, Math.min(100, v)); }
function speedKmh(speedMs) { return Math.round(Math.max(0, speedMs) * 3.6); }
function tick(ctx) {
  ctx.derived.slingPercent = clampPercent(ctx.player.sling);
  ctx.derived.towPercent = clampPercent(ctx.player.towMeter || 0);
  ctx.derived.speedKmh = speedKmh(ctx.player.speed);
}
return { MODULE, clampPercent, speedKmh, tick };
})();
