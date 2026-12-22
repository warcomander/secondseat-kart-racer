SS.modules['spare-sail-shield'] = (() => {
// Spare sail: one-hit shield that also widens your wake, so the kart
// behind you charges faster — defence with a price in tow given away.
const MODULE = 'spare-sail-shield';
function sailWidthFor(shielded, refitSail) {
  return (shielded ? 1.45 : 1) * (1 + (refitSail || 0) * 0.16);
}
function tick(ctx) {
  ctx.derived.sailWidth = sailWidthFor(ctx.player.shield, ctx.race.refit.sail);
}
return { MODULE, sailWidthFor, tick };
})();
