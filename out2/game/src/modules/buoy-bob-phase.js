SS.modules['buoy-bob-phase'] = (() => {
// Channel buoys bob on the harbour swell, each with its own phase so the
// water edge of the causeway never looks frozen.
const MODULE = 'buoy-bob-phase';
function buoyHeight(time, index) {
  return Math.sin(time * 1.7 + index * 1.31) * 0.32;
}
function tick(ctx) {
  ctx.derived.buoyPhase = buoyHeight(ctx.race.time, 0);
}
return { MODULE, buoyHeight, tick };
})();
