SS.modules['wake-ribbon-width'] = (() => {
// Wake ribbon width on screen: the visible tow lane widens with the
// spare sail and the sail refit, narrows as the charge is spent.
const MODULE = 'wake-ribbon-width';
function ribbonWidthMeters(sailWidth, alignment) {
  return 1.5 * (sailWidth || 1) * (0.6 + 0.4 * (alignment || 0));
}
function tick(ctx) {
  ctx.derived.ribbonWidth = ribbonWidthMeters(ctx.derived.sailWidth, ctx.derived.wakeAlignment);
}
return { MODULE, ribbonWidthMeters, tick };
})();
