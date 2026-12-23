SS.core.items = (() => {
// Twelve comeback items. Each reads before it hits: icon, colour and a warning
// line the HUD shows while the item is armed in the slot.
const ITEMS = {
  tide:   { id: 'tide',   name: 'TIDE SURGE',   icon: '~', color: '#19c2e6', warn: 'wave boost, rides over the wake', power: 3 },
  gulls:  { id: 'gulls',  name: 'GULL FLOCK',   icon: 'Y', color: '#ffffff', warn: 'blinds the kart ahead for 2s', power: 4 },
  slick:  { id: 'slick',  name: 'BARNACLE SLICK', icon: 'o', color: '#7fe870', warn: 'dropped behind: next kart slides', power: 2 },
  horn:   { id: 'horn',   name: 'FOG HORN',     icon: '!', color: '#ffd23f', warn: 'nearest rival spins exactly once', power: 5 },
  anchor: { id: 'anchor', name: 'ANCHOR DROP',  icon: 'A', color: '#b8c4d0', warn: 'heavy hazard, blocks half the causeway', power: 4 },
  sail:   { id: 'sail',   name: 'SPARE SAIL',   icon: 'S', color: '#ffb3d9', warn: 'shield + a wider wake to ride', power: 2 },
  rocket: { id: 'rocket', name: 'TWIN ROCKETS', icon: 'R', color: '#e63b2e', warn: 'boost + the kart ahead spins once', power: 5 },
  magnet: { id: 'magnet', name: 'TOW MAGNET',   icon: 'M', color: '#7a4fd0', warn: 'snaps you into the wake: sling +45%', power: 4 },
  crab:   { id: 'crab',   name: 'CRAB CLAW',    icon: 'C', color: '#f28c13', warn: 'clamps the kart ahead: it slides wide', power: 3 },
  lantern:{ id: 'lantern',name: 'LANTERN FLARE',icon: 'L', color: '#ffd23f', warn: 'blinds every rival ahead for 2s', power: 4 },
  whirl:  { id: 'whirl',  name: 'WHIRLPOOL',    icon: 'W', color: '#12b5a5', warn: 'dropped behind: spins the next kart', power: 4 },
  tail:   { id: 'tail',   name: 'TAILWIND',     icon: 'T', color: '#98c1d9', warn: 'long boost + shield while it blows', power: 3 },
};
const ITEM_IDS = Object.keys(ITEMS);
// Position-weighted comeback table: the back of the grid draws the strong
// items, the leader only ever draws defence. Index = race position 1..16.
const COMEBACK_TABLE = [
  ['slick', 'sail'],
  ['slick', 'sail', 'tide'],
  ['tide', 'slick', 'sail'],
  ['tide', 'crab', 'slick'],
  ['gulls', 'tide', 'crab'],
  ['gulls', 'anchor', 'magnet'],
  ['anchor', 'gulls', 'horn'],
  ['horn', 'anchor', 'lantern'],
  ['horn', 'magnet', 'anchor'],
  ['horn', 'tide', 'whirl'],
  ['magnet', 'horn', 'gulls'],
  ['tide', 'horn', 'anchor'],
  ['rocket', 'magnet', 'tail'],
  ['rocket', 'lantern', 'whirl'],
  ['rocket', 'tail', 'magnet'],
  ['rocket', 'whirl', 'lantern'],
];
function drawItem(position, rng) {
  const row = COMEBACK_TABLE[Math.max(0, Math.min(15, position - 1))];
  return row[Math.floor(rng() * row.length) % row.length];
}
return { ITEMS, ITEM_IDS, COMEBACK_TABLE, drawItem };
})();
