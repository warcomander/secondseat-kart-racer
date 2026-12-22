SS.modules['item-warning-telegraph'] = (() => {
// Items read before they hit: a held horn or gull flock shows its target
// name over the victim before it is ever fired.
const MODULE = 'item-warning-telegraph';
function telegraphFor(item, targetName) {
  if (!item) return '';
  if (item === 'horn' && targetName) return `FOG HORN -> ${targetName} SPINS ONCE`;
  if (item === 'gulls') return 'GULL FLOCK -> KART AHEAD BLINDED 2s';
  return '';
}
function tick(ctx) {
  ctx.derived.telegraph = telegraphFor(ctx.player.item, ctx.derived.hornTargetName);
}
return { MODULE, telegraphFor, tick };
})();
