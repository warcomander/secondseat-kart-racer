SS.modules['cup-board-matrix-16'] = (() => {
// The 16-cell cup board: 4 cups across, 4 circuits down, each cell a
// causeway with its surface and your best result stamped in it.
const { CUPS } = SS.core.circuits;
const MODULE = 'cup-board-matrix-16';
function boardCells(results) {
  const cells = [];
  CUPS.forEach((cup, ci) => cup.circuits.forEach((c, ri) => {
    cells.push({ cup: cup.name, name: c.name, surface: c.surface, grip: c.grip,
      result: results[ci * 4 + ri] || null, cupIndex: ci, circuitIndex: ri });
  }));
  return cells;
}
function tick(ctx) {
  ctx.derived.boardCells = boardCells(ctx.race.boardResults || []);
  ctx.derived.boardDone = ctx.derived.boardCells.filter((c) => c.result).length;
}
return { MODULE, boardCells, tick };
})();
