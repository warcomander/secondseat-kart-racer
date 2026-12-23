SS.core.racers = (() => {
// The 16-kart grid: distinct colours, numbers and driving temperaments.
const RACERS = [
  { name: 'YOU', driver: 'Pell', color: 0xd9261c, accent: 0xf5b301, number: 7, skill: 1.0, brave: 0.7 },
  { name: 'MARLOWE', driver: 'Marlowe', color: 0x2470e0, accent: 0xffffff, number: 3, skill: 1.012, brave: 0.8 },
  { name: 'VESS', driver: 'Vess', color: 0x12b5a5, accent: 0x083b4c, number: 11, skill: 1.004, brave: 0.6 },
  { name: 'ORIN', driver: 'Orin', color: 0xf28c13, accent: 0x3a1c00, number: 5, skill: 0.998, brave: 0.9 },
  { name: 'TILDA', driver: 'Tilda', color: 0xe94fa2, accent: 0xffffff, number: 9, skill: 0.994, brave: 0.5 },
  { name: 'BRAM', driver: 'Bram', color: 0x6abf1e, accent: 0xf4ffd6, number: 14, skill: 0.99, brave: 0.75 },
  { name: 'SORREL', driver: 'Sorrel', color: 0x7a4fd0, accent: 0xffe9ff, number: 21, skill: 0.986, brave: 0.65 },
  { name: 'KESTREL', driver: 'Kestrel', color: 0xf2c200, accent: 0x222222, number: 2, skill: 0.982, brave: 0.85 },
  { name: 'MIRA', driver: 'Mira', color: 0x00a6d6, accent: 0xffffff, number: 17, skill: 0.978, brave: 0.55 },
  { name: 'DOCK', driver: 'Dock', color: 0xb06a2a, accent: 0xffe2b0, number: 26, skill: 0.974, brave: 0.95 },
  { name: 'LUMEN', driver: 'Lumen', color: 0xf5f0e6, accent: 0xe63b2e, number: 31, skill: 0.97, brave: 0.45 },
  { name: 'PIKE', driver: 'Pike', color: 0x1f8a5a, accent: 0x9fe870, number: 40, skill: 0.966, brave: 0.8 },
  { name: 'HARROW', driver: 'Harrow', color: 0x8c1d5a, accent: 0xffd23f, number: 13, skill: 0.964, brave: 0.72 },
  { name: 'JUNIPER', driver: 'Juniper', color: 0x1f7a4d, accent: 0xffffff, number: 19, skill: 0.962, brave: 0.58 },
  { name: 'COBALT', driver: 'Cobalt', color: 0x2a3fd0, accent: 0x7fe8ff, number: 23, skill: 0.96, brave: 0.88 },
  { name: 'WREN', driver: 'Wren', color: 0xc96a1b, accent: 0x16202c, number: 44, skill: 0.958, brave: 0.66 },
];
const GRID_SIZE = 16;
function racerByIndex(i) { return RACERS[i % RACERS.length]; }
return { RACERS, GRID_SIZE, racerByIndex };
})();
