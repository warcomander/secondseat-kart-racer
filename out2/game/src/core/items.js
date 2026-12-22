SS.core.items = (() => {
// Six comeback items. Each reads before it hits: icon, colour and a warning
// line the HUD shows while the item is armed in the slot.
const ITEMS = {
  tide:   { id: 'tide',   name: 'TIDE SURGE',   icon: '~', color: '#19c2e6', warn: 'wave boost, rides over the wake', power: 3 },
  gulls:  { id: 'gulls',  name: 'GULL FLOCK',   icon: 'Y', color: '#ffffff', warn: 'blinds the kart ahead for 2s', power: 4 },
  slick:  { id: 'slick',  name: 'BARNACLE SLICK', icon: 'o', color: '#7fe870', warn: 'dropped behind: next kart slides', power: 2 },
  horn:   { id: 'horn',   name: 'FOG HORN',     icon: '!', color: '#ffd23f', warn: 'nearest rival spins exactly once', power: 5 },
  anchor: { id: 'anchor', name: 'ANCHOR DROP',  icon: 'A', color: '#b8c4d0', warn: 'heavy hazard, blocks half the causeway', power: 4 },
  sail:   { id: 'sail',   name: 'SPARE SAIL',   icon: 'S', color: '#ffb3d9', warn: 'shield + a wider wake to ride', power: 2 },
};
const ITEM_IDS = Object.keys(ITEMS);
// Position-weighted comeback table: the back of the grid draws the strong
// items, the leader only ever draws defence. Index = race position 1..12.
const COMEBACK_TABLE = [
  ['slick', 'sail'],
  ['slick', 'sail', 'tide'],
  ['tide', 'slick', 'sail'],
  ['tide', 'gulls', 'slick'],
  ['gulls', 'tide', 'anchor'],
  ['gulls', 'anchor', 'tide'],
  ['anchor', 'gulls', 'horn'],
  ['horn', 'anchor', 'gulls'],
  ['horn', 'tide', 'anchor'],
  ['horn', 'tide', 'gulls'],
  ['tide', 'horn', 'gulls'],
  ['tide', 'horn', 'anchor'],
];
function drawItem(position, rng) {
  const row = COMEBACK_TABLE[Math.max(0, Math.min(11, position - 1))];
  return row[Math.floor(rng() * row.length) % row.length];
}
return { ITEMS, ITEM_IDS, COMEBACK_TABLE, drawItem };
})();
