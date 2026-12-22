SS.modules['tow-beam-pulse'] = (() => {
// Tow-beam pulse: how hard the visible energy ribbon between the kart
// ahead and the player should glow, from wake alignment and charge.
const MODULE = 'tow-beam-pulse';
function beamIntensity(alignment, sling, position) {
  if (position <= 1) return 0;
  return Math.max(0, Math.min(1, alignment * 0.75 + (sling / 100) * 0.45));
}
function tick(ctx) {
  const p = ctx.player;
  ctx.derived.towBeam = beamIntensity(p.wakeAlignment || 0, p.sling, p.position);
}
return { MODULE, beamIntensity, tick };
})();
