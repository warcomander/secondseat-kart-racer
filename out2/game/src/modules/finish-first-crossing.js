SS.modules['finish-first-crossing'] = (() => {
// The finish you can cross first: 3 laps of progress, then the order is
// frozen by crossing time and the debrief takes over.
const MODULE = 'finish-first-crossing';
function hasFinished(prog, trackLength, laps) { return prog >= trackLength * laps; }
function tick(ctx) {
  ctx.derived.playerFinished = hasFinished(ctx.player.prog, ctx.race.trackLength, ctx.race.laps);
  ctx.derived.finishers = ctx.race.karts.filter((k) => k.finished).length;
}
return { MODULE, hasFinished, tick };
})();
