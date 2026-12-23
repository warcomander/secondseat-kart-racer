SS.core.powers = (() => {
// The circular economy in one table: drafting fills the TOW METER, the
// meter unlocks 4 powers, every power carries an explicit weakness
// printed on its HUD card, and spending a power near the tidal gate
// cracks the gate open. Weaknesses are rules the simulator enforces,
// not flavour text.
const POWERS = [
  { id: 'anchor', name: 'ANCHOR DROP', icon: 'A', color: '#b8c4d0', unlock: 25, cost: 25,
    effect: 'drops an anchor on the rival ahead', weakness: 'SLOW IN CORNERS 4s' },
  { id: 'sail', name: 'SAIL SHIELD', icon: 'S', color: '#ffb3d9', unlock: 50, cost: 25,
    effect: 'shield + wider wake for 6s', weakness: 'BREAKS ON BARNACLE' },
  { id: 'tide', name: 'TIDE SURGE', icon: '~', color: '#19c2e6', unlock: 75, cost: 25,
    effect: 'wave boost over the wake', weakness: 'STRAIGHTS ONLY' },
  { id: 'gull', name: 'GULL BLIND', icon: 'Y', color: '#ffffff', unlock: 100, cost: 40,
    effect: 'gulls blind the kart ahead 2.5s', weakness: 'BLIND IN FOG TOO' },
];
const POWER_IDS = POWERS.map((p) => p.id);
function powerById(id) { return POWERS.find((p) => p.id === id) || null; }
function unlockedPowers(meter) { return POWERS.filter((p) => meter >= p.unlock); }
return { POWERS, POWER_IDS, powerById, unlockedPowers };
})();
