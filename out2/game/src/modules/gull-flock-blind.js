SS.modules['gull-flock-blind'] = (() => {
// The gull flock: harbour gulls mob the kart ahead, blinding its line
// for two seconds. It reads from far off — white wings, loud shadows.
const MODULE = 'gull-flock-blind';
const BLIND_SECONDS = 2.0;
function blindSpeedFactor(blindT) { return blindT > 0 ? 0.72 : 1; }
function tick(ctx) {
  ctx.derived.blindFactor = blindSpeedFactor(ctx.player.blindT || 0);
  ctx.derived.gullsActive = ctx.race.karts.some((k) => (k.blindT || 0) > 0);
}
return { MODULE, BLIND_SECONDS, blindSpeedFactor, tick };
})();
