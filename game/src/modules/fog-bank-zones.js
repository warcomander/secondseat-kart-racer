SS.modules['fog-bank-zones'] = (() => {
const MODULE = 'fog-bank-zones';
// Fog banks sit on fixed causeway fractions; inside one, gull powers
// reflect and the minimap fog chip lights up.
const FOG_BANKS = [[0.76, 0.9]];
function inFog(fraction) { return FOG_BANKS.some(([a, b]) => fraction >= a && fraction <= b); }
function fractionOf(race, kart) {
  return (((kart.prog % race.trackLength) + race.trackLength) % race.trackLength) / race.trackLength;
}
function tick(ctx) {
  ctx.derived.inFogBank = inFog(fractionOf(ctx.race, ctx.player));
  ctx.derived.fogLabel = ctx.derived.inFogBank ? 'FOG BANK — GULLS BLIND YOU TOO' : '';
}
return { MODULE, FOG_BANKS, inFog, fractionOf, tick };
})();
