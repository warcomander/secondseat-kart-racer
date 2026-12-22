SS.modules['minimap-projection'] = (() => {
// Projects world points into the minimap card: the causeway outline, the
// tidal gate, item rows and every kart as a coloured dot.
const MODULE = 'minimap-projection';
function projector(points, width, height, pad) {
  let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
  for (const p of points) {
    minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
    minZ = Math.min(minZ, p.z); maxZ = Math.max(maxZ, p.z);
  }
  const sx = (width - pad * 2) / Math.max(1, maxX - minX);
  const sz = (height - pad * 2) / Math.max(1, maxZ - minZ);
  const s = Math.min(sx, sz);
  return (p) => [pad + (p.x - minX) * s, pad + (p.z - minZ) * s];
}
function tick(ctx) {
  ctx.derived.minimapReady = !!ctx.race.minimapPoints;
}
return { MODULE, projector, tick };
})();
