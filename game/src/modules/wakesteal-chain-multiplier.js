SS.modules['wakesteal-chain-multiplier'] = (() => {
// Wakesteal chain multiplier: consecutive sling releases without a spin
// stack x1..x5; the multiplier widens the stolen tow lane and is printed
// on the cover banner and the HUD chain chip.
const MODULE = 'wakesteal-chain-multiplier';
function chainMult(releases, spinT) {
  if (spinT > 0) return 1;
  return Math.max(1, Math.min(5, 1 + Math.floor(releases / 1)));
}
function tick(ctx) {
  const p = ctx.player;
  ctx.derived.chainMult = chainMult(p.slingReleases, p.spinT);
  ctx.derived.chainLaneWidth = 1 + (ctx.derived.chainMult - 1) * 0.14;
}
return { MODULE, chainMult, tick };
})();
