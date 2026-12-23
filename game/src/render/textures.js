SS.render.textures = (() => {
// Procedural canvas textures: cobble causeway, water dashes, checker
// cloth, number roundels, name plates and item glyphs. Zero image files.
const THREE = window.THREE;

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}
function tex(c, repeat) {
  const t = new THREE.CanvasTexture(c);
  if (repeat) { t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping; }
  t.anisotropy = 4;
  return t;
}

function cobbleTexture() {
  const [c, g] = canvas(256, 256);
  g.fillStyle = '#10151f'; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const shade = 30 + ((x * 11 + y * 17) % 30);
    const warm = (x * 5 + y * 3) % 4 === 0;
    g.fillStyle = warm ? `rgb(${shade + 22},${shade + 8},${shade})` : `rgb(${shade},${shade + 9},${shade + 24})`;
    const ox = (y % 2) * 16;
    g.beginPath();
    g.roundRect(((x * 32 + ox) % 256) + 2, y * 32 + 2, 28, 28, 8);
    g.fill();
    // wet sunset sheen on every stone, brighter where the lamp light pools
    g.fillStyle = 'rgba(255,150,70,0.11)';
    g.fillRect(((x * 32 + ox) % 256) + 4, y * 32 + 4, 24, 5);
    g.fillStyle = 'rgba(140,220,255,0.13)';
    g.fillRect(((x * 32 + ox) % 256) + 5, y * 32 + 22, 20, 3);
  }
  return tex(c, true);
}

function waterTexture() {
  const [c, g] = canvas(256, 256);
  const deep = g.createLinearGradient(0, 0, 256, 256);
  deep.addColorStop(0, '#062a44'); deep.addColorStop(0.55, '#07405e'); deep.addColorStop(1, '#0a3550');
  g.fillStyle = deep; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 240; i++) {
    const x = (i * 53 + ((i * i) % 31)) % 256; const y = (i * 97) % 256;
    const len = 8 + (i % 6) * 8;
    g.fillStyle = i % 4 === 0 ? 'rgba(255,150,70,0.55)' : i % 4 === 1 ? 'rgba(255,210,120,0.4)' : 'rgba(120,225,245,0.34)';
    g.fillRect(x, y, len, i % 5 === 0 ? 4 : 2.5);
  }
  return tex(c, true);
}

function checkerTexture() {
  const [c, g] = canvas(128, 64);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 8; x++) {
    g.fillStyle = (x + y) % 2 ? '#14181f' : '#f5f0e6';
    g.fillRect(x * 16, y * 16, 16, 16);
  }
  return tex(c, true);
}

function kerbTexture() {
  const [c, g] = canvas(128, 32);
  g.fillStyle = '#d92c1e'; g.fillRect(0, 0, 128, 16);
  g.fillStyle = '#f5f0e6'; g.fillRect(0, 16, 128, 16);
  return tex(c, true);
}

function wakeTexture() {
  const [c, g] = canvas(128, 128);
  // Glowing tow lane: deep cyan wash, fat white chevrons, gold rails so
  // the wake reads as a lane you steal, not a faint trail.
  const wash = g.createLinearGradient(0, 0, 128, 0);
  wash.addColorStop(0, 'rgba(0,70,160,0.42)'); wash.addColorStop(0.5, 'rgba(0,140,205,0.4)'); wash.addColorStop(1, 'rgba(0,70,160,0.42)');
  g.fillStyle = wash; g.fillRect(0, 0, 128, 128);
  g.shadowColor = 'rgba(255,210,63,0.95)'; g.shadowBlur = 10;
  g.fillStyle = 'rgba(255,214,64,1)';
  g.fillRect(0, 0, 8, 128); g.fillRect(120, 0, 8, 128);
  g.shadowColor = 'rgba(127,232,255,1)'; g.shadowBlur = 7;
  g.strokeStyle = 'rgba(240,254,255,1)';
  g.lineWidth = 15; g.lineCap = 'round'; g.lineJoin = 'round';
  for (const y of [24, 64, 104]) {
    g.beginPath();
    g.moveTo(14, y + 18); g.lineTo(64, y - 14); g.lineTo(114, y + 18);
    g.stroke();
  }
  g.strokeStyle = 'rgba(127,232,255,0.9)';
  g.lineWidth = 6;
  for (const y of [44, 84, 124]) {
    g.beginPath();
    g.moveTo(22, y + 12); g.lineTo(64, y - 10); g.lineTo(106, y + 12);
    g.stroke();
  }
  return tex(c, true);
}

function roundelTexture(number, colorCss) {
  const [c, g] = canvas(128, 128);
  g.fillStyle = '#f7f2e4';
  g.beginPath(); g.arc(64, 64, 58, 0, Math.PI * 2); g.fill();
  g.lineWidth = 8; g.strokeStyle = colorCss; g.stroke();
  g.fillStyle = '#16202c';
  g.font = '900 62px system-ui, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(String(number), 64, 68);
  return tex(c, false);
}

function plateTexture(text, bg, fg) {
  const [c, g] = canvas(256, 64);
  g.fillStyle = bg;
  g.beginPath(); g.roundRect(2, 6, 252, 52, 12); g.fill();
  g.lineWidth = 4; g.strokeStyle = 'rgba(255,210,63,0.9)'; g.stroke();
  g.fillStyle = fg;
  const fit = Math.min(34, Math.floor(238 / Math.max(1, text.length * 0.64)));
  g.font = `900 ${fit}px system-ui, sans-serif`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 128, 34);
  return tex(c, false);
}

function itemBoxTexture() {
  const [c, g] = canvas(128, 128);
  const grad = g.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, '#ffe45e'); grad.addColorStop(1, '#f28c13');
  g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
  g.strokeStyle = '#7a3c00'; g.lineWidth = 8; g.strokeRect(6, 6, 116, 116);
  g.fillStyle = '#5a2c00';
  g.font = '900 84px system-ui, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('?', 64, 70);
  return tex(c, false);
}

function warehouseTexture(base) {
  const [c, g] = canvas(256, 160);
  const wall = g.createLinearGradient(0, 0, 0, 160);
  wall.addColorStop(0, base); wall.addColorStop(1, '#141c2c');
  g.fillStyle = wall; g.fillRect(0, 0, 256, 160);
  g.fillStyle = 'rgba(255,170,90,0.28)'; g.fillRect(0, 0, 256, 7); // sunset roofline
  for (let y = 0; y < 3; y++) for (let x = 0; x < 6; x++) {
    const lit = (x * 3 + y * 5) % 4 !== 0;
    g.fillStyle = '#0c1420'; g.fillRect(13 + x * 40, 15 + y * 44, 29, 35);
    g.fillStyle = lit ? ((x + y) % 3 ? '#ffca6a' : '#ffe9a8') : '#1d3350';
    g.fillRect(16 + x * 40, 18 + y * 44, 23, 29);
    g.fillStyle = 'rgba(20,16,8,0.55)';
    g.fillRect(26 + x * 40, 18 + y * 44, 3, 29); g.fillRect(16 + x * 40, 31 + y * 44, 23, 3);
  }
  g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(0, 140, 256, 20);
  return tex(c, false);
}

function crowdTexture() {
  const [c, g] = canvas(256, 96);
  g.fillStyle = '#22344a'; g.fillRect(0, 0, 256, 96);
  const cols = ['#e63b2e', '#ffd23f', '#19c2e6', '#f5f0e6', '#e94fa2', '#7fe870'];
  for (let y = 0; y < 5; y++) for (let x = 0; x < 32; x++) {
    g.fillStyle = cols[(x * 3 + y * 7) % cols.length];
    g.beginPath(); g.arc(6 + x * 8, 12 + y * 18, 3.4, 0, Math.PI * 2); g.fill();
  }
  return tex(c, true);
}

function signTexture(lines, bg, fg, accent) {
  const [c, g] = canvas(512, 192);
  g.fillStyle = bg;
  g.beginPath(); g.roundRect(4, 4, 504, 184, 18); g.fill();
  g.strokeStyle = accent; g.lineWidth = 8; g.stroke();
  g.textAlign = 'center';
  g.fillStyle = fg;
  const fit = (text, max) => Math.min(max, Math.floor(470 / Math.max(1, text.length * 0.62)));
  g.font = `900 ${fit(lines[0], 58)}px system-ui, sans-serif`;
  g.fillText(lines[0], 256, 82);
  if (lines[1]) {
    g.fillStyle = accent;
    g.font = `900 ${fit(lines[1], 44)}px system-ui, sans-serif`;
    g.fillText(lines[1], 256, 148);
  }
  return tex(c, false);
}
return { cobbleTexture, waterTexture, checkerTexture, kerbTexture, wakeTexture, roundelTexture, plateTexture, itemBoxTexture, warehouseTexture, crowdTexture, signTexture };
})();
