SS.modules['surface-grip-table'] = (() => {
// Surfaces change the driving: wet cobble slides, sand dust drags, dry
// tarmac bites. Grip % is printed on the HUD so the lesson is visible.
const MODULE = 'surface-grip-table';
const SURFACES = {
  'wet cobble': { grip: 0.86, drag: 0.4, spray: 1 },
  'sand dust': { grip: 0.9, drag: 0.9, spray: 0.5 },
  'dry tarmac': { grip: 1.0, drag: 0.1, spray: 0.15 },
};
function surfaceOf(circuit) { return SURFACES[circuit.surface] || SURFACES['dry tarmac']; }
function tick(ctx) {
  ctx.derived.surface = surfaceOf(ctx.race.circuit);
  ctx.derived.gripPercent = Math.round(ctx.race.circuit.grip * 100);
}
return { MODULE, SURFACES, surfaceOf, tick };
})();
