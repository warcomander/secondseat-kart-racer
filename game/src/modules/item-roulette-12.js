SS.modules['item-roulette-12'] = (() => {
const MODULE = 'item-roulette-12';
// The 12-item roulette strip: every item in the game with the held one
// lit, so the field's full arsenal reads at a glance.
const { ITEMS, ITEM_IDS } = SS.core.items;
function roulette(heldId) {
  return ITEM_IDS.map((id) => ({ id, icon: ITEMS[id].icon, name: ITEMS[id].name, held: id === heldId }));
}
function tick(ctx) { ctx.derived.roulette = roulette(ctx.player.item); }
return { MODULE, roulette, tick };
})();
