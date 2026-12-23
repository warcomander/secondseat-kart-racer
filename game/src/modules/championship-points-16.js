SS.modules['championship-points-16'] = (() => {
const MODULE = 'championship-points-16';
// Championship points for all 16 places, banked the moment each kart
// crosses the line — the cup table is this ledger summed over races.
const CHAMP_POINTS = [25, 20, 16, 13, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0];
function champPoints(position) { return CHAMP_POINTS[position - 1] || 0; }
function tick(ctx) { ctx.derived.champPointsNow = champPoints(ctx.player.position); }
return { MODULE, CHAMP_POINTS, champPoints, tick };
})();
