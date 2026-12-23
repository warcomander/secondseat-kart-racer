SS.modules['mirror-circuit-flag'] = (() => {
// Mirror flag: half the 24 circuits run mirrored; the HUD prints it so a
// learned racing line must be relearned backwards.
const MODULE = 'mirror-circuit-flag';
function mirrorLabel(circuit) { return circuit.mirror < 0 ? 'MIRROR' : 'NORMAL'; }
function tick(ctx) {
  ctx.derived.mirrorLabel = mirrorLabel(ctx.race.circuit);
  ctx.derived.mirrored = ctx.race.circuit.mirror < 0;
}
return { MODULE, mirrorLabel, tick };
})();
