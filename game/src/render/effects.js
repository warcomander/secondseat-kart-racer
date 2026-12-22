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
      map: wakeTex, transparent: true, opacity: kart.isPlayer ? 0.4 : 0.88,
      depthWrite: false, side: THREE.DoubleSide,
      color: kart.isPlayer ? 0xffb36b : 0x9feaff,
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
    sprite.scale.set(3.6, 0.9, 1);
    group.add(sprite);
    return sprite;
  });
  const noWake = new THREE.Sprite(new THREE.SpriteMaterial({
    map: plateTexture('NO WAKE', '#e63b2e', '#ffffff'), transparent: true, depthWrite: false }));
  noWake.scale.set(3.4, 0.85, 1);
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
  const LINES = 70;
  const linePos = new Float32Array(LINES * 2 * 3);
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.BufferAttribute(linePos, 3));
  const speedLines = new THREE.LineSegments(lineGeo, new THREE.LineBasicMaterial({
    color: 0xbdf1ff, transparent: true, opacity: 0 }));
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
      const width = 1.12 * (kart.sailWidth || 1) * (kart.position === 1 ? 0.55 : 1);
      for (let j = 0; j < TRAIL_POINTS; j++) {
        const h = ribbon.history[Math.min(j, ribbon.history.length - 1)] || { x: wp.x, z: wp.z, nx: wp.nx, nz: wp.nz };
        const fade = 1 - j / TRAIL_POINTS;
        const w = width * (0.55 + fade * 0.7);
        pos[j * 6] = h.x - h.nx * w; pos[j * 6 + 1] = 0.09; pos[j * 6 + 2] = h.z - h.nz * w;
        pos[j * 6 + 3] = h.x + h.nx * w; pos[j * 6 + 4] = 0.09; pos[j * 6 + 5] = h.z + h.nz * w;
      }
      ribbon.mesh.geometry.attributes.position.needsUpdate = true;
      ribbon.mesh.material.opacity = (kart.isPlayer ? 0.38 : 0.88) * Math.min(1, kart.speed / 18);
      // Plates
      const plate = plates[i];
      plate.position.set(wp.x, 3.15, wp.z);
      const distToPlayer = Math.abs(kart.prog - raceNow.player.prog);
      plate.visible = !kart.isPlayer && distToPlayer < 85;
      if (kart.position === 1) noWake.position.set(wp.x, 4.15, wp.z);
    });
    noWake.visible = raceNow.phase === 'racing' || raceNow.phase === 'finished';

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
    speedLines.material.opacity = intensity * 0.75;
    if (intensity > 0.02) {
      for (let i = 0; i < LINES; i++) {
        const ang = (i / LINES) * Math.PI * 2 + time * 2.2;
        const r = 3.4 + (i % 5) * 0.85;
        const back = -2 - (i % 7) * 1.35 - ((time * 38 + i * 3) % 6);
        const cx = pw.x + pw.nx * Math.cos(ang) * r + pw.tx * back;
        const cz = pw.z + pw.nz * Math.cos(ang) * r + pw.tz * back;
        const cy = 1.1 + Math.sin(ang) * r * 0.55;
        linePos[i * 6] = cx; linePos[i * 6 + 1] = cy; linePos[i * 6 + 2] = cz;
        linePos[i * 6 + 3] = cx - pw.tx * 2.6; linePos[i * 6 + 4] = cy; linePos[i * 6 + 5] = cz - pw.tz * 2.6;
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
