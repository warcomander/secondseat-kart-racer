SS.modules['fog-horn-warning'] = (() => {
// Fog horn: the blast is telegraphed half a second early so the spin
// reads before it hits — the victim hears it coming and can shield.
const MODULE = 'fog-horn-warning';
const HORN_WARN_SECONDS = 0.5;
function hornTarget(karts, user) {
  let best = null; let bestGap = 1e9;
  for (const k of karts) {
    if (k === user || k.finished) continue;
    const gap = k.prog - user.prog;
    if (gap > 2 && gap < 55 && gap < bestGap) { best = k; bestGap = gap; }
  }
  return best;
}
function tick(ctx) {
  const t = hornTarget(ctx.race.karts, ctx.player);
  ctx.derived.hornTargetName = t ? t.name : null;
}
return { MODULE, HORN_WARN_SECONDS, hornTarget, tick };
})();
