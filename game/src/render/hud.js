SS.render.hud = (() => {
// Poster HUD: top bar, decision banner, item card, standings, minimap,
// wake gauge, speed and the title-enumeration strip. DOM over the 3D view.
const { CUPS } = SS.core.circuits;
const { projector } = SS.modules['minimap-projection'];
const { worldPos, buildTrack } = SS.sim.trackMath;
const { mulberry32 } = SS.core.rng;

const $ = (id) => document.getElementById(id);
const els = {};
let flashUntil = 0;
let minimapProject = null;
let minimapTrack = null;

function initHud() {
  for (const id of ['lap-now', 'pos-now', 'circuit-name', 'cup-line', 'gap-readout', 'gap-sub',
    'banner-head', 'banner-sub', 'item-icon', 'item-name', 'item-warn', 'standings',
    'minimap-name', 'gate-chip', 'wake-fill', 'wake-pct', 'drift-chip', 'speed', 'strip',
    'tyre-fill', 'race-clock', 'gear-line', 'power-cards', 'tow-label', 'roulette-strip',
    'flash', 'blind-vignette', 'countdown-big', 'menu-overlay', 'debrief-overlay',
    'circuits-overlay', 'podium-overlay', 'topbar', 'banner', 'banner-sub', 'item-card',
    'standings', 'minimap-card', 'bottombar', 'strip']) {
    els[id] = $(id);
  }
  els.minimap = $('minimap');
}

function flash(text, seconds) {
  els.flash.textContent = text;
  els.flash.style.display = 'block';
  flashUntil = performance.now() + (seconds || 1.6) * 1000;
}

function cssColor(hex) { return '#' + hex.toString(16).padStart(6, '0'); }

function updateHud(race, derived) {
  const p = race.player;
  els['lap-now'].textContent = String(derived.lap || 1);
  els['pos-now'].textContent = `P${p.position} / 16`;
  els['circuit-name'].firstChild.textContent = race.circuit.name.toUpperCase();
  els['cup-line'].textContent =
    `${CUPS[race.cupIndex].name} · RACE ${race.circuitIndex + 1} OF 4 · ${race.circuit.surface.toUpperCase()} · GRIP ${derived.gripPercent}%`;
  if (p.position === 1) {
    els['gap-readout'].firstChild.textContent = 'LEADING · NO WAKE';
    els['gap-sub'].textContent = `P2 IS +${(derived.gapBehind || 0).toFixed(1)}s BACK, CHARGING`;
  } else {
    els['gap-readout'].firstChild.textContent = `AHEAD +${(derived.gapAhead || 0).toFixed(1)}s`;
    els['gap-sub'].textContent = derived.finalLap ? 'FINAL LAP — SPEND THE METER' : 'FIRST PLACE TOWS THE PACK';
  }
  if (derived.banner) {
    els['banner-head'].textContent = derived.banner.head;
    els['banner-sub'].textContent = derived.banner.sub;
    els['banner-sub'].style.display = derived.banner.sub ? '' : 'none';
  }
  // On the grid the locked power cards and roulette only clutter the
  // start — they return the moment the lights go green.
  const onGrid = race.phase === 'countdown';
  if (els['power-cards']) els['power-cards'].style.visibility = onGrid ? 'hidden' : '';
  if (els['roulette-strip']) els['roulette-strip'].style.visibility = onGrid ? 'hidden' : '';
  const def = derived.heldItemDef;
  if (def) {
    els['item-icon'].textContent = def.icon;
    els['item-icon'].style.background = def.color;
    els['item-name'].textContent = def.name;
    els['item-warn'].textContent = derived.telegraph || def.warn;
  } else {
    els['item-icon'].textContent = '?';
    els['item-icon'].style.background = '#d8d2c2';
    els['item-name'].textContent = p.shield ? 'SPARE SAIL UP' : 'PICK UP A BOX';
    els['item-warn'].textContent = p.shield ? 'shield + wider wake' : derived.itemDrawHint || 'comeback items read before they hit';
  }
  // Standings strip
  const rows = (derived.stripRows || []).map((r) => {
    const k = r.kart;
    const gap = r.place === 1 ? 'LEAD' : `+${Math.max(0, (derived.order[0].prog - k.prog) / 30).toFixed(1)}`;
    return `<div class="row${k.isPlayer ? ' you' : ''}"><span>${r.place} <span class="dot" style="background:${cssColor(k.color)}"></span>${k.name}</span><span>${gap}</span></div>`;
  }).join('');
  els.standings.innerHTML = '<div class="head"><span>STANDINGS</span><span>GAP</span></div>' + rows;
  els['minimap-name'].textContent = race.circuit.name.toUpperCase();
  els['gate-chip'].textContent = derived.gateLabel || '';
  els['gate-chip'].style.color = derived.gateUrgent ? '#c22e1f' : '#083b4c';
  els['wake-fill'].style.width = `${derived.towPercent || 0}%`;
  els['wake-pct'].textContent = `${Math.round(derived.towPercent || 0)}% · SLING ${Math.round(derived.slingPercent || 0)}%${derived.slingArmed ? ' RELEASE READY' : ''}`;
  if (els['tow-label']) els['tow-label'].textContent =
    `TOW METER · CHAIN x${derived.draftChain || 1}${derived.nextPower ? ` · NEXT ${derived.nextPower.name} @${derived.nextPower.at}` : ' · FULL'}`;
  if (els['power-cards'] && derived.powerCards) {
    els['power-cards'].innerHTML = derived.powerCards.map((c, i) =>
      `<div class="pcard${c.affordable ? ' armed' : c.unlocked ? ' unlocked' : ' locked'}">` +
      `<div class="pname"><span>${i + 1} ${c.icon} ${c.name}</span><span class="pcost">${c.cost}</span></div>` +
      `<div class="pweak">${c.affordable ? 'ARMED' : 'AT ' + c.unlock} · ${c.weakness}</div></div>`).join('');
  }
  if (els['roulette-strip'] && derived.roulette) {
    els['roulette-strip'].innerHTML = derived.roulette.map((r) =>
      `<span class="rchip${r.held ? ' held' : ''}" title="${r.name}">${r.icon}</span>`).join('');
  }
  els['drift-chip'].firstChild.textContent = p.drifting
    ? `DRIFT TIER ${derived.driftTier}` : (p.boostT > 0 ? 'BOOST!' : 'DRIFT —');
  els.speed.textContent = String(derived.speedKmh || 0);
  const tyreHeat = Math.max(8, Math.min(100,
    26 + (p.drifting ? 46 : 0) + Math.max(0, p.speed - 30) * 1.6 + (derived.driftTier || 0) * 9));
  els['tyre-fill'].style.width = `${tyreHeat}%`;
  const fmt = (t) => t === undefined || t === null ? '—'
    : `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;
  els['race-clock'].textContent = `TIME ${fmt(race.raceTime)} · BEST ${fmt(p.bestLap)}`;
  els['gear-line'].textContent = `GEAR ${Math.max(1, Math.min(6, 1 + Math.floor(p.speed / 8)))}${p.boostT > 0 ? ' · BOOST' : ''}`;
  els.strip.textContent = derived.enumeration || els.strip.textContent;
  els['blind-vignette'].style.display = p.blindT > 0 ? 'block' : 'none';
  if (flashUntil && performance.now() > flashUntil) {
    els.flash.style.display = 'none';
    flashUntil = 0;
  }
  drawMinimap(race, derived);
}

function drawMinimap(race, derived) {
  const canvas = els.minimap;
  if (!canvas) return;
  const g = canvas.getContext('2d');
  const W = canvas.width; const H = canvas.height;
  if (minimapTrack !== race.track) {
    minimapTrack = race.track;
    minimapProject = projector(race.track.samples, W, H, 26);
  }
  g.clearRect(0, 0, W, H);
  g.lineJoin = 'round';
  // Causeway outline
  g.beginPath();
  race.minimapPoints.forEach((pt, i) => {
    const [x, y] = minimapProject(pt);
    if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
  });
  g.closePath();
  g.strokeStyle = '#16283c';
  g.lineWidth = 13;
  g.stroke();
  g.strokeStyle = '#8fb8c8';
  g.lineWidth = 7;
  g.stroke();
  // Tidal gate marker
  const gateWp = worldPos(race.track, race.trackLength * 0.66, 0.78);
  const [gx, gy] = minimapProject(gateWp);
  g.fillStyle = derived.gate && derived.gate.open ? '#12b5a5' : '#c22e1f';
  g.beginPath(); g.arc(gx, gy, 9, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#fff';
  g.font = '900 13px system-ui, sans-serif';
  g.textAlign = 'center';
  g.fillText('G', gx, gy + 4.5);
  // Item rows
  g.fillStyle = '#f28c13';
  for (const box of race.itemBoxes) {
    if (box.lat !== 0) continue;
    const wp = worldPos(race.track, box.prog, 0);
    const [x, y] = minimapProject(wp);
    g.fillRect(x - 4, y - 4, 8, 8);
  }
  // Karts
  for (const kart of race.karts) {
    const wp = worldPos(race.track, kart.prog, kart.lat);
    const [x, y] = minimapProject(wp);
    g.beginPath();
    g.arc(x, y, kart.isPlayer ? 10 : 6.5, 0, Math.PI * 2);
    g.fillStyle = cssColor(kart.color);
    g.fill();
    g.lineWidth = kart.isPlayer ? 4 : 2;
    g.strokeStyle = kart.isPlayer ? '#ffd23f' : '#16283c';
    g.stroke();
  }
}

function renderBoard(container, race, derived, nextIndex) {
  const cells = derived.boardCells || [];
  container.innerHTML = cells.map((c, i) => {
    const cls = ['cell', c.result ? 'done' : '', i === nextIndex ? 'next' : ''].join(' ');
    const stamp = c.result ? ` · P${c.result.position} GRADE ${c.result.grade}` : '';
    return `<div class="${cls}"><div class="cup">${c.cup}</div><div class="name">${c.name}</div>` +
      `<div class="meta">${c.surface} · grip ${Math.round(c.grip * 100)}%${stamp}</div></div>`;
  }).join('');
  container.style.display = 'grid';
  container.style.gridTemplateColumns = 'repeat(6, 148px)';
  container.style.gap = '8px';
  container.style.marginTop = '14px';
}

function showOverlay(which) {
  els['menu-overlay'].classList.toggle('show', which === 'menu');
  els['debrief-overlay'].classList.toggle('show', which === 'debrief');
  els['circuits-overlay'].classList.toggle('show', which === 'circuits');
  els['podium-overlay'].classList.toggle('show', which === 'podium');
}

// Race HUD panels only belong on track; menu, circuit select, podium and
// debrief each carry their own readouts over the living 3D scene.
function setScreenMode(mode) {
  const raceHud = mode === 'race';
  for (const id of ['topbar', 'banner', 'item-card', 'standings', 'minimap-card',
    'bottombar', 'strip', 'power-cards', 'roulette-strip']) {
    if (els[id]) els[id].style.display = raceHud ? '' : 'none';
  }
}

// Circuit menu: every card carries a picture of ITS OWN circuit — the
// real centreline buildTrack() races on (seed, mirror, scale), drawn as
// a tilted harbour mini-scene: sky by circuit.sky, sea, island, track
// ribbon in its surface colour, start gantry, tidal gate, lantern buoys
// seeded per circuit. Players pick by the picture, not by the text.
// Thumbnails are cached offscreen so re-selecting never redraws 24 maps.
const SKY_PALETTES = [
  ['#2b1b4d', '#c94f6d', '#ffb36b'], // dusk violet
  ['#123a6b', '#2e86ab', '#ffd23f'], // harbour noon
  ['#3d1650', '#e63b2e', '#ffcf5c'], // sunset red
  ['#0d2b3e', '#1d7a8c', '#b8f1e4'], // fog teal
];
const SURFACE_COLORS = {
  'wet cobble': ['#5a6f8e', '#8fb6d9'],
  'dry tarmac': ['#333a45', '#f7f2e4'],
  'sand dust': ['#c9a35c', '#fff3cf'],
};
const thumbCache = new Map();

function drawCircuitScene(g, W, H, circuit, cupIndex) {
  const track = buildTrack(circuit);
  // Each picture is shot from its own camera angle (seeded rotation), so
  // the 24 layouts read as 24 different harbours at a glance.
  const rot = ((circuit.seed * 37) % 70 - 35) * Math.PI / 180;
  const cosR = Math.cos(rot), sinR = Math.sin(rot);
  const pts = track.samples.filter((_, i) => i % 8 === 0)
    .map((q) => ({ x: q.x * cosR - q.z * sinR, z: q.x * sinR + q.z * cosR }));
  let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
  for (const q of pts) {
    minX = Math.min(minX, q.x); maxX = Math.max(maxX, q.x);
    minZ = Math.min(minZ, q.z); maxZ = Math.max(maxZ, q.z);
  }
  // Tilted top-down projection: z compressed so the loop reads as a
  // harbour island seen from a low camera, not a flat diagram.
  const padX = W * 0.07, padTop = H * 0.13, padBot = H * 0.08;
  // Fill the card: full width, depth compressed to 72% (tilted camera).
  const sx = (W - padX * 2) / (maxX - minX);
  const sz = Math.min(sx * 0.72, (H - padTop - padBot) / (maxZ - minZ));
  const offY = padTop + (H - padTop - padBot - (maxZ - minZ) * sz) / 2;
  const proj = (q) => [padX + (q.x - minX) * sx, offY + (q.z - minZ) * sz];
  const sky = SKY_PALETTES[circuit.sky % SKY_PALETTES.length];
  const grad = g.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, sky[0]); grad.addColorStop(0.55, sky[1]); grad.addColorStop(1, sky[2]);
  g.fillStyle = grad; g.fillRect(0, 0, W, H);
  // Sun disc + skyline silhouettes seeded per circuit.
  const rng = mulberry32(circuit.seed * 131 + cupIndex * 17);
  g.fillStyle = 'rgba(255,230,160,.95)';
  g.beginPath(); g.arc(W * (0.18 + rng() * 0.64), H * 0.20, H * 0.11, 0, 7); g.fill();
  g.fillStyle = 'rgba(16,24,44,.55)';
  for (let i = 0; i < 9; i++) {
    const bw = W * (0.05 + rng() * 0.07), bh = H * (0.10 + rng() * 0.22);
    g.fillRect(W * rng(), H * 0.42 - bh, bw, bh);
  }
  // Sea with sparkle strokes.
  const sea = g.createLinearGradient(0, H * 0.40, 0, H);
  sea.addColorStop(0, '#17557e'); sea.addColorStop(1, '#0b2f4d');
  g.fillStyle = sea; g.fillRect(0, H * 0.40, W, H * 0.60);
  g.strokeStyle = 'rgba(160,225,255,.5)'; g.lineWidth = Math.max(1, H * 0.012);
  for (let i = 0; i < 14; i++) {
    const y = H * (0.46 + rng() * 0.5), x = W * rng(), len = W * (0.03 + rng() * 0.06);
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + len, y); g.stroke();
  }
  // Island landmass under the loop (loop scaled toward its centroid).
  const cx = (minX + maxX) / 2, cz = (minZ + maxZ) / 2;
  const blob = (k, fill) => {
    g.fillStyle = fill; g.beginPath();
    pts.forEach((q, i) => {
      const [x, y] = proj({ x: cx + (q.x - cx) * k, z: cz + (q.z - cz) * k });
      if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
    });
    g.closePath(); g.fill();
  };
  blob(1.14, '#8a6a44'); blob(1.07, circuit.surface === 'sand dust' ? '#b99a5e' : '#3f7d4e');
  // Harbour rooftops inside the island, seeded per circuit.
  for (let i = 0; i < 16; i++) {
    const a = rng() * Math.PI * 2, r = rng() * 0.55;
    const [bx, by] = proj({ x: cx + Math.cos(a) * (maxX - minX) * 0.5 * r,
      z: cz + Math.sin(a) * (maxZ - minZ) * 0.5 * r });
    g.fillStyle = ['#e8dcc0', '#d98c5f', '#a8c8d8', '#e63b2e'][Math.floor(rng() * 4)];
    g.fillRect(bx, by, W * 0.022, H * 0.045);
    g.fillStyle = 'rgba(22,32,44,.8)';
    g.beginPath(); g.moveTo(bx - 1, by); g.lineTo(bx + W * 0.011, by - H * 0.035);
    g.lineTo(bx + W * 0.022 + 1, by); g.closePath(); g.fill();
  }
  // Track ribbon: dark edge, surface fill, dashed centreline.
  const ribbon = (width, style, dash) => {
    g.strokeStyle = style; g.lineWidth = width; g.lineJoin = 'round'; g.lineCap = 'round';
    g.setLineDash(dash || []);
    g.beginPath();
    pts.forEach((q, i) => { const [x, y] = proj(q); if (i === 0) g.moveTo(x, y); else g.lineTo(x, y); });
    g.closePath(); g.stroke(); g.setLineDash([]);
  };
  const surf = SURFACE_COLORS[circuit.surface] || SURFACE_COLORS['dry tarmac'];
  ribbon(H * 0.150, '#16202c');
  ribbon(H * 0.118, surf[0]);
  ribbon(H * 0.030, surf[1], [H * 0.07, H * 0.06]);
  // Lantern buoys around the outside edge, seeded per circuit.
  for (let i = 0; i < pts.length; i += 10) {
    const q = pts[i];
    const [x, y] = proj({ x: cx + (q.x - cx) * 1.13, z: cz + (q.z - cz) * 1.13 });
    g.fillStyle = i % 20 === 0 ? '#ffd23f' : '#ff8c42';
    g.beginPath(); g.arc(x, y, H * 0.026, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,210,63,.35)';
    g.beginPath(); g.arc(x, y, H * 0.05, 0, 7); g.fill();
  }
  // Start gantry (checkered bar across the ribbon at sample 0) + kart.
  const s0 = pts[0], s1 = pts[3];
  const [ax, ay] = proj(s0);
  const ang = Math.atan2(proj(s1)[1] - ay, proj(s1)[0] - ax);
  g.save(); g.translate(ax, ay); g.rotate(ang);
  for (let r = 0; r < 2; r++) for (let c = 0; c < 6; c++) {
    g.fillStyle = (r + c) % 2 ? '#16202c' : '#fff';
    g.fillRect(-H * 0.02 + r * H * 0.02, -H * 0.075 + c * H * 0.025, H * 0.02, H * 0.025);
  }
  g.fillStyle = '#e63b2e';
  g.beginPath();
  g.moveTo(H * 0.10, 0); g.lineTo(H * 0.02, -H * 0.055); g.lineTo(H * 0.02, H * 0.055);
  g.closePath(); g.fill();
  g.fillStyle = '#ffd23f'; g.fillRect(H * 0.03, -H * 0.03, H * 0.035, H * 0.06);
  g.restore();
  // Tidal gate marker halfway round: two posts + gold arch.
  const gate = pts[Math.floor(pts.length / 2)];
  const [gx, gy] = proj(gate);
  g.strokeStyle = '#ffd23f'; g.lineWidth = H * 0.035;
  g.beginPath(); g.arc(gx, gy, H * 0.085, Math.PI, 0); g.stroke();
  g.fillStyle = '#ffd23f';
  g.fillRect(gx - H * 0.10, gy - H * 0.02, H * 0.03, H * 0.07);
  g.fillRect(gx + H * 0.07, gy - H * 0.02, H * 0.03, H * 0.07);
}

function circuitThumb(circuit, cupIndex, circuitIndex) {
  const key = cupIndex * 4 + circuitIndex;
  if (!thumbCache.has(key)) {
    const c = document.createElement('canvas');
    c.width = 320; c.height = 140;
    drawCircuitScene(c.getContext('2d'), c.width, c.height, circuit, cupIndex);
    thumbCache.set(key, c);
  }
  return thumbCache.get(key);
}

function renderCircuits(sel, boardResults, nextIndex, onSelect) {
  const grid = $('circuits-grid');
  grid.innerHTML = '';
  CUPS.forEach((cup, ci) => {
    const col = document.createElement('div');
    col.className = 'cup-col';
    const head = document.createElement('div');
    head.className = 'cup-head';
    head.textContent = cup.name;
    col.appendChild(head);
    cup.circuits.forEach((circuit, ri) => {
      const idx = ci * 4 + ri;
      const result = boardResults && boardResults[idx];
      const cell = document.createElement('button');
      cell.className = 'circuit-cell' + (result ? ' done' : '') +
        (sel.cup === ci && sel.circuit === ri ? ' selected' : '');
      cell.title = `${circuit.name} — ${circuit.surface}, grip ${Math.round(circuit.grip * 100)}%`;
      const thumb = document.createElement('canvas');
      thumb.className = 'circuit-thumb';
      thumb.width = 320; thumb.height = 140;
      thumb.getContext('2d').drawImage(circuitThumb(circuit, ci, ri), 0, 0);
      cell.appendChild(thumb);
      const tag = idx === nextIndex ? ' · NEXT RACE' : '';
      const stamp = result ? ` · P${result.position} ${result.grade}` : '';
      const label = document.createElement('div');
      label.innerHTML = `<div class="cname">${circuit.name}</div>` +
        `<div class="cmeta">R${ri + 1} · ${circuit.surface} · grip ${Math.round(circuit.grip * 100)}%${stamp}${tag}</div>`;
      cell.appendChild(label);
      cell.addEventListener('click', () => onSelect(ci, ri));
      col.appendChild(cell);
    });
    grid.appendChild(col);
  });
  const circuit = CUPS[sel.cup].circuits[sel.circuit];
  const preview = $('circuits-preview');
  if (preview) {
    const g = preview.getContext('2d');
    g.clearRect(0, 0, preview.width, preview.height);
    g.drawImage(circuitThumb(circuit, sel.cup, sel.circuit), 0, 0, preview.width, preview.height);
  }
  $('circuits-selected').innerHTML =
    `${circuit.name.toUpperCase()}<small>${CUPS[sel.cup].name} · RACE ${sel.circuit + 1} OF 4 · ` +
    `${circuit.surface.toUpperCase()} · GRIP ${Math.round(circuit.grip * 100)}% · 3 LAPS · 16 KARTS</small>`;
}

function showCountdown(label) {
  if (!label) { els['countdown-big'].style.display = 'none'; return; }
  els['countdown-big'].textContent = label;
  els['countdown-big'].style.display = 'flex';
}
return { initHud, flash, updateHud, renderBoard, showOverlay, showCountdown, setScreenMode, renderCircuits };
})();
