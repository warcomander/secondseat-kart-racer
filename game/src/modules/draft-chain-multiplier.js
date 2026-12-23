SS.modules['draft-chain-multiplier'] = (() => {
const MODULE = 'draft-chain-multiplier';
// Unbroken seconds in a wake build a draft chain x1..x5; the chain
// multiplies tow-meter income and breaks the moment alignment is lost.
function chainFor(rideSeconds) { return Math.max(1, Math.min(5, 1 + Math.floor(rideSeconds / 1.6))); }
function tick(ctx) {
  ctx.derived.draftChain = ctx.player.draftChain || 1;
  ctx.derived.chainLabel = 'CHAIN x' + ctx.derived.draftChain;
}
return { MODULE, chainFor, tick };
})();
