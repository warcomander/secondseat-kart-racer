SS.render.kartFactory = (() => {
// Kart builder: hull, nose, side pods, seat, driver with helmet and arms
// on the wheel, four turning wheels, rear wing, exhausts and a harbour
// sail fin carrying the number roundel. Distinct colour per racer.
const { roundelTexture } = SS.render.textures;
const THREE = window.THREE;

function mat(color, rough, metal) {
  return new THREE.MeshStandardMaterial({ color, roughness: rough ?? 0.55, metalness: metal ?? 0.08 });
}
function box(w, h, d, material, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z);
  m.castShadow = true;
  return m;
}
function css(hex) { return '#' + hex.toString(16).padStart(6, '0'); }

function buildKart(racer) {
  const group = new THREE.Group();
  const body = mat(racer.color, 0.34, 0.15); body.emissive = new THREE.Color(racer.color); body.emissiveIntensity = 0.1;
  const accent = mat(racer.accent, 0.5, 0.05);
  const dark = mat(0x1a2129, 0.8, 0.1);
  const chrome = mat(0xc8d2da, 0.25, 0.85);

  // Hull and nose (kart faces +Z)
  group.add(box(1.5, 0.42, 2.5, body, 0, 0.46, -0.1));
  const nose = box(1.06, 0.3, 0.95, body, 0, 0.4, 1.42);
  nose.rotation.x = 0.1;
  group.add(nose);
  group.add(box(1.14, 0.1, 0.5, accent, 0, 0.58, 1.28)); // nose stripe
  group.add(box(0.58, 0.42, 1.7, accent, -0.95, 0.46, -0.15)); // side pods
  group.add(box(0.58, 0.42, 1.7, accent, 0.95, 0.46, -0.15));
  group.add(box(0.5, 0.1, 2.2, accent, 0, 0.72, -0.18)); // centre stripe
  group.add(box(1.7, 0.14, 0.4, dark, 0, 0.24, 1.78)); // front bumper
  // Headlights
  for (const sx of [-0.42, 0.42]) {
    const lamp = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0xfff2b0, emissive: 0xffd76a, emissiveIntensity: 1.6 }));
    lamp.position.set(sx, 0.5, 1.86);
    group.add(lamp);
  }
  // Seat and driver
  group.add(box(0.95, 0.75, 0.22, dark, 0, 0.86, -0.92));
  group.add(box(0.95, 0.2, 0.85, dark, 0, 0.6, -0.55));
  const torso = box(0.72, 0.78, 0.44, accent, 0, 1.12, -0.62);
  torso.rotation.x = -0.12;
  group.add(torso);
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.4, 24, 18), mat(racer.color, 0.25, 0.2));
  helmet.position.set(0, 1.78, -0.58);
  helmet.castShadow = true;
  group.add(helmet);
  const visor = box(0.58, 0.2, 0.1, mat(0x10202e, 0.15, 0.6), 0, 1.8, -0.24);
  group.add(visor);
  const helmetBand = new THREE.Mesh(new THREE.CylinderGeometry(0.405, 0.405, 0.17, 24, 1, true),
    mat(0x16202c, 0.4, 0.3));
  helmetBand.position.set(0, 1.82, -0.58);
  group.add(helmetBand);
  group.add(box(0.2, 0.52, 0.08, accent, 0, 1.86, -0.97)); // rear helmet stripe
  group.add(box(0.16, 0.1, 0.72, accent, 0, 2.14, -0.58)); // helmet stripe
  // Arms to the wheel
  for (const sx of [-1, 1]) {
    const arm = box(0.17, 0.17, 0.85, accent, sx * 0.42, 1.18, -0.08);
    arm.rotation.x = 0.5;
    arm.rotation.y = -sx * 0.25;
    group.add(arm);
  }
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.055, 10, 24), dark);
  wheel.position.set(0, 1.08, 0.22);
  wheel.rotation.x = -0.6;
  group.add(wheel);
  group.add(box(0.09, 0.09, 0.5, chrome, 0, 0.92, 0.05));

  // Wheels: fat rears, smaller fronts, hub discs, all touching the ground
  const wheels = [];
  const tyre = mat(0x14181d, 0.92, 0);
  const hub = mat(0xf2c200, 0.35, 0.5);
  const wheelAt = (x, z, r, w) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, r, z);
    const tyreMesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 22), tyre);
    tyreMesh.rotation.z = Math.PI / 2;
    tyreMesh.castShadow = true;
    pivot.add(tyreMesh);
    for (const side of [-1, 1]) {
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.52, r * 0.52, 0.04, 18), hub);
      disc.rotation.z = Math.PI / 2;
      disc.position.x = side * (w / 2 + 0.01);
      pivot.add(disc);
    }
    group.add(pivot);
    wheels.push(pivot);
    return pivot;
  };
  wheelAt(-0.98, 1.18, 0.34, 0.3);
  wheelAt(0.98, 1.18, 0.34, 0.3);
  wheelAt(-1.02, -1.05, 0.44, 0.42);
  wheelAt(1.02, -1.05, 0.44, 0.42);

  // Rear wing on struts with endplates
  group.add(box(0.1, 0.55, 0.1, dark, -0.55, 0.95, -1.42));
  group.add(box(0.1, 0.55, 0.1, dark, 0.55, 0.95, -1.42));
  const wing = box(2.25, 0.11, 0.62, body, 0, 1.34, -1.52);
  wing.rotation.x = 0.18;
  group.add(wing);
  group.add(box(0.07, 0.52, 0.68, accent, -1.12, 1.3, -1.52));
  group.add(box(0.07, 0.52, 0.68, accent, 1.12, 1.3, -1.52));
  // Exhausts
  for (const sx of [-0.34, 0.34]) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.5, 12), chrome);
    pipe.rotation.x = Math.PI / 2 - 0.15;
    pipe.position.set(sx, 0.42, -1.5);
    group.add(pipe);
  }
  // Harbour sail fin with the number roundel
  const finShape = new THREE.Shape();
  finShape.moveTo(0, 0); finShape.lineTo(0, 1.15); finShape.lineTo(0.85, 0.12); finShape.lineTo(0, 0);
  const fin = new THREE.Mesh(
    new THREE.ExtrudeGeometry(finShape, { depth: 0.05, bevelEnabled: false }),
    new THREE.MeshStandardMaterial({ color: racer.accent, roughness: 0.6, side: THREE.DoubleSide }));
  fin.rotation.y = Math.PI / 2;
  fin.position.set(0.03, 1.02, -0.15);
  fin.castShadow = true;
  group.add(fin);
  const roundel = new THREE.Mesh(
    new THREE.CircleGeometry(0.34, 24),
    new THREE.MeshBasicMaterial({ map: roundelTexture(racer.number, css(racer.color)), transparent: true }));
  roundel.position.set(0, 0.72, -1.36);
  roundel.rotation.y = Math.PI;
  group.add(roundel);
  const noseRoundel = roundel.clone();
  noseRoundel.position.set(0, 0.66, 1.32);
  noseRoundel.rotation.set(-0.5, 0, 0);
  noseRoundel.scale.setScalar(0.8);
  group.add(noseRoundel);

  // Boost flame cones (hidden until boost)
  const flames = [];
  for (const sx of [-0.34, 0.34]) {
    const flame = new THREE.Group();
    const outer = new THREE.Mesh(new THREE.ConeGeometry(0.3, 2.0, 12),
      new THREE.MeshBasicMaterial({ color: 0xff7a1a, transparent: true, opacity: 0.9 }));
    outer.rotation.x = -Math.PI / 2; outer.position.z = -0.55;
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.17, 1.5, 12),
      new THREE.MeshBasicMaterial({ color: 0x53e0ff, transparent: true, opacity: 0.98 }));
    inner.rotation.x = -Math.PI / 2; inner.position.z = -0.35;
    flame.add(outer); flame.add(inner);
    flame.position.set(sx, 0.42, -1.85);
    flame.visible = false;
    group.add(flame);
    flames.push(flame);
  }
  // Shield bubble
  const shield = new THREE.Mesh(
    new THREE.SphereGeometry(1.85, 20, 14),
    new THREE.MeshBasicMaterial({ color: 0xffb3d9, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }));
  shield.position.y = 0.9;
  shield.scale.y = 0.75;
  shield.visible = false;
  group.add(shield);

  group.userData = { wheels, flames, shield, helmet };
  return group;
}
return { buildKart };
})();
