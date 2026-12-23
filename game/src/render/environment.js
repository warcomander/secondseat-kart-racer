SS.render.environment = (() => {
// Pellharbour at sunset: gradient sky, low sun, harbour water, lighthouse
// with a sweeping beam, warehouses, container stacks, cranes, a ferry,
// sailboat masts, grandstand, hills and circling gulls.
const { atFraction } = SS.render.trackMesh;
const { waterTexture, warehouseTexture, crowdTexture, signTexture } = SS.render.textures;
const { mulberry32 } = SS.core.rng;
const THREE = window.THREE;

// Deep cinematic dusk: indigo zenith, magenta belt, molten orange horizon.
const SKIES = [
  ['#131a4d', '#8e2f63', '#ff7a2e'],
  ['#10224f', '#a83a5e', '#ff8a3d'],
  ['#1d1450', '#7e2a6e', '#ff6a3d'],
  ['#0e1e4a', '#9c3550', '#ffa03d'],
];

function buildEnvironment(race) {
  const track = race.track;
  const group = new THREE.Group();
  const rng = mulberry32(race.circuit.seed * 31 + 7);
  const skyCols = SKIES[race.circuit.sky % SKIES.length];

  // Sky dome with a sunset gradient
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(620, 24, 14),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: {
        top: { value: new THREE.Color(skyCols[0]) },
        mid: { value: new THREE.Color(skyCols[1]) },
        low: { value: new THREE.Color(skyCols[2]) },
      },
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `varying vec3 vP; uniform vec3 top; uniform vec3 mid; uniform vec3 low;
        float hash(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,45.164))) * 43758.5453); }
        void main(){ vec3 d = normalize(vP); float h = d.y;
          vec3 c = h > 0.16 ? mix(mid, top, smoothstep(0.16, 0.62, h)) : mix(low, mid, smoothstep(-0.08, 0.16, h));
          float sunward = pow(max(dot(normalize(vec3(d.x, 0.0, d.z)), normalize(vec3(-0.55, 0.0, -1.0))), 0.0), 3.0);
          c += vec3(1.0, 0.42, 0.12) * sunward * exp(-abs(h - 0.05) * 7.0) * 0.85;
          c += vec3(1.0, 0.75, 0.45) * pow(max(dot(d, normalize(vec3(-0.55, 0.16, -1.0))), 0.0), 18.0) * 0.9;
          float star = step(0.9985, hash(floor(d * 220.0))) * smoothstep(0.35, 0.8, h);
          c += vec3(0.9, 0.93, 1.0) * star * 0.8;
          gl_FragColor = vec4(c, 1.0); }`,
    }));
  group.add(sky);

  // Sun disc + glow, low over the harbour mouth
  const sunDir = new THREE.Vector3(-0.55, 0.16, -1).normalize();
  const sun = new THREE.Mesh(new THREE.CircleGeometry(38, 40),
    new THREE.MeshBasicMaterial({ color: 0xfff3c0, fog: false }));
  sun.position.copy(sunDir).multiplyScalar(560);
  sun.lookAt(0, 0, 0);
  group.add(sun);
  for (const [r, col, op] of [[70, 0xffa03d, 0.5], [125, 0xff6a3d, 0.3], [205, 0xc94a7a, 0.17]]) {
    const glow = new THREE.Mesh(new THREE.CircleGeometry(r, 40),
      new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, fog: false, depthWrite: false, blending: THREE.AdditiveBlending }));
    glow.position.copy(sunDir).multiplyScalar(552);
    glow.lookAt(0, 0, 0);
    group.add(glow);
  }

  // Clouds: flattened pink clusters
  const cloudMat = new THREE.MeshBasicMaterial({ color: 0x4a2a5e, transparent: true, opacity: 0.88, fog: false });
  const cloudLitMat = new THREE.MeshBasicMaterial({ color: 0xff8a5e, transparent: true, opacity: 0.75, fog: false });
  const clouds = [];
  for (let i = 0; i < 24; i++) {
    const cloud = new THREE.Group();
    const n = 3 + Math.floor(rng() * 4);
    for (let j = 0; j < n; j++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(10 + rng() * 15, 12, 9), cloudMat);
      puff.position.set(j * 15 - n * 7, rng() * 4, rng() * 8);
      puff.scale.set(1.7, 0.3, 1);
      cloud.add(puff);
      const belly = new THREE.Mesh(new THREE.SphereGeometry(9 + rng() * 12, 12, 9), cloudLitMat);
      belly.position.set(puff.position.x, -2.6, puff.position.z);
      belly.scale.set(1.7, 0.18, 1);
      cloud.add(belly);
    }
    const ang = rng() * Math.PI * 2;
    const dist = 330 + rng() * 180;
    cloud.position.set(Math.cos(ang) * dist, 105 + rng() * 75, Math.sin(ang) * dist);
    group.add(cloud);
    clouds.push(cloud);
  }

  // Harbour water
  const waterTex = waterTexture();
  waterTex.repeat.set(72, 72);
  const water = new THREE.Mesh(new THREE.CircleGeometry(600, 40),
    new THREE.MeshStandardMaterial({ map: waterTex, color: 0x2a7aa8, roughness: 0.16, metalness: 0.55 }));
  water.rotation.x = -Math.PI / 2;
  water.position.y = -1.15;
  group.add(water);
  // Sun glitter path: additive sparkles in a corridor toward the sunset,
  // plus sparse cyan sparkle everywhere — the water mirrors the sky.
  {
    const N = 900; const pos = new Float32Array(N * 3); const col = new Float32Array(N * 3);
    const cA = new THREE.Color(0xff9a3d); const cB = new THREE.Color(0x7fe8ff); const tmp = new THREE.Color();
    for (let i = 0; i < N; i++) {
      const sunPath = i < 620;
      const d = 30 + rng() * 430;
      const spread = sunPath ? (rng() - 0.5) * (18 + d * 0.22) : 0;
      const ang = rng() * Math.PI * 2;
      const x = sunPath ? sunDir.x * d - sunDir.z * spread : Math.cos(ang) * d;
      const z = sunPath ? sunDir.z * d + sunDir.x * spread : Math.sin(ang) * d;
      pos.set([x, -0.92 + rng() * 0.12, z], i * 3);
      tmp.copy(sunPath ? cA : cB).multiplyScalar(0.45 + rng() * 0.9);
      col.set([tmp.r, tmp.g, tmp.b], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const glitter = new THREE.Points(g, new THREE.PointsMaterial({
      size: 1.7, vertexColors: true, transparent: true, opacity: 0.85,
      depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }));
    group.add(glitter);
  }

  // Distant hills ring
  for (const [count, dist, col, hBase] of [[16, 500, 0x3a2a5e, 62], [13, 415, 0x1d2447, 40]]) {
    const hillMat = new THREE.MeshStandardMaterial({ color: col, roughness: 1, flatShading: true });
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + rng() * 0.22;
      const hill = new THREE.Mesh(new THREE.ConeGeometry(85 + rng() * 95, hBase + rng() * 48, 7), hillMat);
      hill.position.set(Math.cos(ang) * dist, 4, Math.sin(ang) * dist);
      group.add(hill);
    }
  }
  // Far harbour town skyline: lit-window silhouettes ringing the water,
  // a clock tower and spire among them — depth behind the causeway.
  {
    const townTex = warehouseTexture('#2a3350');
    const townMat = new THREE.MeshStandardMaterial({ map: townTex, roughness: 0.9, emissive: 0xffb36b, emissiveIntensity: 0.22, emissiveMap: townTex });
    for (let i = 0; i < 52; i++) {
      const ang = (i / 52) * Math.PI * 2 + rng() * 0.06;
      const dist = 315 + rng() * 55;
      const w = 16 + rng() * 20; const h = 15 + rng() * 34;
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 14), townMat);
      b.position.set(Math.cos(ang) * dist, h / 2 - 1.5, Math.sin(ang) * dist);
      b.rotation.y = -ang + Math.PI / 2;
      group.add(b);
      if (i % 13 === 4) { // spire
        const spire = new THREE.Mesh(new THREE.ConeGeometry(4.5, 17, 6),
          new THREE.MeshStandardMaterial({ color: 0x141c33, roughness: 0.9 }));
        spire.position.set(b.position.x, h + 6.5, b.position.z);
        group.add(spire);
      }
    }
  }

  // Lighthouse on its rock, beam sweeping
  const lhAt = atFraction(track, 0.46, -58, 0);
  const lighthouse = new THREE.Group();
  const rock = new THREE.Mesh(new THREE.ConeGeometry(13, 9, 8),
    new THREE.MeshStandardMaterial({ color: 0x6a6f78, roughness: 1 }));
  rock.position.y = 1.5;
  lighthouse.add(rock);
  for (let i = 0; i < 5; i++) {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(3.1 - i * 0.22, 3.3 - i * 0.22, 4.4, 14),
      new THREE.MeshStandardMaterial({ color: i % 2 ? 0xe63b2e : 0xf5f0e6, roughness: 0.6 }));
    band.position.y = 7 + i * 4.4;
    band.castShadow = true;
    lighthouse.add(band);
  }
  const lampRoom = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 2.4, 12),
    new THREE.MeshStandardMaterial({ color: 0x22344a, emissive: 0xffd76a, emissiveIntensity: 2.4 }));
  lampRoom.position.y = 30;
  lighthouse.add(lampRoom);
  const lhRoof = new THREE.Mesh(new THREE.ConeGeometry(2.6, 2.2, 12),
    new THREE.MeshStandardMaterial({ color: 0x22344a, roughness: 0.7 }));
  lhRoof.position.y = 32.2;
  lighthouse.add(lhRoof);
  const lhHalo = new THREE.Mesh(new THREE.SphereGeometry(4.6, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0xffc46a, transparent: true, opacity: 0.34, depthWrite: false, blending: THREE.AdditiveBlending }));
  lhHalo.position.y = 30;
  lighthouse.add(lhHalo);
  const beam = new THREE.Mesh(new THREE.ConeGeometry(8, 110, 16, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: 0.24, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
  beam.rotation.z = Math.PI / 2;
  beam.position.set(55, 30, 0);
  const beamPivot = new THREE.Group();
  beamPivot.add(beam);
  lighthouse.add(beamPivot);
  lighthouse.position.copy(lhAt.pos);
  group.add(lighthouse);

  // Warehouses, containers and cranes around the loop
  const warehouseCols = ['#6e3a30', '#33465e', '#7a5a34', '#2e5a4c', '#5e3a56', '#7a4a26'];
  const containerCols = [0xe63b2e, 0x2470e0, 0x12b5a5, 0xf28c13, 0xe94fa2, 0x5b8c2a];
  for (let i = 0; i < 22; i++) {
    const f = (i + 0.4) / 22;
    const side = i % 3 === 0 ? 1 : -1;
    const dist = side * (34 + rng() * 30);
    const at = atFraction(track, f, dist, 0);
    const quay = new THREE.Mesh(new THREE.BoxGeometry(32, 1.6, 25),
      new THREE.MeshStandardMaterial({ color: 0x66563f, roughness: 0.95 }));
    quay.position.copy(at.pos).y = -1.1;
    quay.rotation.y = at.heading;
    group.add(quay);
    if (i % 3 === 2) {
      // Container stack
      const stack = new THREE.Group();
      const levels = 2 + Math.floor(rng() * 3);
      for (let lv = 0; lv < levels; lv++) {
        const boxMesh = new THREE.Mesh(new THREE.BoxGeometry(12, 2.9, 3.2),
          new THREE.MeshStandardMaterial({ color: containerCols[Math.floor(rng() * containerCols.length)], roughness: 0.65 }));
        boxMesh.position.y = 1.45 + lv * 2.95;
        boxMesh.rotation.y = (rng() - 0.5) * 0.14;
        boxMesh.castShadow = true;
        stack.add(boxMesh);
      }
      stack.position.copy(at.pos);
      stack.rotation.y = at.heading + (rng() - 0.5) * 0.7;
      group.add(stack);
    } else {
      const w = 19 + rng() * 15; const h = 10 + rng() * 11; const d = 13 + rng() * 7;
      const whTex = warehouseTexture(warehouseCols[i % warehouseCols.length]);
      const wh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d),
        new THREE.MeshStandardMaterial({ map: whTex, roughness: 0.85, emissive: 0xffc98a, emissiveIntensity: 0.34, emissiveMap: whTex }));
      wh.position.copy(at.pos).y = h / 2 - 0.4;
      wh.rotation.y = at.heading + (rng() - 0.5) * 0.5;
      wh.castShadow = true;
      group.add(wh);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.72, 3.6, 4),
        new THREE.MeshStandardMaterial({ color: 0x3a2e33, roughness: 0.9 }));
      roof.position.copy(at.pos).y = h + 1.2;
      roof.rotation.y = wh.rotation.y + Math.PI / 4;
      roof.scale.z = d / w;
      group.add(roof);
    }
  }
  // Cranes
  const craneMat = new THREE.MeshStandardMaterial({ color: 0xb34a1e, roughness: 0.6 });
  for (const f of [0.1, 0.34, 0.62, 0.86]) {
    const at = atFraction(track, f, -42, 0);
    const crane = new THREE.Group();
    for (const sx of [-6, 6]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(1.1, 26, 1.1), craneMat);
      leg.position.set(sx, 13, 0);
      crane.add(leg);
    }
    const jib = new THREE.Mesh(new THREE.BoxGeometry(30, 1.2, 1.2), craneMat);
    jib.position.y = 26;
    crane.add(jib);
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 13, 6),
      new THREE.MeshStandardMaterial({ color: 0x222222 }));
    cable.position.set(9, 19, 0);
    crane.add(cable);
    const load = new THREE.Mesh(new THREE.BoxGeometry(6, 2.6, 2.6),
      new THREE.MeshStandardMaterial({ color: 0x2470e0, roughness: 0.65 }));
    load.position.set(9, 11.4, 0);
    crane.add(load);
    for (const sx of [-6, 6]) { // diagonal brace + warning beacon
      const brace = new THREE.Mesh(new THREE.BoxGeometry(0.5, 17, 0.5), craneMat);
      brace.position.set(sx * 0.55, 15, 0);
      brace.rotation.z = sx > 0 ? 0.42 : -0.42;
      crane.add(brace);
    }
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xff2a1a, emissive: 0xff2a1a, emissiveIntensity: 2.6 }));
    beacon.position.set(-13, 27.2, 0);
    crane.add(beacon);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.8, 3),
      new THREE.MeshStandardMaterial({ color: 0x22344a, emissive: 0xffd98a, emissiveIntensity: 0.8 }));
    cab.position.set(4, 23.6, 0);
    crane.add(cab);
    crane.position.copy(at.pos);
    crane.rotation.y = at.heading + 0.5;
    group.add(crane);
  }

  // Grandstand by the start with a crowd and a banner
  const gsAt = atFraction(track, 0.985, -26, 0);
  const stand = new THREE.Group();
  const crowdTex = crowdTexture();
  crowdTex.repeat.set(3, 1);
  const tiers = new THREE.Mesh(new THREE.BoxGeometry(34, 8, 9),
    new THREE.MeshStandardMaterial({ map: crowdTex, roughness: 0.9 }));
  tiers.position.y = 4.6;
  tiers.rotation.x = -0.18;
  stand.add(tiers);
  const standRoof = new THREE.Mesh(new THREE.BoxGeometry(36, 0.5, 11),
    new THREE.MeshStandardMaterial({ color: 0xe63b2e, roughness: 0.6 }));
  standRoof.position.y = 10.4;
  standRoof.rotation.x = -0.12;
  stand.add(standRoof);
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(26, 3.4),
    new THREE.MeshBasicMaterial({ map: signTexture(['FIRST PLACE TOWS', 'THE WHOLE PACK'], '#16283c', '#ffffff', '#ffd23f'), side: THREE.DoubleSide }));
  banner.position.set(0, 8.2, 5.2);
  stand.add(banner);
  for (const sx of [-15, 15]) { // floodlight pylons, lit for the dusk final
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 15, 8),
      new THREE.MeshStandardMaterial({ color: 0x1a2432, roughness: 0.6 }));
    pole.position.set(sx, 7.5, 3.5);
    stand.add(pole);
    const head = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.5, 0.5),
      new THREE.MeshStandardMaterial({ color: 0xfff6d8, emissive: 0xfff0b8, emissiveIntensity: 2.2 }));
    head.position.set(sx, 15.4, 3.5);
    stand.add(head);
    const halo = new THREE.Mesh(new THREE.SphereGeometry(3.4, 14, 10),
      new THREE.MeshBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending }));
    halo.position.set(sx, 15.4, 3.5);
    stand.add(halo);
  }
  stand.position.copy(gsAt.pos);
  stand.rotation.y = gsAt.heading + Math.PI;
  group.add(stand);

  // Ferry crossing the harbour mouth
  const ferry = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.BoxGeometry(34, 4.5, 9),
    new THREE.MeshStandardMaterial({ color: 0x22344a, roughness: 0.6 }));
  hull.position.y = 1.4;
  ferry.add(hull);
  const ferryTex = warehouseTexture('#cfc4ae');
  const decks = new THREE.Mesh(new THREE.BoxGeometry(26, 5.5, 7.6),
    new THREE.MeshStandardMaterial({ map: ferryTex, roughness: 0.7, emissive: 0xffc98a, emissiveIntensity: 0.4, emissiveMap: ferryTex }));
  decks.position.y = 6.2;
  ferry.add(decks);
  const funnel = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.7, 5, 12),
    new THREE.MeshStandardMaterial({ color: 0xe63b2e, roughness: 0.6 }));
  funnel.position.set(-8, 11, 0);
  ferry.add(funnel);
  group.add(ferry);

  // Sailboat masts inside the loop
  const mastMat = new THREE.MeshStandardMaterial({ color: 0x8a6a42, roughness: 0.8 });
  const sailMat = new THREE.MeshStandardMaterial({ color: 0xf7f2e4, roughness: 0.85, side: THREE.DoubleSide });
  for (let i = 0; i < 17; i++) {
    const f = rng();
    const at = atFraction(track, f, (i % 2 ? 1 : -1) * (22 + rng() * 16), 0);
    const boat = new THREE.Group();
    const boatHull = new THREE.Mesh(new THREE.ConeGeometry(1.7, 7.5, 6),
      new THREE.MeshStandardMaterial({ color: containerCols[i % containerCols.length], roughness: 0.6 }));
    boatHull.rotation.x = Math.PI / 2;
    boatHull.scale.y = 1;
    boatHull.position.y = 0.2;
    boat.add(boatHull);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 11, 6), mastMat);
    mast.position.y = 5.5;
    boat.add(mast);
    const sailShape = new THREE.Shape();
    sailShape.moveTo(0, 0); sailShape.lineTo(0, 9.4); sailShape.lineTo(4.6, 0.4); sailShape.lineTo(0, 0);
    const sailTint = [0xf7f2e4, 0xffd9a8, 0xbdf3ff, 0xffc4d6][i % 4];
    const sail = new THREE.Mesh(new THREE.ShapeGeometry(sailShape),
      new THREE.MeshStandardMaterial({ color: sailTint, roughness: 0.85, side: THREE.DoubleSide, emissive: 0xff9a5e, emissiveIntensity: 0.14 }));
    sail.position.y = 1.2;
    boat.add(sail);
    const jibShape = new THREE.Shape();
    jibShape.moveTo(0, 0); jibShape.lineTo(0, 7.6); jibShape.lineTo(-3.4, 0.3); jibShape.lineTo(0, 0);
    const jib = new THREE.Mesh(new THREE.ShapeGeometry(jibShape), sailMat);
    jib.position.y = 1.2;
    boat.add(jib);
    const mastLight = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xfff2b0, emissive: 0xffc46a, emissiveIntensity: 2.2 }));
    mastLight.position.y = 11.2;
    boat.add(mastLight);
    boat.scale.setScalar(1.25);
    boat.position.copy(at.pos).y = -0.7;
    boat.rotation.y = rng() * Math.PI * 2;
    group.add(boat);
  }

  // Circling gulls
  const gulls = [];
  const gullMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
  for (let i = 0; i < 14; i++) {
    const gull = new THREE.Group();
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.42), gullMat);
      wing.position.x = side * 0.72;
      wing.rotation.z = side * 0.5;
      gull.add(wing);
    }
    gull.userData = { radius: 60 + rng() * 130, height: 26 + rng() * 30, speed: 0.05 + rng() * 0.06, phase: rng() * 9 };
    group.add(gull);
    gulls.push(gull);
  }

  return { group, waterTex, beamPivot, ferry, gulls, clouds, sunDir };
}
return { buildEnvironment };
})();
