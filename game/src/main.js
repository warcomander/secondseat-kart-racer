(() => {
// TOWROPE GP — boot, state machine, input, chase camera and the frame
// loop. First place tows the whole pack: steal the tow, fill the meter,
// spend 4 flawed powers, crack the tidal gate, top the championship.
const { createRace, stepRace, usePower } = SS.sim.race;
const { POWER_IDS } = SS.core.powers;
const { worldPos } = SS.sim.trackMath;
const { runModules, MODULE_COUNT } = SS.modulesIndex;
const { buildKart } = SS.render.kartFactory;
const { buildTrackMesh, atFraction } = SS.render.trackMesh;
const { buildEnvironment } = SS.render.environment;
const { buildEffects } = SS.render.effects;
const { plateTexture } = SS.render.textures;
const { initHud, updateHud, renderBoard, showOverlay, showCountdown, flash, setScreenMode, renderCircuits } = SS.render.hud;
const { champPoints } = SS.modules['championship-points-16'];
const { signTexture, roundelTexture } = SS.render.textures;
const { createAudio } = SS.audio.engineAudio;
const { CUPS } = SS.core.circuits;
const { clamp, damp } = SS.core.rng;

const THREE = window.THREE;
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');

const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(params.get('shot') ? 1 : params.get('speed') ? 0.75 : Math.min(2, window.devicePixelRatio || 1));
renderer.shadowMap.enabled = !params.get('speed');
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.04;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x8a4468, 120, 470); // deep mauve dusk fog, layers the harbour
const camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 1400);

const hemi = new THREE.HemisphereLight(0x9a7bc8, 0x0d2f45, 0.46); // violet sky bounce over dark water
scene.add(hemi);
const sunLight = new THREE.DirectionalLight(0xff8438, 1.5); // low saturated sunset key
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.left = -70; sunLight.shadow.camera.right = 70;
sunLight.shadow.camera.top = 70; sunLight.shadow.camera.bottom = -70;
sunLight.shadow.camera.near = 10; sunLight.shadow.camera.far = 420;
sunLight.shadow.bias = -0.0006;
scene.add(sunLight);
scene.add(sunLight.target);
scene.add(new THREE.AmbientLight(0x604a8a, 0.16));
const rimLight = new THREE.DirectionalLight(0x53d8ff, 0.55); // cool harbour rim from opposite the sun
rimLight.position.set(140, 60, 180);
scene.add(rimLight);

const audio = createAudio();
initHud();

let race = null;
let trackView = null;
let envView = null;
let effects = null;
let kartMeshes = [];
let derived = {};
let appPhase = 'menu'; // menu | circuits | countdown/racing (race.phase) | podium | debrief
let debriefTimer = 0;
let podiumView = null;
let podiumSlots = []; // [{kart, x, y}] top-3 on the steps
let circuitSel = { cup: 0, circuit: 0 };
let carried = { points: 10, refit: { sail: 0, tyre: 0, keel: 0 }, boardResults: [], cupPoints: {}, championship: {} };
let progress = { cup: 0, circuit: 0 };
let lastCountdownLabel = '';
let lastGateLabel = '';
let menuAngle = 0;

// Podium ceremony set, built on the start straight of every circuit:
// three stepped blocks with big 1-2-3 plates, a winners' arch, bunting
// and falling confetti. Hidden until the finish sends us here.
function buildPodium() {
  const group = new THREE.Group();
  const at = worldPos(race.track, 10, 0);
  group.position.set(at.x, 0, at.z);
  group.rotation.y = at.heading;
  const stepDefs = [
    { place: 2, x: -3.9, h: 1.05, color: 0xb8c4ce, plate: '#b8c4ce' },
    { place: 1, x: 0, h: 1.65, color: 0xf2c200, plate: '#ffd23f' },
    { place: 3, x: 3.9, h: 0.68, color: 0xc96a1b, plate: '#e89a4a' },
  ];
  const namePlates = {};
  for (const def of stepDefs) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(3.5, def.h, 3.6),
      new THREE.MeshStandardMaterial({ color: 0x22344a, roughness: 0.55 }));
    step.position.set(def.x, def.h / 2, 0);
    step.castShadow = true; step.receiveShadow = true;
    group.add(step);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.16, 3.8),
      new THREE.MeshStandardMaterial({ color: def.color, roughness: 0.35, metalness: 0.35 }));
    cap.position.set(def.x, def.h + 0.08, 0);
    cap.castShadow = true;
    group.add(cap);
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 1.45),
      new THREE.MeshBasicMaterial({ map: roundelTexture(def.place, def.plate), transparent: true }));
    plate.position.set(def.x, def.h / 2 + 0.05, 1.82);
    group.add(plate);
    const name = new THREE.Sprite(new THREE.SpriteMaterial({
      map: plateTexture('—', 'rgba(10,24,38,0.9)', '#ffffff'), transparent: true, depthWrite: false }));
    name.scale.set(3.4, 0.85, 1);
    name.position.set(def.x, def.h + 3.6, 0);
    group.add(name);
    namePlates[def.place] = name;
  }
  // Winners' arch + bunting behind the steps
  const postMat = new THREE.MeshStandardMaterial({ color: 0x22344a, roughness: 0.6 });
  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.38, 8.6, 10), postMat);
    post.position.set(side * 6.4, 4.3, -2.7);
    post.castShadow = true;
    group.add(post);
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(13.6, 1.6, 0.7),
    new THREE.MeshStandardMaterial({
      map: signTexture(['TOWROPE GP', 'PODIUM · FIRST PLACE TOWED THE PACK'], '#7a1a10', '#ffffff', '#ffd23f'),
      roughness: 0.55 }));
  beam.position.set(0, 8.4, -2.7);
  group.add(beam);
  const flagColors = [0xe63b2e, 0xffd23f, 0x12b5a5, 0x2470e0, 0xe94fa2, 0xf28c13];
  for (let i = 0; i < 17; i++) {
    const t = i / 16;
    const flag = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.85, 3),
      new THREE.MeshBasicMaterial({ color: flagColors[i % flagColors.length], side: THREE.DoubleSide }));
    flag.rotation.x = Math.PI;
    flag.position.set(-6.1 + t * 12.2, 7.35 - Math.sin(t * Math.PI) * 0.85, -2.55);
    group.add(flag);
  }
  // Confetti: instanced paper, positions a pure function of time so the
  // ceremony (and its screenshot) is deterministic.
  const COUNT = 280;
  const confetti = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(0.17, 0.27),
    new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), COUNT);
  const seeds = [];
  let s = 424243;
  const rand = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const color = new THREE.Color();
  for (let i = 0; i < COUNT; i++) {
    seeds.push({
      x: (rand() - 0.5) * 17, y: rand() * 11, z: -3.5 + rand() * 8,
      fall: 1.1 + rand() * 1.3, sway: rand() * Math.PI * 2, spin: 1 + rand() * 3,
    });
    confetti.setColorAt(i, color.setHex(flagColors[i % flagColors.length]));
  }
  confetti.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  group.add(confetti);
  group.visible = false;
  scene.add(group);
  return { group, namePlates, confetti, seeds, at };
}

const confettiDummy = new THREE.Object3D();
function updateConfetti(time) {
  if (!podiumView || !podiumView.group.visible) return;
  podiumView.seeds.forEach((seed, i) => {
    const y = 11 - ((seed.y + time * seed.fall) % 11);
    confettiDummy.position.set(
      seed.x + Math.sin(time * 1.7 + seed.sway) * 0.55, y, seed.z);
    confettiDummy.rotation.set(time * seed.spin + seed.sway, seed.sway, time * seed.spin * 0.7);
    confettiDummy.updateMatrix();
    podiumView.confetti.setMatrixAt(i, confettiDummy.matrix);
  });
  podiumView.confetti.instanceMatrix.needsUpdate = true;
}

function buildRaceViews() {
  if (trackView) scene.remove(trackView.group);
  if (envView) scene.remove(envView.group);
  if (effects) scene.remove(effects.group);
  if (podiumView) scene.remove(podiumView.group);
  podiumSlots = [];
  for (const m of kartMeshes) scene.remove(m);
  trackView = buildTrackMesh(race);
  envView = buildEnvironment(race);
  effects = buildEffects(race);
  scene.add(envView.group);
  scene.add(trackView.group);
  scene.add(effects.group);
  kartMeshes = race.karts.map((kart) => {
    const mesh = buildKart(kart);
    mesh.scale.setScalar(kart.isPlayer ? 1.22 : 1.14);
    scene.add(mesh);
    return mesh;
  });
  podiumView = buildPodium();
  lastGateLabel = '';
}

function newRace(cup, circuit) {
  progress = { cup, circuit };
  race = createRace(cup, circuit, carried);
  buildRaceViews();
  derived = {};
}

function startRace() {
  audio.unlock();
  race.phase = 'countdown';
  race.countdownT = 3.2;
  appPhase = 'race';
  podiumSlots = [];
  if (podiumView) podiumView.group.visible = false;
  if (effects) effects.group.visible = true;
  for (const m of kartMeshes) m.visible = true;
  showOverlay(null);
  setScreenMode('race');
}

// Circuit menu: browse all 6 cups / 24 circuits over the living harbour,
// race any of them. Selection moves with arrows or clicks.
function openCircuits() {
  appPhase = 'circuits';
  circuitSel = { ...progress };
  renderCircuits(circuitSel, carried.boardResults, progress.cup * 4 + progress.circuit, selectCircuit);
  showOverlay('circuits');
  setScreenMode('circuits');
}
function selectCircuit(cup, circuit) {
  circuitSel = { cup, circuit };
  renderCircuits(circuitSel, carried.boardResults, progress.cup * 4 + progress.circuit, selectCircuit);
  audio.event('item-pickup');
}
function closeCircuits() {
  appPhase = 'menu';
  showOverlay('menu');
  setScreenMode('menu');
}

// Podium ceremony: the top 3 karts on the steps under the arch, confetti
// falling, race result + championship readouts beside them.
function showPodium() {
  appPhase = 'podium';
  const order = [...race.karts].sort((a, b) =>
    (a.finishOrder || 99) - (b.finishOrder || 99) || b.prog - a.prog);
  const stepX = { 1: 0, 2: -3.9, 3: 3.9 };
  const stepY = { 1: 1.81, 2: 1.21, 3: 0.84 };
  podiumSlots = order.slice(0, 3).map((kart, i) => ({ kart, x: stepX[i + 1], y: stepY[i + 1] }));
  if (podiumView) {
    podiumView.group.visible = true;
    podiumSlots.forEach((slot, i) => {
      const plate = podiumView.namePlates[i + 1];
      plate.material.map = plateTexture(
        slot.kart.isPlayer ? 'YOU' : slot.kart.name, 'rgba(10,24,38,0.9)', slot.kart.isPlayer ? '#ffd23f' : '#ffffff');
      plate.material.needsUpdate = true;
    });
  }
  race.karts.forEach((kart, i) => {
    kartMeshes[i].visible = podiumSlots.some((slot) => slot.kart === kart);
  });
  if (effects) effects.group.visible = false; // no wake ribbons/name plates on the steps
  const winner = order[0];
  const p = race.player;
  document.getElementById('podium-title').textContent = winner.isPlayer
    ? 'YOU WIN THE RACE!'
    : `${winner.name} WINS · YOU P${p.position}`;
  document.getElementById('podium-sub').textContent =
    `PODIUM · ${race.circuit.name.toUpperCase()} · ${CUPS[race.cupIndex].name} RACE ${race.circuitIndex + 1} OF 4`;
  const css = (hex) => '#' + hex.toString(16).padStart(6, '0');
  document.getElementById('podium-rows').innerHTML = order.slice(0, 8).map((kart, i) => {
    const gap = i === 0 ? 'WINNER'
      : kart.finishTime && winner.finishTime
        ? `+${(kart.finishTime - winner.finishTime).toFixed(1)}s`
        : `+${Math.max(0, (winner.prog - kart.prog) / 30).toFixed(1)}s`;
    return `<div class="row${kart.isPlayer ? ' you' : ''}"><span>${i + 1} ` +
      `<span class="dot" style="background:${css(kart.color)}"></span>${kart.name}</span>` +
      `<span>${gap} · +${champPoints(i + 1)} PTS</span></div>`;
  }).join('');
  const champ = derived.championship || [];
  document.getElementById('podium-champ').innerHTML =
    `CHAMPIONSHIP · 24 CIRCUITS · 6 CUPS<br>` +
    champ.slice(0, 3).map((r) => `${r.place}. ${r.name}${r.isPlayer ? ' (YOU)' : ''} — ${r.points} pts`).join('<br>') +
    `<br>Board reshuffles, next grid reverses.`;
  showOverlay('podium');
  setScreenMode('podium');
  audio.event('go');
}

function finishToDebrief() {
  appPhase = 'debrief';
  podiumSlots = [];
  if (podiumView) podiumView.group.visible = false;
  if (effects) effects.group.visible = true;
  for (const m of kartMeshes) m.visible = true;
  setScreenMode('debrief');
  const p = race.player;
  const grade = derived.grade || 'C';
  carried.points = race.points + (derived.pointsEarned || 0);
  carried.refit = race.refit;
  carried.boardResults = race.boardResults;
  carried.boardResults[race.cupIndex * 4 + race.circuitIndex] = { position: p.position, grade };
  carried.cupPoints = race.cupPoints;
  carried.cupPoints[p.name] = (carried.cupPoints[p.name] || 0) + (derived.cupPointsNow || 0);
  carried.championship = { ...race.championship };
  document.getElementById('debrief-title').textContent =
    `P${p.position} OF 16 · ${race.circuit.name.toUpperCase()} · CHAMP P${derived.champPlace || 16}`;
  document.getElementById('debrief-grade').textContent =
    `GRADE ${grade} · +${derived.pointsEarned || 0} REFIT POINTS · BANK ${carried.points}`;
  const order = derived.order || race.karts;
  const champ = derived.championship || [];
  document.getElementById('debrief-rows').innerHTML =
    `<div style="color:#7fe8ff">CHAMPIONSHIP · 24 CIRCUITS · 6 CUPS — BOARD RESHUFFLED, NEXT GRID REVERSED</div>` +
    champ.slice(0, 6).map((r) =>
      `<div>${r.place}. ${r.name}${r.isPlayer ? ' (YOU)' : ''} — ${r.points} pts${r.gap ? ' · -' + r.gap : ' · LEADER'}</div>`).join('') +
    `<div style="margin-top:6px;color:#ffd23f">Tow lesson: ${derived.towLesson || 'draft, spend, crack the gate.'} ` +
    `(${derived.towStolen || 0} tow stolen, ${p.powersUsed} powers spent, ${race.gateCracks} gate cracks)</div>`;
  renderBoard(document.getElementById('board-debrief'), race, derived,
    race.cupIndex * 4 + race.circuitIndex);
  renderRefitButtons();
  showOverlay('debrief');
}

function renderRefitButtons() {
  const row = document.getElementById('refit-row');
  row.innerHTML = '';
  for (const option of derived.refitOptions || []) {
    const btn = document.createElement('button');
    btn.className = 'refit';
    const owned = carried.refit[option.id];
    btn.innerHTML = `${option.name} · ${option.cost} PTS (LV ${owned})<small>${option.blurb}</small>`;
    btn.disabled = carried.points < option.cost;
    btn.addEventListener('click', () => {
      if (carried.points < option.cost) return;
      carried.points -= option.cost;
      carried.refit[option.id]++;
      race.points = carried.points;
      race.refit = carried.refit;
      derived = runModules({ race, player: race.player, dt: 0, derived: {}, fired: new Set() });
      document.getElementById('debrief-grade').textContent =
        `REFIT FITTED · BANK ${carried.points} POINTS`;
      renderRefitButtons();
      audio.event('item-pickup');
    });
    row.appendChild(btn);
  }
}

function nextRace() {
  let { cup, circuit } = progress;
  circuit++;
  if (circuit > 3) { circuit = 0; cup++; }
  if (cup > 5) {
    cup = 0; circuit = 0;
    carried.boardResults = [];
    carried.championship = {};
    carried.points = 10;
    carried.refit = { sail: 0, tyre: 0, keel: 0 };
  }
  newRace(cup, circuit);
  startRace();
}

// Input
const keys = new Set();
let itemQueued = false;
let powerQueued = null;
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  if (e.repeat) return;
  keys.add(k);
  audio.unlock();
  if (k === 'shift' || k === 'e') itemQueued = true;
  if (['1', '2', '3', '4'].includes(k)) powerQueued = POWER_IDS[Number(k) - 1];
  if (k === 'm' && appPhase === 'race') flash(audio.toggleMute() ? 'MUTED' : 'SOUND ON', 1);
  if (k === 'r' && appPhase === 'race') { newRace(progress.cup, progress.circuit); startRace(); }
  if (k === 'c' && appPhase === 'menu') openCircuits();
  if (appPhase === 'circuits') {
    if (k === 'escape') closeCircuits();
    else if (k === 'arrowleft' || k === 'a') selectCircuit((circuitSel.cup + 5) % 6, circuitSel.circuit);
    else if (k === 'arrowright' || k === 'd') selectCircuit((circuitSel.cup + 1) % 6, circuitSel.circuit);
    else if (k === 'arrowup' || k === 'w') selectCircuit(circuitSel.cup, (circuitSel.circuit + 3) % 4);
    else if (k === 'arrowdown' || k === 's') selectCircuit(circuitSel.cup, (circuitSel.circuit + 1) % 4);
  }
  if (k === 'enter') {
    if (appPhase === 'menu') startRace();
    else if (appPhase === 'circuits') { newRace(circuitSel.cup, circuitSel.circuit); startRace(); }
    else if (appPhase === 'podium') finishToDebrief();
    else if (appPhase === 'debrief') nextRace();
  }
});
window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
document.getElementById('start-button').addEventListener('click', () => { if (appPhase === 'menu') startRace(); });
document.getElementById('circuits-button').addEventListener('click', () => { if (appPhase === 'menu') openCircuits(); });
document.getElementById('circuits-back').addEventListener('click', () => { if (appPhase === 'circuits') closeCircuits(); });
document.getElementById('circuits-race').addEventListener('click', () => {
  if (appPhase === 'circuits') { newRace(circuitSel.cup, circuitSel.circuit); startRace(); }
});
document.getElementById('podium-button').addEventListener('click', () => { if (appPhase === 'podium') finishToDebrief(); });
document.getElementById('next-button').addEventListener('click', () => { if (appPhase === 'debrief') nextRace(); });
canvas.addEventListener('pointerdown', () => audio.unlock());

function playerInput() {
  const left = keys.has('a') || keys.has('arrowleft');
  const right = keys.has('d') || keys.has('arrowright');
  const up = keys.has('w') || keys.has('arrowup');
  const down = keys.has('s') || keys.has('arrowdown');
  let steer = (right ? 1 : 0) - (left ? 1 : 0);
  // Gentle causeway assist: no steer input eases back toward the racing line.
  if (steer === 0 && up) steer = clamp(-race.player.lat * 0.55, -0.5, 0.5);
  const input = {
    throttle: up ? 1 : 0,
    brake: down ? 1 : 0,
    steer,
    drift: keys.has(' '),
    useItem: itemQueued,
    usePower: powerQueued,
  };
  itemQueued = false;
  powerQueued = null;
  return input;
}

function drainEvents() {
  for (const ev of race.events) {
    if (ev.kart && ev.kart.isPlayer) {
      audio.event(ev.type);
      if (ev.type === 'sling') flash(`SLING RELEASED +${Math.round(ev.charge * 0.38)} KM/H`, 1.5);
      else if (ev.type === 'power') flash(`POWER SPENT: ${ev.power.toUpperCase()}`, 1.3);
      else if (ev.type === 'gate-crack') flash('POWER CRACKED THE TIDAL GATE OPEN', 1.8);
      else if (ev.type === 'sail-torn') flash('BARNACLE TORE THE SAIL SHIELD OFF', 1.5);
      else if (ev.type === 'item-pickup') flash('ITEM READY — SHIFT / E', 1.3);
      else if (ev.type === 'lap') flash(ev.lap >= 3 ? 'FINAL LAP' : `LAP ${ev.lap} OF 3`, 1.5);
      else if (ev.type === 'spin') flash('SPUN EXACTLY ONCE', 1.4);
      else if (ev.type === 'drift-boost') flash(`DRIFT TIER ${ev.tier} BOOST`, 1.1);
    } else if (ev.type === 'go') {
      audio.event('go');
      flash('GO — FIND A WAKE', 1.4);
    } else if (ev.victim && ev.victim.isPlayer) {
      audio.event(ev.type);
      if (ev.type === 'horn-warn') flash('FOG HORN — SPIN INCOMING', 0.9);
      if (ev.type === 'gulls') flash('GULL FLOCK — BLINDED 2s', 1.4);
    }
  }
  race.events.length = 0;
}

function syncKartMeshes(dt, time) {
  race.karts.forEach((kart, i) => {
    const mesh = kartMeshes[i];
    const slot = podiumSlots.find((s) => s.kart === kart);
    if (slot && podiumView) {
      // On the steps: park the kart facing the crowd, gentle idle bounce.
      const at = podiumView.at;
      const bounce = Math.abs(Math.sin(time * 2.6 + slot.x)) * 0.07;
      // Podium group local +X maps to -normal in world space.
      mesh.position.set(
        at.x - at.nx * slot.x + at.tx * 0.1, slot.y + bounce,
        at.z - at.nz * slot.x + at.tz * 0.1);
      mesh.rotation.set(0, at.heading, 0);
      mesh.userData.bubble.visible = false;
      for (const flame of mesh.userData.flames) flame.visible = false;
      mesh.userData.shield.visible = false;
      return;
    }
    const wp = worldPos(race.track, kart.prog, kart.lat);
    const bob = Math.sin(time * 17 + i * 2.1) * 0.02 * Math.min(1, kart.speed / 20);
    mesh.position.set(wp.x, bob, wp.z);
    let heading = wp.heading + kart.headingOffset;
    if (kart.spinT > 0) {
      const k = 1 - kart.spinT / 1.15;
      heading += k * Math.PI * 2;
    }
    mesh.rotation.set(0, heading, clamp(-kart.steer * 0.06 - (kart.drifting ? kart.driftDir * 0.09 : 0), -0.16, 0.16));
    for (const wheel of mesh.userData.wheels) wheel.rotation.x += (kart.speed * dt) / 0.4;
    const boosting = kart.boostT > 0;
    for (const flame of mesh.userData.flames) {
      flame.visible = boosting;
      if (boosting) flame.scale.set(1, 1, 0.85 + Math.sin(time * 42 + i) * 0.3);
    }
    mesh.userData.shield.visible = kart.shield;
    // Turbo bubble wraps any boosting kart; rings spin, inner bubbles
    // rise, streaks stream backwards past the shell.
    const bubble = mesh.userData.bubble;
    bubble.visible = boosting;
    if (boosting) {
      const parts = mesh.userData.bubbleParts;
      const pulse = 1 + Math.sin(time * 9 + i * 1.7) * 0.035;
      bubble.scale.set(pulse, pulse, 1 + Math.sin(time * 7 + i) * 0.05);
      parts.rim.rotation.y = Math.sin(time * 2.4 + i) * 0.16;
      parts.rim2.rotation.y = Math.cos(time * 2.0 + i) * 0.16;
      for (const b of parts.innerBubbles) {
        const base = b.userData.base;
        b.position.y = 0.2 + ((base.y + time * base.rise) % 2.0);
        b.position.x = base.x + Math.sin(time * 2.2 + base.phase) * 0.14;
      }
      for (const streak of parts.streaks) {
        const base = streak.userData.base;
        streak.position.z = -1.2 - ((time * 16 + base.phase * 3) % 4.6);
        streak.position.x = base.x;
        streak.position.y = base.y;
      }
    }
  });
}

function syncWorld(dt, time) {
  // Item boxes spin, bob, hide while respawning
  trackView.itemBoxMeshes.forEach((mesh, i) => {
    const box = race.itemBoxes[i];
    mesh.visible = race.time >= box.respawnAt;
    mesh.rotation.y = time * 2.4 + i;
    mesh.position.y = 1.05 + Math.sin(time * 3 + i * 1.3) * 0.16;
  });
  // Start lights
  const lights = derived.lights || { reds: 0, green: false };
  trackView.lightMeshes.forEach((bulb, i) => {
    const on = race.phase === 'countdown' ? i < lights.reds : false;
    bulb.material.emissive.setHex(on ? 0xff2a1a : (race.phase === 'racing' && race.raceTime < 1.2 ? 0x22dd55 : 0x000000));
    bulb.material.color.setHex(on ? 0xff6a55 : 0x331111);
  });
  // Gate plate + fork scroll
  if (derived.gateLabel && derived.gateLabel !== lastGateLabel) {
    lastGateLabel = derived.gateLabel;
    const urgent = derived.gateUrgent;
    trackView.gatePlate.material.map = plateTexture(
      derived.gateLabel, urgent ? '#7a1a10' : '#083b4c', urgent ? '#ffd23f' : '#7fe8ff');
    trackView.gatePlate.material.needsUpdate = true;
  }
  trackView.forkTex.offset.y = -time * 0.7;
  for (const bulb of trackView.lampBulbs) bulb.material.emissiveIntensity = 0.35 + (derived.lampGlow || 0.4) * 1.5;
  trackView.buoys.forEach((buoy, i) => {
    buoy.position.y = -0.55 + Math.sin(time * 1.7 + i * 1.31) * 0.3;
    buoy.rotation.z = Math.sin(time * 1.3 + i) * 0.14;
  });
  envView.waterTex.offset.set(time * 0.008, time * 0.005);
  envView.beamPivot.rotation.y = derived.beamAngle || 0;
  const ferryP = derived.ferryProgress || 0;
  envView.ferry.position.set(-300 + ferryP * 600, -0.4, -265);
  envView.ferry.rotation.y = Math.PI / 2;
  for (const gull of envView.gulls) {
    const u = gull.userData;
    const ang = time * u.speed + u.phase;
    gull.position.set(Math.cos(ang) * u.radius, u.height + Math.sin(time * 0.9 + u.phase) * 3, Math.sin(ang) * u.radius);
    gull.rotation.y = -ang;
    gull.children.forEach((wing, wi) => { wing.rotation.z = (wi ? 1 : -1) * (0.5 + Math.sin(time * 9 + u.phase) * 0.45); });
  }
  for (const cloud of envView.clouds) cloud.position.x += dt * 1.1;
  // Sun shadow follows the player
  const pw = worldPos(race.track, race.player.prog, race.player.lat);
  sunLight.position.set(pw.x + envView.sunDir.x * 190, 120, pw.z + envView.sunDir.z * 190);
  sunLight.target.position.set(pw.x, 0, pw.z);
}

const camPos = new THREE.Vector3(0, 30, 60);
const camLook = new THREE.Vector3();
function updateCamera(dt, time) {
  const p = race.player;
  const wp = worldPos(race.track, p.prog, p.lat);
  if (appPhase === 'menu' || appPhase === 'circuits') {
    menuAngle += dt * 0.07;
    const start = atFraction(race.track, 0.995, 0, 0);
    camera.position.set(
      start.pos.x + Math.cos(menuAngle) * 34,
      13 + Math.sin(time * 0.22) * 2.5,
      start.pos.z + Math.sin(menuAngle) * 34);
    camera.lookAt(start.pos.x, 2.2, start.pos.z);
    return;
  }
  if (appPhase === 'podium' && podiumView) {
    const at = podiumView.at;
    const sway = Math.sin(time * 0.35) * 1.6;
    camera.position.set(
      at.x + at.tx * 19 - at.nx * (3.1 + sway), 6.1,
      at.z + at.tz * 19 - at.nz * (3.1 + sway));
    camera.lookAt(at.x - at.nx * 0.7, 2.5, at.z - at.nz * 0.7);
    return;
  }
  if (appPhase === 'debrief') {
    const ang = time * 0.16;
    camera.position.set(wp.x + Math.cos(ang) * 17, 7.5, wp.z + Math.sin(ang) * 17);
    camera.lookAt(wp.x, 1.6, wp.z);
    return;
  }
  if (race.phase === 'countdown') {
    const back = 9.5;
    const target = new THREE.Vector3(
      wp.x - wp.tx * back + wp.nx * 5.2, 4.2, wp.z - wp.tz * back + wp.nz * 5.2);
    camPos.lerp(target, 1 - Math.exp(-3.2 * dt));
    camera.position.copy(camPos);
    camLook.set(wp.x + wp.tx * 16, 1.7, wp.z + wp.tz * 16);
    camera.lookAt(camLook);
    return;
  }
  const dist = derived.chaseDistance ? Math.min(8.2, derived.chaseDistance - 3.0) : 6.1;
  const height = 2.7 + Math.max(0, p.speed - 34) * 0.03;
  const target = new THREE.Vector3(
    wp.x - wp.tx * dist + wp.nx * (p.lat * 1.1 - p.steer * 0.7),
    height,
    wp.z - wp.tz * dist + wp.nz * (p.lat * 1.1 - p.steer * 0.7));
  camPos.lerp(target, 1 - Math.exp(-7.5 * dt));
  camera.position.copy(camPos);
  camLook.set(wp.x + wp.tx * 13, 1.55, wp.z + wp.tz * 13);
  camera.lookAt(camLook);
  camera.rotation.z += derived.chaseRoll || 0;
}

function resize() {
  const w = window.innerWidth; const h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

// ---- Screenshot staging: real game states, posed through the simulator ----
// The four entry shots bos ordered: start line hero, turbo bubble boost,
// circuit menu, podium 1-2-3. Each is a state a player can actually reach.
function stageShot(shot) {
  const L = race.trackLength;
  const p = race.player;
  const setKart = (kart, prog, lat, speed) => {
    kart.prog = prog; kart.lat = lat; kart.speed = speed;
  };
  if (shot === 'start') {
    // GO launch, 3.2s in: hero P9 huge in the foreground crossing under
    // the gantry, the whole pack bunched tight ahead on tow ropes.
    appPhase = 'race';
    race.phase = 'racing';
    race.time = 3.2; race.raceTime = 3.2;
    // Grid order by slot: player P9, rivals fill P1-P8 and P10-P16.
    const orderIdx = [1, 2, 3, 4, 5, 6, 7, 8, 0, 9, 10, 11, 12, 13, 14, 15];
    orderIdx.forEach((kartIdx, slot) => {
      const place = slot + 1;
      const prog = -6 + (9 - place) * 4.6;
      const lat = (place % 2 === 1 ? -0.36 : 0.36) + (place === 9 ? 0.1 : 0);
      setKart(race.karts[kartIdx], prog, lat, place === 9 ? 18.5 : 19.5 - Math.abs(9 - place) * 0.22);
      race.karts[kartIdx].towMeter = 0;
    });
    race.championship = { MARLOWE: 86, YOU: 79, VESS: 74, ORIN: 68, TILDA: 61, BRAM: 55 };
    p.towMeter = 0; p.item = null;
    setScreenMode('race');
  } else if (shot === 'boost') {
    // Lap 2, tide-surge turbo bubble lit at 162 km/h, rope taut to P2,
    // capped leader big ahead with the pack tight behind.
    appPhase = 'race';
    race.phase = 'racing';
    race.time = 64; race.raceTime = 64;
    const base = L + L * 0.07;
    setKart(race.karts[1], base + 9.8, 0.3, 32.5); // leader, capped 117, towing
    setKart(race.karts[2], base + 5.2, 0.02, 33.5); // P2 being closed down
    setKart(p, base, -0.3, 45); // 162 km/h in the bubble
    p.boostT = 1.9; p.boostKind = 'tide';
    p.sling = 58; p.item = 'magnet'; p.wasRiding = true;
    p.towMeter = 64; p.draftChain = 3; p.rideSeconds = 4.1; p.towStolen = 141;
    p.bestLap = 41.2;
    const behind = [[3, -3.9, -0.82], [4, -7.6, 0.62], [5, -13.5, -0.35], [6, -19, 0.42],
      [7, -26, -0.55], [8, -34, 0.2], [9, -44, -0.4], [10, -55, 0.36], [11, -67, -0.15],
      [12, -80, 0.45], [13, -94, -0.38], [14, -109, 0.1], [15, -125, -0.3]];
    for (const [i, d, lat] of behind) { setKart(race.karts[i], base + d, lat, 33); race.karts[i].towMeter = 18 + i * 3; }
    race.karts[1].towMeter = 12;
    race.championship = { MARLOWE: 86, YOU: 79, VESS: 74, ORIN: 68, TILDA: 61, BRAM: 55 };
    setScreenMode('race');
  } else if (shot === 'circuits') {
    // The real circuit menu over the living harbour, mid-championship:
    // Lantern Cup done, selection lit on the Towrope Cup opener.
    race.phase = 'menu';
    race.time = 26;
    menuAngle = 2.35;
    carried.boardResults = [
      { position: 2, grade: 'A' }, { position: 4, grade: 'B' }, { position: 1, grade: 'S' }, { position: 3, grade: 'A' },
      { position: 5, grade: 'B' }, null, null, null,
      null, null, null, null, null, null, null, null,
      null, null, null, null, null, null, null, null];
    progress = { cup: 1, circuit: 1 };
    openCircuits();
    selectCircuit(3, 0);
  } else if (shot === 'podium') {
    // Player wins the opener; Marlowe P2, Vess P3, ceremony on the steps.
    race.phase = 'finished';
    race.time = 150; race.raceTime = 148;
    const base = L * 3 + 30;
    setKart(p, base, 0, 0);
    setKart(race.karts[1], base - 14, 0.2, 0);
    setKart(race.karts[2], base - 27, -0.2, 0);
    p.finished = true; p.finishOrder = 1; p.finishTime = 148.2;
    p.slingReleases = 5; p.itemsUsed = 3; p.powersUsed = 4;
    p.towStolen = 213; p.towMeter = 41; p.champBanked = true;
    race.karts[1].finished = true; race.karts[1].finishOrder = 2; race.karts[1].finishTime = 149.6;
    race.karts[2].finished = true; race.karts[2].finishOrder = 3; race.karts[2].finishTime = 151.1;
    race.finishCount = 3; race.gateCracks = 2;
    const behind = [[3, -108, 0.4], [4, -128, -0.35], [5, -149, 0.15], [6, -171, -0.5],
      [7, -194, 0.45], [8, -218, -0.1], [9, -243, 0.3], [10, -269, -0.42], [11, -296, 0.05],
      [12, -324, -0.3], [13, -353, 0.38], [14, -383, -0.16], [15, -414, 0.28]];
    for (const [i, d, lat] of behind) setKart(race.karts[i], base + d, lat, 27);
    race.championship = { YOU: 104, MARLOWE: 99, VESS: 90, ORIN: 81, TILDA: 72, BRAM: 64,
      SORREL: 57, KESTREL: 49, MIRA: 42, DOCK: 36, LUMEN: 30, PIKE: 25, HARROW: 19,
      JUNIPER: 14, COBALT: 9, WREN: 5 };
  }
  stepRace(race, { throttle: 1, brake: 0, steer: 0, drift: false, useItem: false }, 1 / 600);
  if (shot === 'boost') {
    p.boostT = 1.9; p.boostKind = 'tide'; p.speed = 45;
    p.sling = 58; p.item = 'magnet'; p.towMeter = 64; p.draftChain = 3;
  }
  if (shot === 'podium') {
    p.speed = 0; race.karts[1].speed = 0; race.karts[2].speed = 0;
  }
  // Prefill wake-ribbon history so trails read at full length in the still.
  derived = runModules({ race, player: p, dt: 0, derived: {}, fired: new Set() });
  const saved = race.karts.map((k) => k.prog);
  for (let step = 24; step >= 1; step--) {
    race.karts.forEach((k, i) => { k.prog = saved[i] - step * 1.35; });
    effects.update(race, derived, race.time, 1 / 30);
  }
  race.karts.forEach((k, i) => { k.prog = saved[i]; });
  effects.update(race, derived, race.time, 1 / 30);
  if (shot === 'boost') {
    for (let i = 0; i < 10; i++) effects.update(race, derived, race.time + i * 0.03, 1 / 30);
  }
  if (shot === 'podium') showPodium();
  else if (shot !== 'circuits') showOverlay(null);
}

// Boot
newRace(0, 0);
if (SHOT) {
  stageShot(SHOT);
} else {
  appPhase = 'menu';
  race.phase = 'menu';
  derived = runModules({ race, player: race.player, dt: 0, derived: {}, fired: new Set() });
  renderBoard(document.getElementById('board'), race, derived, 0);
  showOverlay('menu');
  setScreenMode('menu');
  document.getElementById('start-button').textContent =
    `ENTER · RACE THE ${CUPS[0].name}`;
}

window.__gameState = () => ({
  phase: appPhase === 'race' ? race.phase : appPhase,
  position: race.player.position,
  lap: derived.lap || 1,
  speedKmh: derived.speedKmh || 0,
  sling: Math.round(race.player.sling),
  item: race.player.item,
  finished: race.player.finished,
  circuit: race.circuit.name,
  cup: CUPS[race.cupIndex].name,
  modules: MODULE_COUNT,
  karts: race.karts.length,
  towMeter: Math.round(race.player.towMeter || 0),
  powersUsed: race.player.powersUsed || 0,
  gateCracks: race.gateCracks || 0,
  boosting: race.player.boostT > 0,
  selectedCircuit: CUPS[circuitSel.cup].circuits[circuitSel.circuit].name,
  podium: podiumSlots.map((s) => s.kart.name),
});
window.__gameDebug = { start: startRace, next: nextRace };

let lastNow = performance.now();
let shotFrames = 0;
function frame(now) {
  if (!(SHOT && shotFrames >= 2)) requestAnimationFrame(frame);
  const dtCap = params.get('speed') ? 0.25 : 0.05;
  const dt = Math.min(dtCap, Math.max(0.0001, (now - lastNow) / 1000));
  lastNow = now;
  const time = race.time;

  if (!SHOT) {
    if (appPhase === 'race') {
      const input = playerInput();
      const speedFactor = Math.max(1, Math.min(14, Number(params.get('speed')) || 1));
      let remaining = dt * speedFactor;
      let first = true;
      while (remaining > 0) {
        const step = Math.min(1 / 30, remaining);
        stepRace(race, first ? input : { ...input, useItem: false }, step);
        first = false;
        remaining -= step;
      }
      drainEvents();
      if (race.phase === 'finished') {
        debriefTimer += dt;
        if (debriefTimer > 1.25) { debriefTimer = 0; showPodium(); }
      }
    } else if (appPhase === 'menu' || appPhase === 'circuits' || appPhase === 'podium' || appPhase === 'debrief') {
      race.time += dt;
      for (const kart of race.karts) kart.wheelSpin += dt;
    }
  }

  const ctx = { race, player: race.player, dt, derived: {}, fired: new Set() };
  derived = runModules(ctx);
  updateHud(race, derived);
  updateConfetti(time);

  if (race.phase === 'countdown' && appPhase === 'race') {
    const label = derived.lights ? derived.lights.label : '';
    showCountdown(label);
    if (label !== lastCountdownLabel) {
      lastCountdownLabel = label;
      if (!SHOT) audio.event('lap');
    }
  } else {
    showCountdown(null);
    lastCountdownLabel = '';
  }

  syncKartMeshes(SHOT ? 0 : dt, time);
  syncWorld(dt, time);
  if (!SHOT) effects.update(race, derived, time, dt);
  updateCamera(SHOT ? 1 : dt, time);
  if (SHOT === 'start' || SHOT === 'boost') {
    // Hero action camera: low rear three-quarter, hero dominant in the
    // foreground, tow rope + wake lane + pack/leader filling the frame
    // ahead. Tighter FOV compresses the leader big behind the hero.
    const wp = worldPos(race.track, race.player.prog, race.player.lat);
    camera.fov = 52;
    camera.updateProjectionMatrix();
    const back = SHOT === 'boost' ? 6.5 : 6.1;
    const side = SHOT === 'boost' ? 3.6 : -3.1;
    camera.position.set(
      wp.x - wp.tx * back + wp.nx * side, SHOT === 'boost' ? 3.05 : 2.85,
      wp.z - wp.tz * back + wp.nz * side);
    camera.lookAt(
      wp.x + wp.tx * (SHOT === 'boost' ? 6.8 : 5.2) + wp.nx * (SHOT === 'boost' ? 2.3 : 2.0), 1.3,
      wp.z + wp.tz * (SHOT === 'boost' ? 6.8 : 5.2) + wp.nz * (SHOT === 'boost' ? 2.3 : 2.0));
  }
  audio.engine(derived.engineHz || 60, race.player.throttle || 0,
    appPhase === 'race' && race.phase === 'racing' && !SHOT);
  renderer.render(scene, camera);
  if (SHOT) {
    shotFrames++;
    if (shotFrames === 3) window.__shotReady = true;
  }
}
requestAnimationFrame(frame);
})();
