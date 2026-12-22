SS.render.environment = (() => {
// Pellharbour at sunset: gradient sky, low sun, harbour water, lighthouse
// with a sweeping beam, warehouses, container stacks, cranes, a ferry,
// sailboat masts, grandstand, hills and circling gulls.
const { atFraction } = SS.render.trackMesh;
const { HALF_WIDTH } = SS.sim.trackMath;
const { waterTexture, warehouseTexture, crowdTexture, signTexture } = SS.render.textures;
const { mulberry32 } = SS.core.rng;
const THREE = window.THREE;

const SKIES = [
  ['#1d2a6e', '#e85a6a', '#ff9e3d'],
  ['#274b73', '#e8785a', '#ffd29d'],
  ['#3a3566', '#c94f72', '#ff9e64'],
  ['#1f3a5f', '#dd6a4c', '#ffc46a'],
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
        void main(){ float h = normalize(vP).y;
          vec3 c = h > 0.22 ? mix(mid, top, smoothstep(0.22, 0.75, h)) : mix(low, mid, smoothstep(-0.06, 0.22, h));
          gl_FragColor = vec4(c, 1.0); }`,
    }));
  group.add(sky);

  // Sun disc + glow, low over the harbour mouth
  const sunDir = new THREE.Vector3(-0.55, 0.16, -1).normalize();
  const sun = new THREE.Mesh(new THREE.CircleGeometry(62, 40),
    new THREE.MeshBasicMaterial({ color: 0xffdf8a, fog: false }));
  sun.position.copy(sunDir).multiplyScalar(560);
  sun.lookAt(0, 0, 0);
  group.add(sun);
  const glow = new THREE.Mesh(new THREE.CircleGeometry(135, 40),
    new THREE.MeshBasicMaterial({ color: 0xffb36b, transparent: true, opacity: 0.45, fog: false, depthWrite: false }));
  glow.position.copy(sunDir).multiplyScalar(555);
  glow.lookAt(0, 0, 0);
  group.add(glow);

  // Clouds: flattened pink clusters
  const cloudMats = [0xffb59a, 0xf5a8c0, 0xffd29d, 0xefa8c8].map((c) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.78, fog: false }));
  const clouds = [];
  for (let i = 0; i < 30; i++) {
    const cloud = new THREE.Group();
    const n = 3 + Math.floor(rng() * 3);
    for (let j = 0; j < n; j++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(9 + rng() * 13, 12, 9), cloudMats[i % cloudMats.length]);
      puff.position.set(j * 13 - n * 6, rng() * 4, rng() * 8);
      puff.scale.y = 0.38;
      cloud.add(puff);
    }
    const ang = rng() * Math.PI * 2;
    const dist = 260 + rng() * 220;
    cloud.position.set(Math.cos(ang) * dist, 68 + rng() * 85, Math.sin(ang) * dist);
    group.add(cloud);
    clouds.push(cloud);
  }

  // Harbour water
  const waterTex = waterTexture();
  waterTex.repeat.set(72, 72);
  const water = new THREE.Mesh(new THREE.CircleGeometry(600, 40),
    new THREE.MeshStandardMaterial({ map: waterTex, color: 0x1fa8c4, roughness: 0.32, metalness: 0.25 }));
  water.rotation.x = -Math.PI / 2;
  water.position.y = -1.15;
  group.add(water);

  // Distant hills ring
  const hillMat = new THREE.MeshStandardMaterial({ color: 0x4a3570, roughness: 1 });
  for (let i = 0; i < 20; i++) {
    const ang = (i / 20) * Math.PI * 2 + rng() * 0.2;
    const hill = new THREE.Mesh(new THREE.ConeGeometry(95 + rng() * 95, 58 + rng() * 62, 7), hillMat);
    hill.position.set(Math.cos(ang) * 420, 4, Math.sin(ang) * 420);
    group.add(hill);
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
    new THREE.MeshStandardMaterial({ color: 0x22344a, emissive: 0xffd76a, emissiveIntensity: 0.9 }));
  lampRoom.position.y = 30;
  lighthouse.add(lampRoom);
  const lhRoof = new THREE.Mesh(new THREE.ConeGeometry(2.6, 2.2, 12),
    new THREE.MeshStandardMaterial({ color: 0x22344a, roughness: 0.7 }));
  lhRoof.position.y = 32.2;
  lighthouse.add(lhRoof);
  const beam = new THREE.Mesh(new THREE.ConeGeometry(7, 95, 16, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }));
  beam.rotation.z = Math.PI / 2;
  beam.position.set(47, 30, 0);
  const beamPivot = new THREE.Group();
  beamPivot.add(beam);
  lighthouse.add(beamPivot);
  lighthouse.position.copy(lhAt.pos);
  group.add(lighthouse);

  // Warehouses, containers and cranes around the loop
  const warehouseCols = ['#6e3a2c', '#3f5872', '#7a5a30', '#46685a', '#5e4460'];
  const containerCols = [0xe63b2e, 0x2470e0, 0x12b5a5, 0xf28c13, 0xe94fa2, 0x5b8c2a];
  for (let i = 0; i < 28; i++) {
    const f = (i + 0.4) / 28;
    const side = i % 3 === 0 ? 1 : -1;
    const dist = side * (31 + rng() * 26);
    const at = atFraction(track, f, dist, 0);
    const quay = new THREE.Mesh(new THREE.BoxGeometry(32, 1.6, 25),
      new THREE.MeshStandardMaterial({ color: 0x66563f, roughness: 0.95 }));
    quay.position.copy(at.pos).y = -1.1;
    quay.rotation.y = at.heading;
    group.add(quay);
    if (i % 3 !== 0) {
      // Container stack
      const stack = new THREE.Group();
      const levels = 3 + Math.floor(rng() * 3);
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
      const w = 20 + rng() * 15; const h = 12 + rng() * 9; const d = 13 + rng() * 7;
      const wh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d),
        new THREE.MeshStandardMaterial({ map: warehouseTexture(warehouseCols[i % warehouseCols.length]), roughness: 0.85 }));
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
  const craneMat = new THREE.MeshStandardMaterial({ color: 0xd96c2e, roughness: 0.6 });
  for (const f of [0.08, 0.34, 0.58, 0.86]) {
    const at = atFraction(track, f, -34, 0);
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
    new THREE.MeshBasicMaterial({ map: signTexture(['SECONDSEAT GP', 'SECOND IS THE FASTEST SEAT'], '#16283c', '#ffffff', '#ffd23f'), side: THREE.DoubleSide }));
  banner.position.set(0, 8.2, 5.2);
  stand.add(banner);
  stand.position.copy(gsAt.pos);
  stand.rotation.y = gsAt.heading + Math.PI;
  group.add(stand);

  // Ferry crossing the harbour mouth
  const ferry = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.BoxGeometry(34, 4.5, 9),
    new THREE.MeshStandardMaterial({ color: 0x22344a, roughness: 0.6 }));
  hull.position.y = 1.4;
  ferry.add(hull);
  const decks = new THREE.Mesh(new THREE.BoxGeometry(26, 5.5, 7.6),
    new THREE.MeshStandardMaterial({ map: warehouseTexture('#e8e2d4'), roughness: 0.7 }));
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
  for (let i = 0; i < 18; i++) {
    const f = rng();
    const at = atFraction(track, f, (i % 2 ? 1 : -1) * (25 + rng() * 16), 0);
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
    const sail = new THREE.Mesh(new THREE.ShapeGeometry(sailShape), sailMat);
    sail.position.y = 1.2;
    boat.add(sail);
    boat.position.copy(at.pos).y = -0.7;
    boat.rotation.y = rng() * Math.PI * 2;
    group.add(boat);
  }


  // Lantern strings + bunting across the causeway: festival density
  // overhead so no shot has empty sky over the track.
  const lanternCols = [0xffd23f, 0xe63b2e, 0x19c2e6, 0xe94fa2, 0x7fe870, 0xff8a3d];
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x22344a, roughness: 0.6 });
  for (let i = 0; i < 16; i++) {
    const f = (i + 0.5) / 16;
    const a = atFraction(track, f, -(HALF_WIDTH + 1.6), 0);
    const b = atFraction(track, f, HALF_WIDTH + 1.6, 0);
    for (const end of [a, b]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.17, 8.6, 8), poleMat);
      pole.position.copy(end.pos).y = 4.3;
      group.add(pole);
    }
    const topA = a.pos.clone(); topA.y = 8.6;
    const topB = b.pos.clone(); topB.y = 8.6;
    for (let j = 0; j <= 12; j++) {
      const t = j / 12;
      const p = topA.clone().lerp(topB, t);
      p.y -= Math.sin(t * Math.PI) * 1.5;
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 8),
        new THREE.MeshBasicMaterial({ color: lanternCols[(i + j) % lanternCols.length] }));
      bulb.position.copy(p).y -= 0.42;
      group.add(bulb);
      if (j < 12) {
        const flagShape = new THREE.Shape();
        flagShape.moveTo(-0.42, 0); flagShape.lineTo(0.42, 0); flagShape.lineTo(0, -0.95); flagShape.lineTo(-0.42, 0);
        const flag = new THREE.Mesh(new THREE.ShapeGeometry(flagShape),
          new THREE.MeshBasicMaterial({ color: lanternCols[(i + j + 3) % lanternCols.length], side: THREE.DoubleSide }));
        const fp = topA.clone().lerp(topB, (j + 0.5) / 12);
        fp.y -= Math.sin(((j + 0.5) / 12) * Math.PI) * 1.5;
        flag.position.copy(fp);
        flag.rotation.y = a.heading;
        group.add(flag);
      }
    }
  }

  // Distant harbour town ring: lit silhouettes filling the horizon
  for (let i = 0; i < 44; i++) {
    const ang = (i / 44) * Math.PI * 2 + rng() * 0.1;
    const dist = 370 + rng() * 100;
    const h = 18 + rng() * 36;
    const tower = new THREE.Mesh(new THREE.BoxGeometry(18 + rng() * 16, h, 18),
      new THREE.MeshStandardMaterial({ map: warehouseTexture(['#3a3566', '#54304a', '#274b5e'][i % 3]), roughness: 0.9 }));
    tower.position.set(Math.cos(ang) * dist, h / 2 - 2, Math.sin(ang) * dist);
    tower.rotation.y = -ang;
    group.add(tower);
  }

  // Circling gulls
  const gulls = [];
  const gullMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
  for (let i = 0; i < 24; i++) {
    const gull = new THREE.Group();
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.55), gullMat);
      wing.position.x = side * 1.0;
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
