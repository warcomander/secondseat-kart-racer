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
  const body = mat(racer.color, 0.2, 0.3); // glossy gelcoat, catches the sunset
  body.emissive = new THREE.Color(racer.color); body.emissiveIntensity = 0.16;
  const accent = mat(racer.accent, 0.5, 0.05);
  const dark = mat(0x1a2129, 0.8, 0.1);
  const chrome = mat(0xc8d2da, 0.25, 0.85);

  // Hull and nose (kart faces +Z)
  group.add(box(1.5, 0.42, 2.5, body, 0, 0.46, -0.1));
  const nose = box(1.06, 0.3, 0.95, body, 0, 0.4, 1.42);
  nose.rotation.x = 0.1;
  group.add(nose);
  group.add(box(1.14, 0.1, 0.5, accent, 0, 0.58, 1.28)); // nose stripe
  group.add(box(0.5, 0.34, 1.5, accent, -0.92, 0.44, -0.15)); // side pods
  group.add(box(0.5, 0.34, 1.5, accent, 0.92, 0.44, -0.15));
  group.add(box(0.54, 0.16, 0.7, dark, -0.92, 0.52, 0.42)); // sidepod intakes
  group.add(box(0.54, 0.16, 0.7, dark, 0.92, 0.52, 0.42));
  group.add(box(1.7, 0.14, 0.4, dark, 0, 0.24, 1.78)); // front bumper
  group.add(box(1.9, 0.07, 0.55, accent, 0, 0.16, 1.95)); // front splitter wing
  group.add(box(0.07, 0.3, 0.5, body, -0.92, 0.3, 1.95));
  group.add(box(0.07, 0.3, 0.5, body, 0.92, 0.3, 1.95));
  group.add(box(0.5, 0.06, 2.0, accent, 0, 0.7, -0.25)); // centre deck stripe
  // Underglow: dusk harbour neon pooling under the hull, racer-coloured
  const underglow = new THREE.Mesh(new THREE.CircleGeometry(1.75, 24),
    new THREE.MeshBasicMaterial({ color: racer.color, transparent: true, opacity: 0.18, depthWrite: false, blending: THREE.AdditiveBlending }));
  underglow.rotation.x = -Math.PI / 2;
  underglow.position.set(0, 0.045, -0.1);
  underglow.scale.set(1, 1.45, 1);
  group.add(underglow);
  // Headlights
  for (const sx of [-0.42, 0.42]) {
    const lamp = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0xfff2b0, emissive: 0xffd76a, emissiveIntensity: 2.8 }));
    lamp.position.set(sx, 0.5, 1.86);
    group.add(lamp);
    const beamCone = new THREE.Mesh(new THREE.ConeGeometry(0.85, 6.5, 14, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xffd98a, transparent: true, opacity: 0.045, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    beamCone.rotation.x = Math.PI / 2 + 0.06;
    beamCone.position.set(sx, 0.42, 5.0);
    group.add(beamCone);
  }
  // Seat and driver
  group.add(box(0.95, 0.75, 0.22, dark, 0, 0.86, -0.92));
  group.add(box(0.95, 0.2, 0.85, dark, 0, 0.6, -0.55));
  const torso = box(0.72, 0.78, 0.44, accent, 0, 1.12, -0.62);
  torso.rotation.x = -0.12;
  group.add(torso);
  group.add(box(0.74, 0.2, 0.46, body, 0, 1.3, -0.62)); // suit chest band in team colour
  for (const sx of [-1, 1]) { // shoulder pads
    const pad = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10), body);
    pad.position.set(sx * 0.44, 1.42, -0.6);
    pad.castShadow = true;
    group.add(pad);
  }
  const helmetMat = mat(racer.color, 0.14, 0.35);
  helmetMat.emissive = new THREE.Color(racer.color); helmetMat.emissiveIntensity = 0.22;
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 18), helmetMat);
  helmet.position.set(0, 1.78, -0.58);
  helmet.castShadow = true;
  group.add(helmet);
  const visorMat = mat(0x0a2a3c, 0.08, 0.7);
  visorMat.emissive = new THREE.Color(0x19c2e6); visorMat.emissiveIntensity = 0.55; // mirrored dusk visor
  const visor = box(0.62, 0.22, 0.12, visorMat, 0, 1.82, -0.22);
  group.add(visor);
  group.add(box(0.5, 0.16, 0.14, accent, 0, 1.6, -0.24)); // chin bar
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
      const wall = new THREE.Mesh(new THREE.TorusGeometry(r * 0.8, 0.035, 8, 26), accent);
      wall.rotation.y = Math.PI / 2;
      wall.position.x = side * (w / 2 + 0.015);
      pivot.add(wall);
      for (let sp = 0; sp < 5; sp++) { // hub spokes, read as spin at speed
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.03, r * 0.92, 0.09), dark);
        spoke.position.x = side * (w / 2 + 0.04);
        spoke.rotation.x = (sp / 5) * Math.PI;
        pivot.add(spoke);
      }
    }
    // translucent motion-blur disc on the outer face
    const blur = new THREE.Mesh(new THREE.CircleGeometry(r * 0.94, 22),
      new THREE.MeshBasicMaterial({ color: 0xd9e6ee, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }));
    blur.rotation.y = Math.PI / 2;
    blur.position.x = (x > 0 ? 1 : -1) * (w / 2 + 0.05);
    pivot.add(blur);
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
  const wing = box(1.9, 0.09, 0.55, body, 0, 1.28, -1.5);
  wing.rotation.x = 0.18;
  group.add(wing);
  group.add(box(0.06, 0.42, 0.6, accent, -0.95, 1.24, -1.5));
  group.add(box(0.06, 0.42, 0.6, accent, 0.95, 1.24, -1.5));
  for (let i = 0; i < 5; i++) group.add(box(0.07, 0.34, 0.55, dark, (i - 2) * 0.34, 0.3, -1.62)); // diffuser fins
  // Exhausts
  for (const sx of [-0.34, 0.34]) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.5, 12), chrome);
    pipe.rotation.x = Math.PI / 2 - 0.15;
    pipe.position.set(sx, 0.42, -1.5);
    group.add(pipe);
    const pipeGlow = new THREE.Mesh(new THREE.CircleGeometry(0.075, 12),
      new THREE.MeshBasicMaterial({ color: 0xff8a3d, transparent: true, opacity: 0.95 }));
    pipeGlow.position.set(sx, 0.46, -1.76);
    pipeGlow.rotation.y = Math.PI;
    group.add(pipeGlow);
  }
  // Harbour sail fin with the number roundel
  const finShape = new THREE.Shape();
  finShape.moveTo(0, 0); finShape.lineTo(0, 1.5); finShape.lineTo(1.05, 0.1); finShape.lineTo(0, 0);
  const finMat = new THREE.MeshStandardMaterial({ color: racer.color, roughness: 0.45, side: THREE.DoubleSide });
  finMat.emissive = new THREE.Color(racer.color); finMat.emissiveIntensity = 0.28;
  const fin = new THREE.Mesh(
    new THREE.ExtrudeGeometry(finShape, { depth: 0.05, bevelEnabled: false }), finMat);
  fin.rotation.y = Math.PI / 2;
  fin.position.set(0.03, 1.1, -0.72);
  fin.castShadow = true;
  group.add(fin);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 1.75, 8), chrome);
  mast.position.set(0, 1.92, -0.72);
  group.add(mast);
  const sailPennant = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.3, 0.78),
    new THREE.MeshBasicMaterial({ color: racer.accent, side: THREE.DoubleSide }));
  sailPennant.position.set(0, 2.68, -1.1);
  group.add(sailPennant);
  for (const side of [-1, 1]) { // sail accent stripe under the roundel
    const stripe = box(0.02, 0.16, 0.72, accent, side * 0.06, 1.34, -1.28);
    stripe.rotation.x = 0.32;
    group.add(stripe);
  }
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
  // Sail-fin roundels, readable from either side of the kart
  for (const side of [-1, 1]) {
    const sailRoundel = new THREE.Mesh(
      new THREE.CircleGeometry(0.32, 24),
      new THREE.MeshBasicMaterial({ map: roundelTexture(racer.number, css(racer.color)), transparent: true }));
    sailRoundel.position.set(side * 0.075, 1.78, -1.06);
    sailRoundel.rotation.y = side * Math.PI / 2;
    group.add(sailRoundel);
  }
  // Tow rope: coiled on the rear deck, running to the front tow hook —
  // the rope this whole championship is named after, on every kart.
  const ropeMat = mat(0xc9a15a, 0.9, 0);
  for (let i = 0; i < 3; i++) {
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.3 - i * 0.045, 0.075, 10, 24), ropeMat);
    coil.rotation.x = Math.PI / 2;
    coil.position.set(0.52, 0.74 + i * 0.13, -1.18);
    coil.castShadow = true;
    group.add(coil);
  }
  const ropeRun = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 2.9, 8), ropeMat);
  ropeRun.rotation.x = Math.PI / 2 - 0.03;
  ropeRun.position.set(0.72, 0.63, 0.28);
  group.add(ropeRun);
  const towHook = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.06, 8, 18),
    new THREE.MeshStandardMaterial({ color: 0xffd23f, roughness: 0.25, metalness: 0.8, emissive: 0xffaa00, emissiveIntensity: 0.5 }));
  towHook.position.set(0.52, 0.62, 1.82);
  group.add(towHook);
  // Driver gloves on the wheel
  for (const sx of [-1, 1]) {
    const glove = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), mat(0xf7f2e4, 0.7, 0));
    glove.position.set(sx * 0.3, 1.16, 0.18);
    group.add(glove);
  }

  // Boost flame cones (hidden until boost)
  const flames = [];
  for (const sx of [-0.34, 0.34]) {
    const flame = new THREE.Group();
    const outer = new THREE.Mesh(new THREE.ConeGeometry(0.34, 2.6, 14),
      new THREE.MeshBasicMaterial({ color: 0x19a6e6, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
    outer.rotation.x = -Math.PI / 2; outer.position.z = -0.5;
    flame.add(outer);
    const core = new THREE.Mesh(new THREE.ConeGeometry(0.19, 1.9, 12),
      new THREE.MeshBasicMaterial({ color: 0xeafcff, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false }));
    core.rotation.x = -Math.PI / 2; core.position.z = -0.25;
    flame.add(core);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.12, 1.1, 10),
      new THREE.MeshBasicMaterial({ color: 0xffa03d, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
    tip.rotation.x = -Math.PI / 2; tip.position.z = -1.35;
    flame.add(tip);
    flame.position.set(sx, 0.42, -2.3);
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

  // Turbo bubble: the boost state made visible — a soap-film shell with
  // rim rings, rising inner bubbles and speed streaks streaming past.
  // Shown whenever the kart is boosting (drift tier, tide surge, sling).
  const bubble = new THREE.Group();
  const shellMat = new THREE.MeshBasicMaterial({
    color: 0x53d8ff, transparent: true, opacity: 0.1,
    side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
  const shell = new THREE.Mesh(new THREE.SphereGeometry(1.88, 28, 20), shellMat);
  shell.position.y = 1.02;
  shell.scale.set(1, 0.86, 1.24);
  bubble.add(shell);
  const shell2 = new THREE.Mesh(new THREE.SphereGeometry(1.98, 28, 20),
    new THREE.MeshBasicMaterial({ color: 0xff7ad9, transparent: true, opacity: 0.045, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
  shell2.position.y = 1.02;
  shell2.scale.set(1, 0.86, 1.24);
  bubble.add(shell2);
  const equator = new THREE.Mesh(new THREE.TorusGeometry(1.92, 0.045, 8, 52),
    new THREE.MeshBasicMaterial({ color: 0xff7ad9, transparent: true, opacity: 0.65, depthWrite: false, blending: THREE.AdditiveBlending }));
  equator.rotation.x = Math.PI / 2 - 0.35;
  equator.position.y = 1.02;
  equator.scale.set(1, 1.24, 1);
  bubble.add(equator);
  const rimMat = new THREE.MeshBasicMaterial({
    color: 0xbdf3ff, transparent: true, opacity: 0.98, depthWrite: false, blending: THREE.AdditiveBlending });
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.84, 0.08, 10, 52), rimMat);
  rim.position.set(0, 1.02, 0.55);
  rim.scale.y = 0.84;
  bubble.add(rim);
  const rim2 = new THREE.Mesh(new THREE.TorusGeometry(1.8, 0.06, 10, 48),
    new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.75, depthWrite: false }));
  rim2.position.set(0, 1.02, -0.7);
  rim2.scale.y = 0.84;
  bubble.add(rim2);
  // Gloss highlight arc, upper left of the shell
  const gloss = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.06, 8, 24, 1.0),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.65, depthWrite: false }));
  gloss.position.set(0, 1.05, 1.15);
  gloss.rotation.z = 2.15;
  gloss.scale.y = 0.84;
  bubble.add(gloss);
  // Inner bubbles rising through the shell
  const innerBubbles = [];
  const innerMat = new THREE.MeshBasicMaterial({
    color: 0xdff7ff, transparent: true, opacity: 0.55, depthWrite: false });
  let seed = racer.number * 7919 + 13;
  const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 38; i++) {
    const r = 0.08 + rand() * 0.2;
    const b = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), innerMat);
    const base = {
      x: (rand() - 0.5) * 2.9, y: 0.25 + rand() * 1.9, z: (rand() - 0.5) * 3.9,
      phase: rand() * Math.PI * 2, rise: 0.5 + rand() * 0.9,
    };
    b.position.set(base.x, base.y, base.z);
    b.userData.base = base;
    bubble.add(b);
    innerBubbles.push(b);
  }
  // Speed streaks streaming past the shell
  const streaks = [];
  for (let i = 0; i < 26; i++) {
    const ang = (i / 26) * Math.PI * 2;
    const streak = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 5.6),
      new THREE.MeshBasicMaterial({ color: i % 3 === 0 ? 0xffd23f : 0xeafcff, transparent: true, opacity: 0.34, depthWrite: false, blending: THREE.AdditiveBlending }));
    const base = {
      x: Math.cos(ang) * 2.3, y: 1.02 + Math.sin(ang) * 1.85,
      phase: rand() * Math.PI * 2,
    };
    streak.position.set(base.x, base.y, -2.6);
    streak.userData.base = base;
    bubble.add(streak);
    streaks.push(streak);
  }
  bubble.visible = false;
  group.add(bubble);

  group.userData = { wheels, flames, shield, helmet, bubble, bubbleParts: { rim, rim2, gloss, innerBubbles, streaks } };
  return group;
}
return { buildKart };
})();
