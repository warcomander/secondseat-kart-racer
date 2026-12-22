SS.sim.trackMath = (() => {
// Closed Catmull-Rom causeway centreline, sampled once per circuit.
// Pure math (no renderer) so the logic test drives the same track.
const { loopPointsFor } = SS.core.circuits;
const { mulberry32 } = SS.core.rng;

const HALF_WIDTH = 6.4; // metres from centreline to the wet edge

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t; const t3 = t2 * t;
  return [
    0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

function buildTrack(circuit) {
  const rng = mulberry32(circuit.seed * 7919);
  const ctrl = loopPointsFor(circuit, rng);
  const per = 60;
  const pts = [];
  for (let i = 0; i < ctrl.length; i++) {
    const p0 = ctrl[(i - 1 + ctrl.length) % ctrl.length];
    const p1 = ctrl[i];
    const p2 = ctrl[(i + 1) % ctrl.length];
    const p3 = ctrl[(i + 2) % ctrl.length];
    for (let j = 0; j < per; j++) pts.push(catmull(p0, p1, p2, p3, j / per));
  }
  const samples = [];
  let length = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x, z] = pts[i];
    const [nx2, nz2] = pts[(i + 1) % pts.length];
    if (i > 0) length += Math.hypot(x - pts[i - 1][0], z - pts[i - 1][1]);
    samples.push({ x, z, s: length, tx: 0, tz: 0, curvature: 0, curveSign: 0 });
    void nx2; void nz2;
  }
  length += Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]);
  for (let i = 0; i < samples.length; i++) {
    const a = samples[(i - 2 + samples.length) % samples.length];
    const b = samples[(i + 2) % samples.length];
    let tx = b.x - a.x; let tz = b.z - a.z;
    const m = Math.hypot(tx, tz) || 1; tx /= m; tz /= m;
    samples[i].tx = tx; samples[i].tz = tz;
    const c = samples[(i + 14) % samples.length];
    const cross = tx * (c.z - samples[i].z) - tz * (c.x - samples[i].x);
    samples[i].curveSign = Math.sign(cross);
    samples[i].curvature = Math.abs(cross) / 900;
  }
  return { samples, length, circuit };
}

function sampleAt(track, prog) {
  const L = track.length;
  const m = ((prog % L) + L) % L;
  const samples = track.samples;
  let lo = 0; let hi = samples.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (samples[mid].s <= m) lo = mid; else hi = mid - 1;
  }
  const a = samples[lo];
  const b = samples[(lo + 1) % samples.length];
  const segLen = ((b.s - a.s) + L) % L || 1;
  const t = Math.max(0, Math.min(1, (m - a.s) / segLen));
  return {
    x: a.x + (b.x - a.x) * t,
    z: a.z + (b.z - a.z) * t,
    tx: a.tx + (b.tx - a.tx) * t,
    tz: a.tz + (b.tz - a.tz) * t,
    curvature: a.curvature + (b.curvature - a.curvature) * t,
    curveSign: a.curveSign,
    fraction: m / L,
  };
}

function worldPos(track, prog, lat) {
  const s = sampleAt(track, prog);
  const nx = -s.tz; const nz = s.tx;
  return {
    x: s.x + nx * lat * HALF_WIDTH,
    z: s.z + nz * lat * HALF_WIDTH,
    tx: s.tx, tz: s.tz, nx, nz,
    heading: Math.atan2(s.tx, s.tz),
    curvature: s.curvature, curveSign: s.curveSign, fraction: s.fraction,
  };
}
return { HALF_WIDTH, buildTrack, sampleAt, worldPos };
})();
