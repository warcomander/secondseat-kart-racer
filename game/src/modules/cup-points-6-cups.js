SS.modules['cup-points-6-cups'] = (() => {
// Six-cup championship ledger: points banked per cup from board results,
// so the 24-cell board is a season, not a menu.
const { CUPS } = SS.core.circuits;
const MODULE = 'cup-points-6-cups';
function cupLedger(results) {
  return CUPS.map((cup, ci) => {
    let done = 0;
    for (let ri = 0; ri < 4; ri++) if (results[ci * 4 + ri]) done++;
    return { cup: cup.name, done, of: 4 };
  });
}
function tick(ctx) {
  ctx.derived.cupLedger = cupLedger(ctx.race.boardResults || []);
  ctx.derived.cupsTotal = CUPS.length;
}
return { MODULE, cupLedger, tick };
})();
