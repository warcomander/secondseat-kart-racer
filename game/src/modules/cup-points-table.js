SS.modules['cup-points-table'] = (() => {
// Cup points per finishing place across the 4 races of a cup; the cup
// table on the debrief is this ledger summed.
const MODULE = 'cup-points-table';
const POINTS_BY_PLACE = [25, 20, 16, 13, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0];
function cupPoints(position) { return POINTS_BY_PLACE[position - 1] || 0; }
function tick(ctx) {
  ctx.derived.cupPointsNow = cupPoints(ctx.player.position);
}
return { MODULE, POINTS_BY_PLACE, cupPoints, tick };
})();
