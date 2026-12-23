SS.modules['lantern-flare-clear'] = (() => {
const MODULE = 'lantern-flare-clear';
// Lantern flare burns off gull blindness and fog glare instantly and
// lights the tidal gate chip gold for the pack behind.
function tick(ctx) {
  ctx.derived.lanternLit = (ctx.player.lanternT || 0) > 0;
}
return { MODULE, tick };
})();
