SS.render.trackMesh = (() => {
// Causeway mesh: cobble ribbon with red-white kerbs, stone shoulders over
// the water, start gantry, item boxes, tidal gate arch and shortcut fork.
const { sampleAt, HALF_WIDTH } = SS.sim.trackMath;
const { GATE_FRACTION } = SS.sim.race;
const { cobbleTexture, kerbTexture, checkerTexture, itemBoxTexture, signTexture, wakeTexture, plateTexture } = SS.render.textures;
const THREE = window.THREE;

function ribbon(track, latA, latB, y, material, vScale, fromF, toF) {
  const samples = track.samples;
  const positions = []; const uvs = []; const indices = [];
  const step = 2;
  let row = 0;
  const count = samples.length;
  const inRange = (f) => fromF === undefined || (f >= fromF && f <= toF);
  for (let i = 0; i <= count; i += step) {
    const s = samples[i % count];
    const f = s.s / track.length;
    if (!inRange(f) && i < count) continue;
    const nx = -s.tz; const nz = s.tx;
    positions.push(s.x + nx * latA * HALF_WIDTH, y, s.z + nz * latA * HALF_WIDTH);
    positions.push(s.x + nx * latB * HALF_WIDTH, y, s.z + nz * latB * HALF_WIDTH);
    uvs.push(0, s.s / vScale, 1, s.s / vScale);
    if (row > 0) {
      const a = (row - 1) * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    row++;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.receiveShadow = true;
  return mesh;
}

function atFraction(track, fraction, latMeters, y) {
  const s = sampleAt(track, fraction * track.length);
  const nx = -s.tz; const nz = s.tx;
  return {
    pos: new THREE.Vector3(s.x + nx * latMeters, y || 0, s.z + nz * latMeters),
    heading: Math.atan2(s.tx, s.tz),
    nx, nz, tx: s.tx, tz: s.tz,
  };
}

function buildTrackMesh(race) {
  const track = race.track;
  const group = new THREE.Group();
  const cobble = cobbleTexture();
  cobble.repeat.set(3, 1);
  group.add(ribbon(track, -1.32, 1.32, -0.32,
    new THREE.MeshStandardMaterial({ color: 0x8a7a63, roughness: 0.95 }), 10)); // stone shoulder
  group.add(ribbon(track, -1, 1, 0,
    new THREE.MeshStandardMaterial({ map: cobble, roughness: 0.72 }), 7));
  const kerb = kerbTexture();
  group.add(ribbon(track, -1.09, -1, 0.02, new THREE.MeshStandardMaterial({ map: kerb, roughness: 0.8 }), 4.4));
  group.add(ribbon(track, 1, 1.09, 0.02, new THREE.MeshStandardMaterial({ map: kerb, roughness: 0.8 }), 4.4));
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xf7f2e4 });
  group.add(ribbon(track, -0.97, -0.93, 0.03, lineMat, 10));
  group.add(ribbon(track, 0.93, 0.97, 0.03, lineMat, 10));
  // Centre dashes
  const dashMat = new THREE.MeshBasicMaterial({ color: 0xffd23f });
  for (let d = 6; d < track.length; d += 14) {
    const s = sampleAt(track, d);
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 4.2), dashMat);
    dash.rotation.x = -Math.PI / 2;
    dash.rotation.z = -Math.atan2(s.tx, s.tz);
    dash.position.set(s.x, 0.035, s.z);
    group.add(dash);
  }
  // Start line + gantry with the game name
  const start = atFraction(track, 0, 0, 0);
  const checker = checkerTexture();
  checker.repeat.set(3, 1);
  const startLine = new THREE.Mesh(new THREE.PlaneGeometry(HALF_WIDTH * 2, 3.2),
    new THREE.MeshBasicMaterial({ map: checker }));
  startLine.rotation.x = -Math.PI / 2;
  startLine.rotation.z = -start.heading;
  startLine.position.copy(start.pos).y = 0.04;
  group.add(startLine);
  const postMat = new THREE.MeshStandardMaterial({ color: 0x22344a, roughness: 0.6 });
  for (const side of [-1, 1]) {
    const p = atFraction(track, 0, side * (HALF_WIDTH + 1.4), 0);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 8.4, 10), postMat);
    post.position.copy(p.pos).y = 4.2;
    post.castShadow = true;
    group.add(post);
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(HALF_WIDTH * 2 + 3.4, 1.5, 0.7),
    new THREE.MeshStandardMaterial({ map: signTexture(['SECONDSEAT GP', 'PELLHARBOUR CAUSEWAY'], '#16283c', '#ffffff', '#ffd23f'), roughness: 0.6 }));
  beam.position.copy(start.pos).y = 8.2;
  beam.rotation.y = start.heading;
  group.add(beam);
  // Start lights hanging from the beam
  const lightMeshes = [];
  for (let i = 0; i < 3; i++) {
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 12),
      new THREE.MeshStandardMaterial({ color: 0x331111, emissive: 0x000000 }));
    const off = (i - 1) * 1.6;
    bulb.position.set(start.pos.x + start.nx * off - start.tx * 0.6, 7.1, start.pos.z + start.nz * off - start.tz * 0.6);
    group.add(bulb);
    lightMeshes.push(bulb);
  }

  // Item boxes: glowing question crates in rows
  const boxTex = itemBoxTexture();
  const itemBoxMeshes = race.itemBoxes.map((box) => {
    const s = sampleAt(track, box.prog);
    const nx = -s.tz; const nz = s.tx;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(1.34, 1.34, 1.34),
      new THREE.MeshStandardMaterial({ map: boxTex, emissive: 0xffaa00, emissiveIntensity: 0.95, roughness: 0.4 }));
    mesh.position.set(s.x + nx * box.lat * HALF_WIDTH, 1.05, s.z + nz * box.lat * HALF_WIDTH);
    mesh.castShadow = true;
    group.add(mesh);
    return mesh;
  });

  // Tidal gate arch + shortcut fork ribbon with chevrons
  const gateF = GATE_FRACTION[0];
  const gateAt = atFraction(track, gateF, 0.78 * HALF_WIDTH, 0);
  const teal = new THREE.MeshStandardMaterial({ color: 0x0e7d8c, roughness: 0.5 });
  for (const side of [-1, 1]) {
    const p = atFraction(track, gateF, (0.78 + side * 0.34) * HALF_WIDTH, 0);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.38, 6.4, 10), teal);
    post.position.copy(p.pos).y = 3.2;
    post.castShadow = true;
    group.add(post);
  }
  const gateBeam = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.35, 0.6),
    new THREE.MeshStandardMaterial({ map: signTexture(['TIDAL GATE', 'SHORTCUT · NO WAKE'], '#083b4c', '#ffffff', '#53d8ff'), roughness: 0.55 }));
  gateBeam.position.copy(gateAt.pos).y = 6.5;
  gateBeam.rotation.y = gateAt.heading;
  group.add(gateBeam);
  const forkTex = wakeTexture();
  const fork = ribbon(track, 0.52, 1.04, 0.045,
    new THREE.MeshBasicMaterial({ map: forkTex, transparent: true, opacity: 0.85, depthWrite: false }),
    5, GATE_FRACTION[0] - 0.015, GATE_FRACTION[1] + 0.01);
  group.add(fork);
  const gatePlate = new THREE.Sprite(new THREE.SpriteMaterial({
    map: plateTexture('GATE OPEN', '#083b4c', '#7fe8ff'), transparent: true }));
  gatePlate.scale.set(7.5, 1.9, 1);
  gatePlate.position.copy(gateAt.pos).y = 8.6;
  group.add(gatePlate);

  // Harbour lamps + buoys around the edge
  const lampMat = new THREE.MeshStandardMaterial({ color: 0x2c3a48, roughness: 0.6 });
  const lampBulbs = [];
  const buoyMatA = new THREE.MeshStandardMaterial({ color: 0xe63b2e, roughness: 0.55 });
  const buoyMatB = new THREE.MeshStandardMaterial({ color: 0xf5f0e6, roughness: 0.55 });
  const buoys = [];
  for (let i = 0; i < 40; i++) {
    const f = i / 40;
    const side = i % 2 ? 1 : -1;
    const p = atFraction(track, f, side * (HALF_WIDTH + 1.1), 0);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 3.6, 8), lampMat);
    post.position.copy(p.pos).y = 1.8;
    group.add(post);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xfff2b0, emissive: 0xffc46a, emissiveIntensity: 0.8 }));
    bulb.position.copy(p.pos).y = 3.7;
    group.add(bulb);
    lampBulbs.push(bulb);
    const bp = atFraction(track, f + 0.012, side * (HALF_WIDTH + 7.5), 0);
    const buoy = new THREE.Group();
    const cone = new THREE.Mesh(new THREE.ConeGeometry(1.1, 2.2, 12), i % 2 ? buoyMatA : buoyMatB);
    cone.position.y = 0.5;
    buoy.add(cone);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.72, 0.4, 12), i % 2 ? buoyMatB : buoyMatA);
    band.position.y = 0.1;
    buoy.add(band);
    buoy.position.copy(bp.pos).y = -0.55;
    group.add(buoy);
    buoys.push(buoy);
  }

  return { group, itemBoxMeshes, lightMeshes, gatePlate, lampBulbs, buoys, forkTex };
}
return { atFraction, buildTrackMesh };
})();
