SS.modules['item-roulette-12'] = (() => {
// Item roulette: all 12 comeback items as a strip under the item card,
// rotating highlight while a box is being opened; the held item is ringed.
const { ITEMS, ITEM_IDS } = SS.core.items;
const MODULE = 'item-roulette-12';
function roulette(time, heldId) {
  const spin = Math.floor(time * 6) % ITEM_IDS.length;
  return ITEM_IDS.map((id, i) => ({
    id, icon: ITEMS[id].icon, color: ITEMS[id].color,
    name: ITEMS[id].name, lit: i === spin, held: id === heldId,
  }));
}
function tick(ctx) {
  ctx.derived.roulette = roulette(ctx.race.time, ctx.player.item);
  ctx.derived.rouletteCount = ITEM_IDS.length;
}
return { MODULE, roulette, tick };
})();
