SS.core.circuits = (() => {
// The 24 harbour causeways: 6 cups x 4 circuits. Every circuit is a real
// layout variant (control-point seed, scale, mirror, surface grip) the race
// simulator and the track mesh both read, so the title numbers are systems.
const CUPS = [
  { name: 'LANTERN CUP', circuits: [
    { name: 'Pellharbour Causeway', seed: 11, scale: 1.0, mirror: 1, surface: 'wet cobble', grip: 0.86, sky: 0 },
    { name: 'Gullmarket Straight', seed: 23, scale: 0.92, mirror: -1, surface: 'dry tarmac', grip: 1.0, sky: 1 },
    { name: 'Barnacle Bend', seed: 37, scale: 1.08, mirror: 1, surface: 'wet cobble', grip: 0.84, sky: 2 },
    { name: 'Ferrywait Hairpin', seed: 41, scale: 0.97, mirror: -1, surface: 'sand dust', grip: 0.9, sky: 3 },
  ]},
  { name: 'TIDEGATE CUP', circuits: [
    { name: 'Sluicegate Run', seed: 53, scale: 1.12, mirror: 1, surface: 'wet cobble', grip: 0.85, sky: 1 },
    { name: 'Anchorchain Loop', seed: 59, scale: 1.0, mirror: -1, surface: 'dry tarmac', grip: 1.0, sky: 2 },
    { name: 'Lowwater Causeway', seed: 61, scale: 1.05, mirror: 1, surface: 'sand dust', grip: 0.88, sky: 3 },
    { name: 'Foghorn Point', seed: 67, scale: 0.94, mirror: -1, surface: 'wet cobble', grip: 0.83, sky: 0 },
  ]},
  { name: 'SAILCLOTH CUP', circuits: [
    { name: 'Masthead Mile', seed: 71, scale: 1.15, mirror: 1, surface: 'dry tarmac', grip: 1.0, sky: 2 },
    { name: 'Canvas Alley', seed: 73, scale: 0.9, mirror: -1, surface: 'sand dust', grip: 0.89, sky: 3 },
    { name: 'Keelhaul Kink', seed: 79, scale: 1.03, mirror: 1, surface: 'wet cobble', grip: 0.86, sky: 0 },
    { name: 'Spare Sail Straight', seed: 83, scale: 1.09, mirror: -1, surface: 'dry tarmac', grip: 0.99, sky: 1 },
  ]},
  { name: 'SECONDSEAT CUP', circuits: [
    { name: 'Wake Rider Ring', seed: 89, scale: 1.06, mirror: 1, surface: 'wet cobble', grip: 0.85, sky: 3 },
    { name: 'Leader Cap Causeway', seed: 97, scale: 1.0, mirror: -1, surface: 'dry tarmac', grip: 1.0, sky: 0 },
    { name: 'Hold Two Seconds', seed: 101, scale: 1.13, mirror: 1, surface: 'sand dust', grip: 0.9, sky: 1 },
    { name: 'Pass Now Pier', seed: 103, scale: 0.96, mirror: -1, surface: 'wet cobble', grip: 0.84, sky: 2 },
  ]},
  { name: 'WAKESTEAL CUP', circuits: [
    { name: 'Chain Reaction Causeway', seed: 107, scale: 1.1, mirror: -1, surface: 'dry tarmac', grip: 1.0, sky: 3 },
    { name: 'Capped Leader Loop', seed: 109, scale: 0.93, mirror: 1, surface: 'wet cobble', grip: 0.85, sky: 0 },
    { name: 'Tow Magnet Mile', seed: 113, scale: 1.04, mirror: -1, surface: 'sand dust', grip: 0.89, sky: 1 },
    { name: 'Twin Rocket Straight', seed: 127, scale: 1.14, mirror: 1, surface: 'dry tarmac', grip: 0.99, sky: 2 },
  ]},
  { name: 'LANTERNFALL CUP', circuits: [
    { name: 'Dusk Flip Driftway', seed: 131, scale: 0.98, mirror: -1, surface: 'wet cobble', grip: 0.83, sky: 3 },
    { name: 'Crab Claw Corner', seed: 137, scale: 1.07, mirror: 1, surface: 'sand dust', grip: 0.9, sky: 0 },
    { name: 'Whirlpool Wharf', seed: 139, scale: 1.0, mirror: -1, surface: 'wet cobble', grip: 0.86, sky: 1 },
    { name: 'Tailwind Terminus', seed: 149, scale: 1.12, mirror: 1, surface: 'dry tarmac', grip: 1.0, sky: 2 },
  ]},
];
const CIRCUIT_COUNT = 24;
const LAPS_PER_RACE = 3;
function circuitAt(cupIndex, circuitIndex) {
  return CUPS[cupIndex % 6].circuits[circuitIndex % 4];
}
function flatCircuitList() {
  const out = [];
  CUPS.forEach((cup, ci) => cup.circuits.forEach((c, ri) => out.push({ cup: cup.name, cupIndex: ci, circuitIndex: ri, ...c })));
  return out;
}
// Base causeway loop control points (x, z). Variants jitter these by seed.
const BASE_LOOP = [
  [0, -150], [70, -138], [118, -96], [128, -38], [104, 8], [118, 52],
  [92, 96], [40, 118], [-18, 104], [-66, 122], [-112, 92], [-126, 38],
  [-104, -6], [-122, -58], [-96, -110], [-44, -138],
];
function loopPointsFor(circuit, rng) {
  return BASE_LOOP.map(([x, z], i) => {
    const jx = (rng() - 0.5) * 22;
    const jz = (rng() - 0.5) * 22;
    const wobble = i % 4 === 0 ? 0.35 : 1; // keep anchors recognisable
    return [(x + jx * wobble) * circuit.scale * circuit.mirror, (z + jz * wobble) * circuit.scale];
  });
}
return { CUPS, CIRCUIT_COUNT, LAPS_PER_RACE, circuitAt, flatCircuitList, BASE_LOOP, loopPointsFor };
})();
