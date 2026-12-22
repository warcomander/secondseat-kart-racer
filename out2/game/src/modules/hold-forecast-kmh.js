SS.modules['hold-forecast-kmh'] = (() => {
// The forecast printed on the banner: hold the wake two more seconds and
// the sling pays this many km/h. A full sling pays +38 km/h.
const MODULE = 'hold-forecast-kmh';
function forecastKmh(charge, chargeRatePerSec, holdSeconds) {
  const projected = Math.min(100, charge + (chargeRatePerSec || 26) * (holdSeconds || 2));
  return Math.round(projected * 0.38);
}
function tick(ctx) {
  ctx.derived.holdForecastKmh = forecastKmh(ctx.player.sling, ctx.derived.wakeChargeRate);
  ctx.derived.nowKmh = Math.round(ctx.player.sling * 0.38);
}
return { MODULE, forecastKmh, tick };
})();
