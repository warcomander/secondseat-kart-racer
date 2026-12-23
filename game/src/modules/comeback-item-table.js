SS.modules['comeback-item-table'] = (() => {
// Reads the position-weighted comeback table: strong items flow to the
// back of the grid, the leader draws defence only.
const { drawItem, ITEMS } = SS.core.items;
const MODULE = 'comeback-item-table';
function itemForPosition(position, rng) { return drawItem(position, rng); }
function strongestDraw(position) {
  return position >= 12 ? 'ROCKETS / WHIRLPOOL' : position >= 7 ? 'HORN / MAGNET' : position >= 4 ? 'GULLS / ANCHOR' : 'SLICK / SAIL';
}
function tick(ctx) {
  ctx.derived.itemDrawHint = strongestDraw(ctx.player.position);
  ctx.derived.heldItemDef = ctx.player.item ? ITEMS[ctx.player.item] : null;
}
return { MODULE, itemForPosition, strongestDraw, tick };
})();
