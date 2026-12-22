SS.modules['wake-steal-chain'] = (() => {
// Wake-steal chain: consecutive sling releases without a spin build a
// chain; each link widens the tow lane you can steal from the kart ahead.
const MODULE = 'wake-steal-chain';
function chainTier(releases, spinT) {
  if (spinT > 0) return 0;
  return Math.min(3, Math.floor(releases / 2));
}
function tick(ctx) {
  const p = ctx.player;
  ctx.derived.wakeChain = chainTier(p.slingReleases, p.spinT);
  ctx.derived.wakeChainWidth = 1 + ctx.derived.wakeChain * 0.12;
}
return { MODULE, chainTier, tick };
})();
