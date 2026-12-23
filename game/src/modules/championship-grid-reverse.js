SS.modules['championship-grid-reverse'] = (() => {
const MODULE = 'championship-grid-reverse';
// The championship bites back: next race's grid reverses the top of the
// table, so the points leader starts buried in the pack they must tow.
function reversedSlot(champPlace, gridSize) {
  if (champPlace <= 8) return gridSize - champPlace;
  return champPlace - 1;
}
function tick(ctx) {
  ctx.derived.nextGridSlot = reversedSlot(ctx.derived.champPlace || 16, ctx.race.karts.length);
}
return { MODULE, reversedSlot, tick };
})();
