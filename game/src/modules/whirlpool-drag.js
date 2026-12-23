SS.modules['whirlpool-drag'] = (() => {
const MODULE = 'whirlpool-drag';
// Whirlpool: a dragging eddy dropped astern that taxes every kart
// behind you until it spins itself out.
const WHIRLPOOL_SECONDS = 5;
const WHIRLPOOL_DRAG_MS = 4.2;
function tick(ctx) {
  ctx.derived.whirlpoolActive = ctx.race.hazards.some((h) => h.kind === 'whirlpool' && ctx.race.time <= h.expires);
}
return { MODULE, WHIRLPOOL_SECONDS, WHIRLPOOL_DRAG_MS, tick };
})();
