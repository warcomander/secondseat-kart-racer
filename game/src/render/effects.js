SS.render.effects = (() => {
// Live effects: wake ribbons trailing every kart, drift spray, boost
// speed lines, hazard meshes, gull mobs, name plates and the NO WAKE tag
// that hangs over whoever is foolish enough to lead.
const { worldPos } = SS.sim.trackMath;
const { wakeTexture, plateTexture } = SS.render.textures;
const THREE = window.THREE;

const TRAIL_POINTS = 26;

function buildEffects(race) {
  const group = new THREE.Group();
  const wakeTex = wakeTexture();

  // Wake ribbon per kart: a chevron strip laid over recent positions.
  const ribbons = race.karts.map((kart) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(TRAIL_POINTS * 2 * 3), 3));
    const uvs = [];
    for (let i = 0; i < TRAIL_POINTS; i++) uvs.push(0, i / 3.2, 1, i / 3.2);
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    const idx = [];
    for (let i = 0; i < TRAIL_POINTS - 1; i++) {
      const a = i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    geo.setIndex(idx);
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
      map: wakeTex, transparent: true, opacity: 0.95,
      depthWrite: false, side: THREE.DoubleSide,
      color: kart.isPlayer ? 0xffc46a : 0xd8fbff,
    }));
    mesh.frustumCulled = false;
    group.add(mesh);
    return { mesh, history: [] };
  });

  // Name plates + NO WAKE tag
  const plates = race.karts.map((kart) => {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: plateTexture(kart.isPlayer ? 'YOU · P7' : kart.name, 'rgba(10,24,38,0.88)', '#ffffff'),
      transparent: true, depthWrite: false }));
    sprite.scale.set(2.6, 0.65, 1);
    group.add(sprite);
    return sprite;
  });
  const noWake = new THREE.Sprite(new THREE.SpriteMaterial({
    map: plateTexture('CAPPED 117', '#e63b2e', '#ffffff'), transparent: true, depthWrite: false }));
  noWake.scale.set(4.2, 1.05, 1);
  group.add(noWake);

  // Drift spray particles (one pool, player-focused)
  const SPRAY = 420;
  const sprayPos = new Float32Array(SPRAY * 3);
  const sprayVel = new Float32Array(SPRAY * 3);
  const sprayLife = new Float32Array(SPRAY);
  const sprayGeo = new THREE.BufferGeometry();
  sprayGeo.setAttribute('position', new THREE.BufferAttribute(sprayPos, 3));
  const spray = new THREE.Points(sprayGeo, new THREE.PointsMaterial({
    color: 0xdff4ff, size: 0.32, transparent: true, opacity: 0.85, depthWrite: false }));
  spray.frustumCulled = false;
  group.add(spray);
  let sprayCursor = 0;

  // Boost speed lines around the player
  const LINES = 130;
  const linePos = new Float32Array(LINES * 2 * 3);
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.BufferAttribute(linePos, 3));
  const speedLines = new THREE.LineSegments(lineGeo, new THREE.LineBasicMaterial({
    color: 0xfff3b0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending }));
  speedLines.frustumCulled = false;
  group.add(speedLines);

  // Hazard meshes, pooled
  const hazardPool = [];
  for (let i = 0; i < 14; i++) {
    const slick = new THREE.Mesh(new THREE.CircleGeometry(1.9, 18),
      new THREE.MeshBasicMaterial({ color: 0x3fae4a, transparent: true, opacity: 0.75, depthWrite: false }));
    slick.rotation.x = -Math.PI / 2;
    slick.visible = false;
    group.add(slick);
    const anchor = new THREE.Group();
    const shank = new THREE.Mesh(new THREE.BoxGeometry(0.34, 2.6, 0.34),
      new THREE.MeshStandardMaterial({ color: 0x4a3a30, roughness: 0.7, metalness: 0.5 }));
    shank.position.y = 1.1;
    anchor.add(shank);
    const cross = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.3, 0.3),
      new THREE.MeshStandardMaterial({ color: 0x4a3a30, roughness: 0.7, metalness: 0.5 }));
    cross.position.y = 0.45;
    anchor.add(cross);
    for (const side of [-1, 1]) {
      const fluke = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.1, 8),
        new THREE.MeshStandardMaterial({ color: 0x6a4a38, roughness: 0.65, metalness: 0.5 }));
      fluke.position.set(side * 1.15, 0.75, 0);
      fluke.rotation.z = -side * 0.7;
      anchor.add(fluke);
    }
    anchor.visible = false;
    group.add(anchor);
    hazardPool.push({ slick, anchor });
  }

  // Gull mob that blinds a victim
  const mob = new THREE.Group();
  const mobMat = new THREE.MeshBasicMaterial({ color: 0xe8eef2, side: THREE.DoubleSide });
  const mobGulls = [];
  for (let i = 0; i < 9; i++) {
    const g = new THREE.Group();
    const bodyMesh = new THREE.Mesh(new THREE.SphereGeometry(0.21, 10, 8), mobMat);
    bodyMesh.scale.set(1, 0.8, 1.7);
    g.add(bodyMesh);
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.3), mobMat);
      wing.position.x = side * 0.48;
      wing.rotation.z = side * 0.55;
      g.add(wing);
    }
    mob.add(g);
    mobGulls.push(g);
  }
  mob.visible = false;
  group.add(mob);


  // Tow beam: the glowing energy ribbon in the air between the kart
  // ahead and the player, with orbs flowing back along it. This is the
  // core mechanic made visible at thumbnail size.
  const beamMat = new THREE.MeshBasicMaterial({ color: 0x0787b8, transparent: true,
    opacity: 0.5, depthWrite: false, side: THREE.DoubleSide });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.6, 1, 14, 1, true), beamMat);
  beam.frustumCulled = false; group.add(beam);
  const beamCoreMat = new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true,
    opacity: 0.85, depthWrite: false, side: THREE.DoubleSide });
  const beamCore = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, 1, 10, 1, true), beamCoreMat);
  beamCore.frustumCulled = false; group.add(beamCore);
  const orbs = [];
  const orbMat = new THREE.MeshBasicMaterial({ color: 0xfff3b0, transparent: true,
    opacity: 0.98, depthWrite: false, blending: THREE.AdditiveBlending });
  for (let i = 0; i < 18; i++) {
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 10), orbMat);
    orb.frustumCulled = false; group.add(orb); orbs.push(orb);
  }
  const towLabel = new THREE.Sprite(new THREE.SpriteMaterial({
    map: plateTexture('STOLEN +38', '#083b4c', '#7fe8ff'), transparent: true, depthWrite: false }));
  towLabel.scale.set(3.3, 0.83, 1); group.add(towLabel);
  // Wake spray: bright motes shed by the kart ahead into the tow lane
  const MOTES = 320;
  const motePos = new Float32Array(MOTES * 3);
  const moteVel = new Float32Array(MOTES * 3);
  const moteLife = new Float32Array(MOTES);
  for (let i = 0; i < MOTES; i++) motePos[i * 3 + 1] = -8;
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const motes = new THREE.Points(moteGeo, new THREE.PointsMaterial({
    color: 0x8ff2ff, size: 0.17, transparent: true, opacity: 0.85,
    depthWrite: false, blending: THREE.AdditiveBlending }));
  motes.frustumCulled = false; group.add(motes);
  let moteCursor = 0;
  const UP = new THREE.Vector3(0, 1, 0);
  const tmpA = new THREE.Vector3(); const tmpB = new THREE.Vector3(); const tmpD = new THREE.Vector3();

  function update(raceNow, derived, time, dt) {
    // Ribbons
    raceNow.karts.forEach((kart, i) => {
      const ribbon = ribbons[i];
      const wp = worldPos(raceNow.track, kart.prog, kart.lat);
      const head = ribbon.history[0];
      if (!head || Math.hypot(wp.x - head.x, wp.z - head.z) > 1.15) {
        ribbon.history.unshift({ x: wp.x, z: wp.z, nx: wp.nx, nz: wp.nz });
        if (ribbon.history.length > TRAIL_POINTS) ribbon.history.pop();
      }
      const pos = ribbon.mesh.geometry.attributes.position.array;
      const width = 1.3 * (kart.sailWidth || 1) * (kart.position === 1 ? 1.35 : 1) * (kart.isPlayer ? 0.75 : 1);
      for (let j = 0; j < TRAIL_POINTS; j++) {
        const h = ribbon.history[Math.min(j, ribbon.history.length - 1)] || { x: wp.x, z: wp.z, nx: wp.nx, nz: wp.nz };
        const fade = 1 - j / TRAIL_POINTS;
        const w = width * (0.55 + fade * 0.7);
        pos[j * 6] = h.x - h.nx * w; pos[j * 6 + 1] = 0.14; pos[j * 6 + 2] = h.z - h.nz * w;
        pos[j * 6 + 3] = h.x + h.nx * w; pos[j * 6 + 4] = 0.14; pos[j * 6 + 5] = h.z + h.nz * w;
      }
      ribbon.mesh.geometry.attributes.position.needsUpdate = true;
      ribbon.mesh.material.opacity = (kart.isPlayer ? 0.5 : 0.92) * Math.min(1, kart.speed / 14);
      // Plates
      const plate = plates[i];
      plate.position.set(wp.x, 3.15, wp.z);
      const distToPlayer = Math.abs(kart.prog - raceNow.player.prog);
      plate.visible = !kart.isPlayer && distToPlayer > 11 && distToPlayer < 58;
      if (kart.position === 1) noWake.position.set(wp.x, 4.15, wp.z);
    });
    noWake.visible = raceNow.phase === 'racing' || raceNow.phase === 'finished';

    // Tow beam between the kart ahead and the player
    wakeTex.offset.y = -time * 1.6;
    const pp = raceNow.player;
    let aheadKart = null; let aheadGap = 1e9;
    for (const k of raceNow.karts) {
      const g = k.prog - pp.prog;
      if (!k.isPlayer && g > 1 && g < aheadGap) { aheadGap = g; aheadKart = k; }
    }
    const beamOn = aheadKart && aheadGap < 34 && pp.position > 1 &&
      ((derived.towBeam || 0) > 0.12 || pp.sling > 18) &&
      (raceNow.phase === 'racing' || raceNow.phase === 'finished');
    beam.visible = beamCore.visible = towLabel.visible = !!beamOn;
    orbs.forEach((o) => { o.visible = !!beamOn; });
    if (beamOn) {
      const aw = worldPos(raceNow.track, aheadKart.prog, aheadKart.lat);
      const pw2 = worldPos(raceNow.track, pp.prog, pp.lat);
      tmpA.set(aw.x - aw.tx * 1.9, 0.85, aw.z - aw.tz * 1.9);
      tmpB.set(pw2.x + pw2.tx * 1.6, 0.85, pw2.z + pw2.tz * 1.6);
      tmpD.subVectors(tmpB, tmpA);
      const len = Math.max(0.1, tmpD.length());
      const pulse = 0.82 + Math.sin(time * 9) * 0.22;
      for (const [mesh, mat, base] of [[beam, beamMat, 0.5], [beamCore, beamCoreMat, 0.8]]) {
        mesh.position.copy(tmpA).add(tmpB).multiplyScalar(0.5);
        mesh.quaternion.setFromUnitVectors(UP, tmpD.clone().normalize());
        mesh.scale.set(pulse, len, pulse);
        mat.opacity = base * Math.min(1, 0.35 + (derived.towBeam || 0.5));
      }
      orbs.forEach((orb, i) => {
        const t = ((time * 1.15 + i / orbs.length) % 1);
        orb.position.lerpVectors(tmpA, tmpB, t);
        orb.position.y += Math.sin(t * 12 + time * 6) * 0.18;
        const sc = 0.7 + Math.sin(t * Math.PI) * 0.9;
        orb.scale.setScalar(sc);
      });
      towLabel.position.copy(tmpA).add(tmpB).multiplyScalar(0.5);
      towLabel.position.y = 3.05; towLabel.position.x -= pw2.nx * 3.4; towLabel.position.z -= pw2.nz * 3.4;
      // shed motes from the leader's stern into the lane
      let spawn = Math.floor(130 * dt) + 1;
      while (spawn-- > 0) {
        const i = moteCursor = (moteCursor + 1) % MOTES;
        motePos[i * 3] = tmpA.x + (Math.random() - 0.5) * 2.2;
        motePos[i * 3 + 1] = 0.35 + Math.random() * 1.1;
        motePos[i * 3 + 2] = tmpA.z + (Math.random() - 0.5) * 2.2;
        moteVel[i * 3] = -aw.tx * (7 + Math.random() * 7) + (Math.random() - 0.5) * 2;
        moteVel[i * 3 + 1] = 0.6 + Math.random() * 1.6;
        moteVel[i * 3 + 2] = -aw.tz * (7 + Math.random() * 7) + (Math.random() - 0.5) * 2;
        moteLife[i] = 0.85;
      }
    }
    for (let i = 0; i < MOTES; i++) {
      if (moteLife[i] <= 0) { motePos[i * 3 + 1] = -8; continue; }
      moteLife[i] -= dt;
      motePos[i * 3] += moteVel[i * 3] * dt;
      motePos[i * 3 + 1] += moteVel[i * 3 + 1] * dt;
      motePos[i * 3 + 2] += moteVel[i * 3 + 2] * dt;
    }
    moteGeo.attributes.position.needsUpdate = true;

    // Spray from the player's rear wheels while drifting
    const p = raceNow.player;
    const pw = worldPos(raceNow.track, p.prog, p.lat);
    const rate = derived.sprayRate || 0;
    let toSpawn = Math.floor(rate * dt);
    while (toSpawn-- > 0) {
      const i = sprayCursor = (sprayCursor + 1) % SPRAY;
      sprayPos[i * 3] = pw.x - pw.tx * 1.4 + (Math.random() - 0.5) * 1.6;
      sprayPos[i * 3 + 1] = 0.25;
      sprayPos[i * 3 + 2] = pw.z - pw.tz * 1.4 + (Math.random() - 0.5) * 1.6;
      sprayVel[i * 3] = -pw.tx * (4 + Math.random() * 5) + pw.nx * (p.driftDir || 1) * 2.5;
      sprayVel[i * 3 + 1] = 2.4 + Math.random() * 3.4;
      sprayVel[i * 3 + 2] = -pw.tz * (4 + Math.random() * 5) + pw.nz * (p.driftDir || 1) * 2.5;
      sprayLife[i] = 0.65;
    }
    for (let i = 0; i < SPRAY; i++) {
      if (sprayLife[i] <= 0) { sprayPos[i * 3 + 1] = -8; continue; }
      sprayLife[i] -= dt;
      sprayVel[i * 3 + 1] -= 11 * dt;
      sprayPos[i * 3] += sprayVel[i * 3] * dt;
      sprayPos[i * 3 + 1] += sprayVel[i * 3 + 1] * dt;
      sprayPos[i * 3 + 2] += sprayVel[i * 3 + 2] * dt;
    }
    sprayGeo.attributes.position.needsUpdate = true;

    // Speed lines
    const intensity = derived.speedLineIntensity || 0;
    speedLines.material.opacity = intensity * 0.95;
    if (intensity > 0.02) {
      for (let i = 0; i < LINES; i++) {
        const ang = (i / LINES) * Math.PI * 2 + time * 2.2;
        const r = 3.4 + (i % 5) * 0.85;
        const back = -2 - (i % 7) * 1.35 - ((time * 38 + i * 3) % 6);
        const cx = pw.x + pw.nx * Math.cos(ang) * r + pw.tx * back;
        const cz = pw.z + pw.nz * Math.cos(ang) * r + pw.tz * back;
        const cy = 1.1 + Math.sin(ang) * r * 0.55;
        linePos[i * 6] = cx; linePos[i * 6 + 1] = cy; linePos[i * 6 + 2] = cz;
        linePos[i * 6 + 3] = cx - pw.tx * 4.6; linePos[i * 6 + 4] = cy; linePos[i * 6 + 5] = cz - pw.tz * 4.6;
      }
      lineGeo.attributes.position.needsUpdate = true;
    }

    // Hazards
    hazardPool.forEach((slot, i) => {
      const h = raceNow.hazards[i];
      slot.slick.visible = !!h && h.kind === 'slick';
      slot.anchor.visible = !!h && h.kind === 'anchor';
      if (!h) return;
      const wp = worldPos(raceNow.track, h.prog, h.lat);
      const target = h.kind === 'slick' ? slot.slick : slot.anchor;
      target.position.set(wp.x, h.kind === 'slick' ? 0.06 : 0, wp.z);
      if (h.kind === 'anchor') target.rotation.y = wp.heading;
    });

    // Gull mob over the blinded kart nearest the player
    const victim = raceNow.karts.find((k) => k.blindT > 0);
    mob.visible = !!victim;
    if (victim) {
      const wp = worldPos(raceNow.track, victim.prog, victim.lat);
      mobGulls.forEach((g, i) => {
        const ang = time * 5.2 + i * 0.72;
        g.position.set(wp.x + Math.cos(ang) * 2.1, 2.5 + Math.sin(time * 7 + i) * 0.5, wp.z + Math.sin(ang) * 2.1);
        g.rotation.y = -ang;
        g.children.slice(1).forEach((wing, wi) => { wing.rotation.z = (wi ? 1 : -1) * (0.55 + Math.sin(time * 16 + i) * 0.5); });
      });
    }
  }

  return { group, update };
}
return { buildEffects };
})();
