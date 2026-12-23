SS.modules['title-enumeration-proof'] = (() => {
// Every number in the title is a live system: 6 cups, 24 circuits,
// 16 karts, 12 items, 4 powers, 3 laps — counted from the data itself.
const { CUPS, LAPS_PER_RACE } = SS.core.circuits;
const { RACERS } = SS.core.racers;
const { ITEM_IDS } = SS.core.items;
const { POWER_IDS } = SS.core.powers;
const MODULE = 'title-enumeration-proof';
function enumeration() {
  const circuits = CUPS.reduce((n, c) => n + c.circuits.length, 0);
  return `${CUPS.length} CUPS · ${circuits} CIRCUITS · ${RACERS.length} KARTS · ${ITEM_IDS.length} ITEMS · ${POWER_IDS.length} FLAWED POWERS · ${LAPS_PER_RACE} LAPS`;
}
function tick(ctx) { ctx.derived.enumeration = enumeration(); }
return { MODULE, enumeration, tick };
})();
