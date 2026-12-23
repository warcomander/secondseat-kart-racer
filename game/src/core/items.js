SS.core.items = (() => {
// Twelve comeback items. Each reads before it hits: icon, colour and a
// warning line the HUD shows while the item is armed in the slot.
const ITEMS = {
  tide:     { id: 'tide',     name: 'TIDE SURGE',     icon: '~', color: '#19c2e6', warn: 'wave boost, rides over the wake', power: 3 },
  gulls:    { id: 'gulls',    name: 'GULL FLOCK',     icon: 'Y', color: '#ffffff', warn: 'blinds the kart ahead for 2s', power: 4 },
  slick:    { id: 'slick',    name: 'BARNACLE SLICK', icon: 'o', color: '#7fe870', warn: 'dropped behind: next kart slides, breaks sail shields', power: 2 },
  horn:     { id: 'horn',     name: 'FOG HORN',       icon: '!', color: '#ffd23f', warn: 'nearest rival spins exactly once', power: 5 },
  anchor:   { id: 'anchor',   name: 'ANCHOR DROP',    icon: 'A', color: '#b8c4d0', warn: 'heavy hazard, blocks half the causeway', power: 4 },
  sail:     { id: 'sail',     name: 'SPARE SAIL',     icon: 'S', color: '#ffb3d9', warn: 'shield + a wider wake to ride', power: 2 },
  rockets:  { id: 'rockets',  name: 'TWIN ROCKETS',   icon: 'R', color: '#e63b2e', warn: 'two rockets hunt the kart ahead', power: 5 },
  magnet:   { id: 'magnet',   name: 'TOW MAGNET',     icon: 'M', color: '#7a4fd0', warn: 'latches the towrope: +45 km/h pull', power: 4 },
  crab:     { id: 'crab',     name: 'CRAB CLAW',      icon: 'C', color: '#f28c13', warn: 'pinches the kart ahead sideways', power: 3 },
  lantern:  { id: 'lantern',  name: 'LANTERN FLARE',  icon: 'L', color: '#ffe9a8', warn: 'burns off blindness, lights the gate', power: 2 },
  whirlpool:{ id: 'whirlpool',name: 'WHIRLPOOL',      icon: '@', color: '#12b5a5', warn: 'drags the whole pack behind you', power: 5 },
  tailwind: { id: 'tailwind', name: 'TAILWIND',       icon: '>', color: '#9fe870', warn: 'clean boost, no wake needed', power: 3 },
};
const ITEM_IDS = Object.keys(ITEMS);
// Position-weighted comeback table: the back of the grid draws the strong
// items, the leader only ever draws defence. Index = race position 1..16.
const COMEBACK_TABLE = [
  ['slick', 'sail', 'lantern'],
  ['slick', 'sail', 'tide'],
  ['tide', 'slick', 'tailwind'],
  ['tide', 'gulls', 'slick'],
  ['gulls', 'tide', 'anchor'],
  ['gulls', 'anchor', 'crab'],
  ['anchor', 'gulls', 'horn'],
  ['horn', 'anchor', 'magnet'],
  ['horn', 'tide', 'rockets'],
  ['horn', 'magnet', 'gulls'],
  ['tide', 'horn', 'rockets'],
  ['rockets', 'horn', 'whirlpool'],
  ['whirlpool', 'rockets', 'magnet'],
  ['whirlpool', 'tide', 'horn'],
  ['rockets', 'whirlpool', 'tailwind'],
  ['whirlpool', 'rockets', 'horn'],
];
function drawItem(position, rng) {
  const row = COMEBACK_TABLE[Math.max(0, Math.min(15, position - 1))];
  return row[Math.floor(rng() * row.length) % row.length];
}
return { ITEMS, ITEM_IDS, COMEBACK_TABLE, drawItem };
})();
