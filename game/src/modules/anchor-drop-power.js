SS.modules['anchor-drop-power'] = (() => {
const MODULE = 'anchor-drop-power';
// POWER 1 ANCHOR DROP (weakness: SLOW IN CORNERS). The anchor crushes
// the rival ahead, then drags on your own keel through every bend.
const ANCHOR_DRAG_SECONDS = 4;
function cornerFactor(anchorDragT) { return anchorDragT > 0 ? 0.68 : 1; }
function tick(ctx) {
  ctx.derived.anchorDrag = (ctx.player.anchorDragT || 0) > 0;
  ctx.derived.anchorCornerFactor = cornerFactor(ctx.player.anchorDragT || 0);
}
return { MODULE, ANCHOR_DRAG_SECONDS, cornerFactor, tick };
})();
