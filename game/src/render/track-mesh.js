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
  group.add(ribbon(track, -1.38, 1.38, -0.34,
    new THREE.MeshStandardMaterial({ color: 0x4a4038, roughness: 0.95 }), 10)); // dark stone shoulder
  group.add(ribbon(track, -1, 1, 0,
    new THREE.MeshStandardMaterial({ map: cobble, color: 0x93a0b4, roughness: 0.42, metalness: 0.18 }), 7)); // wet cobble
  // Sunset sheen lanes: the wet stone mirrors the sky down both wheel lines
  for (const lat of [-0.45, 0.45]) {
    group.add(ribbon(track, lat - 0.16, lat + 0.16, 0.015,
      new THREE.MeshBasicMaterial({ color: 0xff8a4a, transparent: true, opacity: 0.055, depthWrite: false, blending: THREE.AdditiveBlending }), 10));
  }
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
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 3.4), dashMat);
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
  const beam = new THREE.Mesh(new THREE.BoxGeometry(HALF_WIDTH * 2 + 3.4, 1.7, 0.7),
    new THREE.MeshBasicMaterial({ map: signTexture(['TOWROPE GP', 'FIRST PLACE TOWS THE PACK'], '#101e30', '#ffffff', '#ffd23f') }));
  beam.position.copy(start.pos).y = 8.2;
  beam.rotation.y = start.heading;
  group.add(beam);
  { // gantry truss, floodlights and the six cup pennants flying on top
    const trussMat = new THREE.MeshStandardMaterial({ color: 0x141e2c, roughness: 0.55, metalness: 0.4 });
    const cupCols = [0xe63b2e, 0x12b5a5, 0xf2c200, 0x2470e0, 0xe94fa2, 0xf28c13];
    for (let i = 0; i < 9; i++) {
      const off = (i - 4) * 1.9;
      const diag = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.4, 0.16), trussMat);
      diag.position.set(start.pos.x + start.nx * off, 6.9, start.pos.z + start.nz * off);
      diag.rotation.y = start.heading;
      diag.rotation.z = (i % 2 ? 1 : -1) * 0.7;
      group.add(diag);
    }
    for (let i = 0; i < 6; i++) {
      const off = (i - 2.5) * 2.9;
      const poleTop = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 6), trussMat);
      poleTop.position.set(start.pos.x + start.nx * off, 10.2, start.pos.z + start.nz * off);
      group.add(poleTop);
      const pennant = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.9, 3),
        new THREE.MeshBasicMaterial({ color: cupCols[i], side: THREE.DoubleSide }));
      pennant.rotation.z = -Math.PI / 2;
      pennant.rotation.y = start.heading;
      pennant.position.set(start.pos.x + start.nx * off + start.tx * 0.9, 11.15, start.pos.z + start.nz * off + start.tz * 0.9);
      group.add(pennant);
    }
    for (const off of [-6.5, 6.5]) {
      const flood = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.7, 0.4),
        new THREE.MeshStandardMaterial({ color: 0xfff6d8, emissive: 0xfff0b8, emissiveIntensity: 2.4 }));
      flood.position.set(start.pos.x + start.nx * off - start.tx * 0.7, 7.6, start.pos.z + start.nz * off - start.tz * 0.7);
      flood.rotation.y = start.heading;
      group.add(flood);
    }
  }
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
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(1.02, 1.02, 1.02),
      new THREE.MeshStandardMaterial({ map: boxTex, emissive: 0xffaa00, emissiveIntensity: 1.05, roughness: 0.4 }));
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
    new THREE.MeshBasicMaterial({ map: signTexture(['TIDAL GATE', 'SHORTCUT · NO WAKE'], '#06283c', '#ffffff', '#53d8ff') }));
  gateBeam.position.copy(gateAt.pos).y = 6.5;
  gateBeam.rotation.y = gateAt.heading;
  group.add(gateBeam);
  const forkTex = wakeTexture();
  const fork = ribbon(track, 0.52, 1.04, 0.045,
    new THREE.MeshBasicMaterial({ map: forkTex, transparent: true, opacity: 0.5, depthWrite: false }),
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
  const cupCols = [0xe63b2e, 0x12b5a5, 0xf2c200, 0x2470e0, 0xe94fa2, 0xf28c13];
  for (let i = 0; i < 34; i++) {
    const f = i / 34;
    const side = i % 2 ? 1 : -1;
    const p = atFraction(track, f, side * (HALF_WIDTH + 1.1), 0);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 3.9, 8), lampMat);
    post.position.copy(p.pos).y = 1.95;
    group.add(post);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0xfff2b0, emissive: 0xffb84a, emissiveIntensity: 2.6 }));
    bulb.position.copy(p.pos).y = 4.0;
    group.add(bulb);
    lampBulbs.push(bulb);
    const halo = new THREE.Mesh(new THREE.SphereGeometry(1.05, 12, 10),
      new THREE.MeshBasicMaterial({ color: 0xffc46a, transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending }));
    halo.position.copy(bulb.position);
    group.add(halo);
    // warm pool on the wet stone + reflection streak reaching over the water
    const pool = new THREE.Mesh(new THREE.CircleGeometry(2.4, 18),
      new THREE.MeshBasicMaterial({ color: 0xffa03d, transparent: true, opacity: 0.07, depthWrite: false, blending: THREE.AdditiveBlending }));
    pool.rotation.x = -Math.PI / 2;
    const poolAt = atFraction(track, f, side * (HALF_WIDTH - 1.6), 0);
    pool.position.copy(poolAt.pos).y = 0.05;
    group.add(pool);
    const refl = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 9),
      new THREE.MeshBasicMaterial({ color: 0xffa03d, transparent: true, opacity: 0.34, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    refl.rotation.x = -Math.PI / 2;
    refl.rotation.z = -p.heading + Math.PI / 2;
    const reflAt = atFraction(track, f, side * (HALF_WIDTH + 6.4), 0);
    refl.position.copy(reflAt.pos).y = -0.88;
    group.add(refl);
    // cup pennant on the lamp post, colour rotating through the six cups
    const flag = new THREE.Mesh(new THREE.ConeGeometry(0.34, 1.6, 3),
      new THREE.MeshBasicMaterial({ color: cupCols[i % 6], side: THREE.DoubleSide }));
    flag.rotation.z = -Math.PI / 2;
    flag.rotation.y = p.heading;
    flag.position.set(p.pos.x + p.tx * 0.8, 3.45, p.pos.z + p.tz * 0.8);
    group.add(flag);
    const bp = atFraction(track, f + 0.012, side * (HALF_WIDTH + 7.5), 0);
    const buoy = new THREE.Group();
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.85, 1.7, 12), i % 2 ? buoyMatA : buoyMatB);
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
