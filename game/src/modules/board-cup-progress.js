SS.modules['board-cup-progress'] = (() => {
const MODULE = 'board-cup-progress';
// Cup progress across the 24-cell board: circuits done per cup, so the
// debrief shows which cups are banked and which are still open.
function cupProgress(cells) {
  const out = {};
  for (const c of cells || []) {
    out[c.cup] = out[c.cup] || { done: 0, total: 0 };
    out[c.cup].total++;
    if (c.result) out[c.cup].done++;
  }
  return out;
}
function tick(ctx) { ctx.derived.cupProgress = cupProgress(ctx.derived.boardCells); }
return { MODULE, cupProgress, tick };
})();
