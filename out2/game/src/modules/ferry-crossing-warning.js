SS.modules['ferry-crossing-warning'] = (() => {
// The Pellharbour ferry crosses behind the causeway on its own timetable;
// its horn is harbour dressing, never a hazard on the racing line.
const MODULE = 'ferry-crossing-warning';
function ferryProgress(time) { return (time % 90) / 90; }
function tick(ctx) {
  ctx.derived.ferryProgress = ferryProgress(ctx.race.time);
}
return { MODULE, ferryProgress, tick };
})();
