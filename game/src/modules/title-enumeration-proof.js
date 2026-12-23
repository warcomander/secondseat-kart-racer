SS.modules['title-enumeration-proof'] = (() => {
// Every number in the title is a live system: 6 cups, 24 causeways,
// 16 karts, 12 items, 3 laps — counted here from the data itself.
const { CUPS, LAPS_PER_RACE } = SS.core.circuits;
const { RACERS } = SS.core.racers;
const { ITEM_IDS } = SS.core.items;
const MODULE = 'title-enumeration-proof';
function enumeration() {
  const circuits = CUPS.reduce((n, c) => n + c.circuits.length, 0);
  return `WAKESTEAL GP · ${RACERS.length} KARTS · ${circuits} CIRCUITS · ${ITEM_IDS.length} COMEBACK ITEMS · ${CUPS.length} CUPS · ${LAPS_PER_RACE} LAPS`;
}
function tick(ctx) { ctx.derived.enumeration = enumeration(); }
return { MODULE, enumeration, tick };
})();
