SS.modules['drift-breaks-alignment'] = (() => {
// Drifting is the third road: it charges a mini-boost but breaks wake
// alignment, so the sling stops filling while the kart is sideways.
const MODULE = 'drift-breaks-alignment';
function alignmentWhileDrifting(alignment, drifting) {
  return drifting ? alignment * 0.08 : alignment;
}
function tick(ctx) {
  ctx.derived.effectiveAlignment = alignmentWhileDrifting(ctx.derived.wakeAlignment || 0, ctx.player.drifting);
}
return { MODULE, alignmentWhileDrifting, tick };
})();
