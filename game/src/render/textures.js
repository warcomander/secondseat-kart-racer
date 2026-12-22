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
  g.fillStyle = '#2b3542'; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const shade = 48 + ((x * 7 + y * 13) % 26);
    g.fillStyle = `rgb(${shade},${shade + 8},${shade + 18})`;
    const ox = (y % 2) * 16;
    g.beginPath();
    g.roundRect(((x * 32 + ox) % 256) + 2, y * 32 + 2, 28, 28, 7);
    g.fill();
    g.fillStyle = 'rgba(255,190,120,0.10)';
    g.fillRect(((x * 32 + ox) % 256) + 4, y * 32 + 4, 24, 5);
  }
  return tex(c, true);
}

function waterTexture() {
  const [c, g] = canvas(256, 256);
  g.fillStyle = '#0b7d9e'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 105; i++) {
    const x = (i * 53) % 256; const y = (i * 97) % 256;
    const len = 14 + (i % 5) * 7;
    g.fillStyle = i % 3 ? 'rgba(140,230,240,0.35)' : 'rgba(255,190,130,0.4)';
    g.fillRect(x, y, len, 3);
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
  g.fillStyle = 'rgba(8,160,210,0.82)'; g.fillRect(0, 0, 128, 128);
  g.fillStyle = 'rgba(255,210,63,0.9)'; g.fillRect(56, 0, 16, 128);
  g.lineCap = 'round';
  for (const y of [22, 64, 106]) {
    g.strokeStyle = 'rgba(190,250,255,0.95)'; g.lineWidth = 13;
    g.beginPath(); g.moveTo(10, y + 18); g.lineTo(64, y - 14); g.lineTo(118, y + 18); g.stroke();
    g.strokeStyle = 'rgba(255,210,63,1)'; g.lineWidth = 7;
    g.beginPath(); g.moveTo(10, y + 18); g.lineTo(64, y - 14); g.lineTo(118, y + 18); g.stroke();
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
  g.fillStyle = fg;
  g.font = '900 34px system-ui, sans-serif';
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
  g.fillStyle = base; g.fillRect(0, 0, 256, 160);
  for (let y = 0; y < 3; y++) for (let x = 0; x < 6; x++) {
    g.fillStyle = (x + y) % 3 ? '#ffd98a' : '#2c4258';
    g.fillRect(16 + x * 40, 18 + y * 46, 24, 30);
  }
  g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(0, 138, 256, 22);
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
