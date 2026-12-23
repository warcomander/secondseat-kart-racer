SS.modules['shortcut-power-economy'] = (() => {
const MODULE = 'shortcut-power-economy';
// Prices the shortcut in meter: 64 m saved for a 25-point power is the
// trade the banner quotes when you approach a flooded gate.
function metersPerPoint(gainMeters, cost) { return gainMeters / Math.max(1, cost); }
function tick(ctx) {
  ctx.derived.shortcutTrade = 'CRACK GATE: ' + (ctx.derived.shortcutGain || 64) + 'M FOR 25 TOW';
  ctx.derived.shortcutValue = metersPerPoint(ctx.derived.shortcutGain || 64, 25);
}
return { MODULE, metersPerPoint, tick };
})();
