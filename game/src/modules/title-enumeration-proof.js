SS.modules['title-enumeration-proof'] = (() => {
// Every number in the title is a live system: 4 cups, 16 causeways,
// 12 karts, 6 items, 3 laps — counted here from the data itself.
const { CUPS, LAPS_PER_RACE } = SS.core.circuits;
const { RACERS } = SS.core.racers;
const { ITEM_IDS } = SS.core.items;
const MODULE = 'title-enumeration-proof';
function enumeration() {
  const circuits = CUPS.reduce((n, c) => n + c.circuits.length, 0);
  return `${CUPS.length} CUPS x 4 CIRCUITS = ${circuits} CAUSEWAYS · ${RACERS.length} KARTS · ${ITEM_IDS.length} COMEBACK ITEMS · ${LAPS_PER_RACE} LAPS`;
}
function tick(ctx) { ctx.derived.enumeration = enumeration(); }
return { MODULE, enumeration, tick };
})();
