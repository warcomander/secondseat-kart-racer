SS.modules['lap-counter-crossing'] = (() => {
// Lap counting from raw progress metres: lap = floor(prog / length) + 1,
// clamped to the 3-lap race, with the crossing flash timed from here.
const MODULE = 'lap-counter-crossing';
function lapOf(prog, trackLength, laps) {
  return Math.max(1, Math.min(laps, Math.floor(Math.max(0, prog) / trackLength) + 1));
}
function lapFraction(prog, trackLength) {
  const m = ((prog % trackLength) + trackLength) % trackLength;
  return m / trackLength;
}
function tick(ctx) {
  ctx.derived.lap = lapOf(ctx.player.prog, ctx.race.trackLength, ctx.race.laps);
  ctx.derived.lapFraction = lapFraction(ctx.player.prog, ctx.race.trackLength);
}
return { MODULE, lapOf, lapFraction, tick };
})();
