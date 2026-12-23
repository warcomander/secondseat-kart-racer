SS.modules['grid-16-stagger'] = (() => {
// Sixteen-kart stagger: 8 rows of 2, player P7; row depth feeds the
// countdown camera so the whole grid reads in one frame.
const MODULE = 'grid-16-stagger';
function gridShape(kartCount) {
  return { rows: Math.ceil(kartCount / 2), cols: 2, depthM: Math.ceil(kartCount / 2) * 9 };
}
function tick(ctx) {
  const shape = gridShape(ctx.race.karts.length);
  ctx.derived.gridRows = shape.rows;
  ctx.derived.gridDepthM = shape.depthM;
}
return { MODULE, gridShape, tick };
})();
