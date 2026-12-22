SS.modules['final-lap-bell'] = (() => {
// The final-lap bell: lap 3 opens the last argument — hold for one more
// sling or pass now, because there is no later lap to spend it on.
const MODULE = 'final-lap-bell';
function isFinalLap(lap, laps) { return lap >= laps; }
function tick(ctx) {
  ctx.derived.finalLap = isFinalLap(ctx.derived.lap || 1, ctx.race.laps);
}
return { MODULE, isFinalLap, tick };
})();
