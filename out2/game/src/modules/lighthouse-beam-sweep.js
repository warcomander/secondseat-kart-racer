SS.modules['lighthouse-beam-sweep'] = (() => {
// The lighthouse beam sweeps the harbour once every twelve seconds; when
// it crosses the causeway the wet cobble flashes silver.
const MODULE = 'lighthouse-beam-sweep';
function beamAngle(time) { return (time % 12) / 12 * Math.PI * 2; }
function tick(ctx) {
  ctx.derived.beamAngle = beamAngle(ctx.race.time);
}
return { MODULE, beamAngle, tick };
})();
