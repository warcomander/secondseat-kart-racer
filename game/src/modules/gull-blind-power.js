SS.modules['gull-blind-power'] = (() => {
const MODULE = 'gull-blind-power';
// POWER 4 GULL BLIND (weakness: BLIND IN FOG TOO). In a fog bank the
// flock cannot tell karts apart and half the blindness lands on you.
const GULL_BLIND_SECONDS = 2.5;
function reflectedBlind(inFog) { return inFog ? GULL_BLIND_SECONDS / 2 : 0; }
function tick(ctx) {
  ctx.derived.gullFogRisk = !!(ctx.derived.inFogBank);
  ctx.derived.gullReflect = reflectedBlind(ctx.derived.inFogBank);
}
return { MODULE, GULL_BLIND_SECONDS, reflectedBlind, tick };
})();
