(() => {
// WAKESTEAL GP — boot, state machine, input, chase camera and the frame
// loop. The leader has no wake to ride, so second place is the fastest seat.
const { createRace, stepRace } = SS.sim.race;
const { worldPos } = SS.sim.trackMath;
const { runModules, MODULE_COUNT } = SS.modulesIndex;
const { buildKart } = SS.render.kartFactory;
const { buildTrackMesh, atFraction } = SS.render.trackMesh;
const { buildEnvironment } = SS.render.environment;
const { buildEffects } = SS.render.effects;
const { plateTexture } = SS.render.textures;
const { initHud, updateHud, renderBoard, showOverlay, showCountdown, flash } = SS.render.hud;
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
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xf09a6a, 240, 680);
const camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 1400);

const hemi = new THREE.HemisphereLight(0xffd9b0, 0x1d4a5e, 0.52);
scene.add(hemi);
const sunLight = new THREE.DirectionalLight(0xffa95e, 1.3);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.left = -70; sunLight.shadow.camera.right = 70;
sunLight.shadow.camera.top = 70; sunLight.shadow.camera.bottom = -70;
sunLight.shadow.camera.near = 10; sunLight.shadow.camera.far = 420;
sunLight.shadow.bias = -0.0006;
scene.add(sunLight);
scene.add(sunLight.target);
scene.add(new THREE.AmbientLight(0xffe0c0, 0.07));

const audio = createAudio();
initHud();

let race = null;
let trackView = null;
let envView = null;
let effects = null;
let kartMeshes = [];
let derived = {};
let appPhase = 'menu'; // menu | countdown/racing (race.phase) | debrief
let debriefTimer = 0;
let carried = { points: 10, refit: { sail: 0, tyre: 0, keel: 0 }, boardResults: [], cupPoints: {} };
let progress = { cup: 0, circuit: 0 };
let lastCountdownLabel = '';
let lastGateLabel = '';
let menuAngle = 0;

function buildRaceViews() {
  if (trackView) scene.remove(trackView.group);
  if (envView) scene.remove(envView.group);
  if (effects) scene.remove(effects.group);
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
  showOverlay(null);
}

function finishToDebrief() {
  appPhase = 'debrief';
  const p = race.player;
  const grade = derived.grade || 'C';
  carried.points = race.points + (derived.pointsEarned || 0);
  carried.refit = race.refit;
  carried.boardResults = race.boardResults;
  carried.boardResults[race.cupIndex * 4 + race.circuitIndex] = { position: p.position, grade };
  carried.cupPoints = race.cupPoints;
  carried.cupPoints[p.name] = (carried.cupPoints[p.name] || 0) + (derived.cupPointsNow || 0);
  document.getElementById('debrief-title').textContent =
    `P${p.position} OF 16 · ${race.circuit.name.toUpperCase()}`;
  document.getElementById('debrief-grade').textContent =
    `GRADE ${grade} · +${derived.pointsEarned || 0} REFIT POINTS · BANK ${carried.points}`;
  const order = derived.order || race.karts;
  document.getElementById('debrief-rows').innerHTML =
    order.slice(0, 6).map((k, i) =>
      `<div>${i + 1}. ${k.name}${k.isPlayer ? ' (YOU)' : ''} — sling releases ${k.slingReleases}, items ${k.itemsUsed}</div>`).join('') +
    `<div style="margin-top:6px;color:#ffd23f">Wake lesson: ${p.slingReleases >= 3
      ? 'you spent the tow, not your patience.'
      : 'hold the wake two seconds longer before passing.'}</div>`;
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
    carried.points = 10;
    carried.refit = { sail: 0, tyre: 0, keel: 0 };
  }
  newRace(cup, circuit);
  startRace();
}

// Input
const keys = new Set();
let itemQueued = false;
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  if (e.repeat) return;
  keys.add(k);
  audio.unlock();
  if (k === 'shift' || k === 'e') itemQueued = true;
  if (k === 'm') flash(audio.toggleMute() ? 'MUTED' : 'SOUND ON', 1);
  if (k === 'r' && appPhase === 'race') { newRace(progress.cup, progress.circuit); startRace(); }
  if (k === 'enter') {
    if (appPhase === 'menu') startRace();
    else if (appPhase === 'debrief') nextRace();
  }
});
window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
document.getElementById('start-button').addEventListener('click', () => { if (appPhase === 'menu') startRace(); });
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
  };
  itemQueued = false;
  return input;
}

function drainEvents() {
  for (const ev of race.events) {
    if (ev.kart && ev.kart.isPlayer) {
      audio.event(ev.type);
      if (ev.type === 'sling') flash(`SLING RELEASED +${Math.round(ev.charge * 0.38)} KM/H`, 1.5);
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
  envView.ferry.position.set(-260 + ferryP * 520, -0.4, -185); envView.ferry.scale.setScalar(1.45);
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
  if (appPhase === 'menu') {
    menuAngle += dt * 0.07;
    const start = atFraction(race.track, 0.995, 0, 0);
    camera.position.set(
      start.pos.x + Math.cos(menuAngle) * 34,
      13 + Math.sin(time * 0.22) * 2.5,
      start.pos.z + Math.sin(menuAngle) * 34);
    camera.lookAt(start.pos.x, 2.2, start.pos.z);
    return;
  }
  if (appPhase === 'debrief') {
    const ang = time * 0.16;
    camera.position.set(wp.x + Math.cos(ang) * 17, 7.5, wp.z + Math.sin(ang) * 17);
    camera.lookAt(wp.x, 1.6, wp.z);
    return;
  }
  if (race.phase === 'countdown') {
    const back = 15.5;
    const target = new THREE.Vector3(
      wp.x - wp.tx * back + wp.nx * 6.5, 6.4, wp.z - wp.tz * back + wp.nz * 6.5);
    camPos.lerp(target, 1 - Math.exp(-3.2 * dt));
    camera.position.copy(camPos);
    camLook.set(wp.x + wp.tx * 16, 1.7, wp.z + wp.tz * 16);
    camera.lookAt(camLook);
    return;
  }
  const dist = derived.chaseDistance ? Math.min(9.4, derived.chaseDistance - 2.1) : 7.1;
  const height = 3.05 + Math.max(0, p.speed - 34) * 0.03;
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
function stageShot(shot) {
  const L = race.trackLength;
  const p = race.player;
  const setKart = (kart, prog, lat, speed) => {
    kart.prog = prog; kart.lat = lat; kart.speed = speed;
  };
  if (shot === 'cover') {
    appPhase = 'race';
    race.phase = 'racing';
    race.time = 64; race.raceTime = 64;
    const base = L + L * 0.262; // lap 2, item row just ahead
    setKart(race.karts[1], base + 6.2, -0.02, 32.5); // leader, capped, big in frame
    setKart(p, base, -0.55, 47.0); // sling released, passing the leader
    p.sling = 82; p.item = 'tide'; p.wasRiding = true; p.slingReleases = 5;
    p.boostT = 1.6; p.boostKind = 'sling';
    p.bestLap = 41.2;
    const behind = [[2, -3.4, 0.72], [3, -4.8, -0.95], [4, -6.4, 0.5], [5, -8.2, -0.7],
      [6, -10.5, 0.9], [7, -13, -0.4], [8, -16, 0.35], [9, -20, -0.8], [10, -25, 0.6],
      [11, -31, -0.3], [12, -38, 0.45], [13, -46, -0.6], [14, -55, 0.2], [15, -65, -0.45]];
    for (const [i, d, lat] of behind) setKart(race.karts[i], base + d, lat, 33);
    race.karts[1].sling = 0;
  } else if (shot === 'grid') {
    appPhase = 'race';
    race.phase = 'racing';
    race.time = 4.6; race.raceTime = 1.4;
    for (const k of race.karts) { k.prog += 30; k.speed = 26 + (16 - k.position) * 0.55; }
    p.speed = 30; p.sling = 18; p.item = 'rocket';
  } else if (shot === 'shortcut') {
    appPhase = 'race';
    race.phase = 'racing';
    race.time = 12.4; // gate closes in ~2.6s
    race.raceTime = 96;
    const base = L * 2 + L * 0.582; // lap 3, drifting into the gate fork
    setKart(race.karts[1], base + 34, -0.2, 32.5);
    setKart(race.karts[2], base + 19, 0.05, 30);
    setKart(race.karts[3], base + 8.5, -0.34, 24);
    race.karts[3].blindT = 1.6; // gull flock on the kart ahead
    setKart(p, base, 0.74, 38.5);
    p.drifting = true; p.driftT = 1.75; p.driftDir = -1; p.steer = -0.85;
    p.headingOffset = -0.52; p.sling = 34; p.item = 'horn';
    const behind = [[4, -6.5, -0.85], [5, -11, 0.75], [6, -17, -0.35], [7, -25, 0.55],
      [8, -35, -0.6], [9, -47, 0.3], [10, -61, -0.45], [11, -77, 0.15], [12, -94, -0.5],
      [13, -112, 0.4], [14, -131, -0.25], [15, -151, 0.55]];
    for (const [i, d, lat] of behind) setKart(race.karts[i], base + d, lat, 32);
  } else if (shot === 'debrief') {
    appPhase = 'race';
    race.phase = 'finished';
    race.time = 150; race.raceTime = 148;
    const base = L * 3 + 26;
    setKart(race.karts[1], base + 9, 0.1, 18);
    setKart(p, base, -0.15, 16);
    p.finished = true; p.finishOrder = 2; p.slingReleases = 5; p.itemsUsed = 3;
    race.karts[1].finished = true; race.karts[1].finishOrder = 1;
    race.finishCount = 2;
    const behind = [[2, -42, 0.4], [3, -58, -0.35], [4, -75, 0.15], [5, -93, -0.5],
      [6, -112, 0.45], [7, -132, -0.1], [8, -153, 0.3], [9, -175, -0.42], [10, -198, 0.05],
      [11, -222, -0.3], [12, -248, 0.35], [13, -275, -0.2], [14, -303, 0.5], [15, -332, -0.4]];
    for (const [i, d, lat] of behind) setKart(race.karts[i], base + d, lat, 27);
    carried.boardResults = [
      { position: 2, grade: 'A' }, { position: 1, grade: 'S' }, { position: 3, grade: 'A' }, { position: 2, grade: 'A' },
      { position: 4, grade: 'B' }, { position: 2, grade: 'A' }, { position: 1, grade: 'S' }, { position: 3, grade: 'A' },
      { position: 2, grade: 'A' }, null, null, null,
      null, null, null, null, null, null, null, null, null, null, null, null];
    race.boardResults = carried.boardResults;
    carried.points = 26;
    race.points = 26;
  }
  stepRace(race, { throttle: 1, brake: 0, steer: 0, drift: false, useItem: false }, 1 / 600);
  if (shot === 'cover') { p.sling = 82; p.item = 'tide'; p.speed = 47.0; p.boostT = 1.6; p.boostKind = 'sling'; p.lat = -0.55; }
  if (shot === 'shortcut') {
    p.drifting = true; p.driftT = 1.75; p.driftDir = -1; p.steer = -0.85;
    p.headingOffset = -0.52; p.sling = 34; p.item = 'horn'; p.boostT = 1.4; p.boostKind = 'drift'; p.speed = 38.5;
    race.karts[3].blindT = 1.6;
  }
  // Prefill wake-ribbon history so trails read at full length in the still.
  derived = runModules({ race, player: p, dt: 0, derived: {}, fired: new Set() });
  const saved = race.karts.map((k) => k.prog);
  for (let step = 24; step >= 1; step--) {
    race.karts.forEach((k, i) => { k.prog = saved[i] - step * 1.35; });
    effects.update(race, derived, race.time, 1 / 30);
  }
  race.karts.forEach((k, i) => { k.prog = saved[i]; });
  derived = runModules({ race, player: p, dt: 0, derived: {}, fired: new Set() });
  if (shot === 'cover') { p.sling = 82; derived = runModules({ race, player: p, dt: 0, derived: {}, fired: new Set() }); }
  for (let i = 0; i < 8; i++) effects.update(race, derived, race.time + i * 0.04, 1 / 30);
  if (shot === 'shortcut') {
    for (let i = 0; i < 26; i++) effects.update(race, derived, race.time + i * 0.03, 1 / 30);
  }
  if (shot === 'debrief') finishToDebrief();
  showOverlay(shot === 'debrief' ? 'debrief' : null);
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
        if (debriefTimer > 1.25) { debriefTimer = 0; finishToDebrief(); }
      }
    } else if (appPhase === 'menu' || appPhase === 'debrief') {
      race.time += dt;
      for (const kart of race.karts) kart.wheelSpin += dt;
    }
  }

  const ctx = { race, player: race.player, dt, derived: {}, fired: new Set() };
  derived = runModules(ctx);
  if (SHOT === 'cover') { derived.lap = 2; }
  updateHud(race, derived);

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
  if (SHOT === 'grid') {
    const wp = worldPos(race.track, race.player.prog, race.player.lat);
    camera.position.set(wp.x - wp.tx * 13.5 + wp.nx * 4.6, 5.6, wp.z - wp.tz * 13.5 + wp.nz * 4.6);
    camera.lookAt(wp.x + wp.tx * 17, 1.1, wp.z + wp.tz * 17);
  }
  if (SHOT === 'cover') {
    const wp = worldPos(race.track, race.player.prog, race.player.lat);
    camera.position.set(wp.x - wp.tx * 8.2 + wp.nx * 3.1, 3.7, wp.z - wp.tz * 8.2 + wp.nz * 3.1);
    camera.lookAt(wp.x + wp.tx * 11, 1.1, wp.z + wp.tz * 11);
  }
  if (SHOT === 'shortcut') {
    const wp = worldPos(race.track, race.player.prog, race.player.lat);
    camera.position.set(wp.x - wp.tx * 8.8 + wp.nx * 3.2, 4.1, wp.z - wp.tz * 8.8 + wp.nz * 3.2);
    camera.lookAt(wp.x + wp.tx * 13, 1.5, wp.z + wp.tz * 13);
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
