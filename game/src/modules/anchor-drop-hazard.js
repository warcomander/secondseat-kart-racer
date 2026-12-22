SS.modules['anchor-drop-hazard'] = (() => {
// Anchor drop: a rusted harbour anchor lands on the causeway and blocks
// half its width. Hitting it scrubs speed hard; the gap is the line.
const MODULE = 'anchor-drop-hazard';
const ANCHOR_SECONDS = 18;
function anchorBlocksLat(hazardLat, kartLat) { return Math.abs(hazardLat - kartLat) < 0.34; }
function tick(ctx) {
  ctx.derived.anchorsLive = ctx.race.hazards.filter((h) => h.kind === 'anchor').length;
}
return { MODULE, ANCHOR_SECONDS, anchorBlocksLat, tick };
})();
