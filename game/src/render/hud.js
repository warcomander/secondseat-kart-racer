SS.render.hud = (() => {
// Poster HUD: top bar, decision banner, item card, standings, minimap,
// wake gauge, speed and the title-enumeration strip. DOM over the 3D view.
const { CUPS } = SS.core.circuits;
const { projector } = SS.modules['minimap-projection'];
const { worldPos } = SS.sim.trackMath;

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

// Circuit menu grid: 6 cup columns x 4 circuits, every name, surface and
// grip readable, the selection lit gold, finished races stamped.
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
      const tag = idx === nextIndex ? '<span class="ctag">NEXT RACE</span><br>' : '';
      const stamp = result ? ` · P${result.position} ${result.grade}` : '';
      cell.innerHTML = `${tag}<div class="cname">${circuit.name}</div>` +
        `<div class="cmeta">Race ${ri + 1} · ${circuit.surface}<br>grip ${Math.round(circuit.grip * 100)}%${stamp}</div>`;
      cell.addEventListener('click', () => onSelect(ci, ri));
      col.appendChild(cell);
    });
    grid.appendChild(col);
  });
  const circuit = CUPS[sel.cup].circuits[sel.circuit];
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
