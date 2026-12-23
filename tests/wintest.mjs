// Wintest: headless Chrome playthrough from file:// — menu, circuit
// menu (pick a track with the arrows), countdown, hold the throttle for
// 3 laps to the finish, podium ceremony, debrief, zero console errors.
// Uses the DevTools protocol directly; no dependencies.
import { spawn } from 'node:child_process';
import { globSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, '..');
const candidates = globSync(join(process.env.HOME,
  '.cache/ms-playwright/chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell')).sort();
const chrome = candidates[candidates.length - 1] || 'chromium';
const PORT = 9333;
const url = 'file://' + join(repo, 'game', 'index.html') + '?speed=12';

const proc = spawn(chrome, [
  '--headless', '--no-sandbox', '--enable-unsafe-swiftshader',
  '--window-size=800,450', `--remote-debugging-port=${PORT}`,
  '--remote-debugging-address=127.0.0.1', 'about:blank',
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function debuggerUrl() {
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/list`);
      const list = await res.json();
      const page = list.find((t) => t.type === 'page');
      if (page) return page.webSocketDebuggerUrl;
    } catch { /* not up yet */ }
    await sleep(500);
  }
  throw new Error('chrome debugging port never came up');
}

const ws = new WebSocket(await debuggerUrl());
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let nextId = 1;
const pending = new Map();
const consoleErrors = [];
ws.addEventListener('message', (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    pending.get(msg.id)(msg);
    pending.delete(msg.id);
  } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
    consoleErrors.push(msg.params.args.map((a) => a.value || a.description || '').join(' '));
  } else if (msg.method === 'Runtime.exceptionThrown') {
    consoleErrors.push('exception: ' + (msg.params.exceptionDetails.text || ''));
  } else if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') {
    consoleErrors.push('log: ' + msg.params.entry.text);
  }
});
function send(method, params) {
  const id = nextId++;
  ws.send(JSON.stringify({ id, method, params: params || {} }));
  return new Promise((r) => pending.set(id, r));
}
async function evaluate(expression) {
  const msg = await send('Runtime.evaluate', { expression, returnByValue: true });
  return msg.result && msg.result.result ? msg.result.result.value : undefined;
}
async function key(type, keyName, code, vk) {
  await send('Input.dispatchKeyEvent', {
    type, key: keyName, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk,
  });
}

let failed = false;
try {
  await send('Runtime.enable');
  await send('Log.enable');
  await send('Page.enable');
  await send('Page.navigate', { url });
  await sleep(6000);
  let state = await evaluate('window.__gameState && window.__gameState()');
  console.log('menu state:', JSON.stringify(state));
  if (!state || state.phase !== 'menu') throw new Error('menu did not load');
  // Circuit menu: open with C, move one cup right + one circuit down.
  await key('keyDown', 'c', 'KeyC', 67);
  await key('keyUp', 'c', 'KeyC', 67);
  await sleep(800);
  state = await evaluate('window.__gameState && window.__gameState()');
  console.log('circuits state:', JSON.stringify(state));
  if (!state || state.phase !== 'circuits') throw new Error('circuit menu did not open');
  await key('keyDown', 'ArrowRight', 'ArrowRight', 39);
  await key('keyUp', 'ArrowRight', 'ArrowRight', 39);
  await key('keyDown', 'ArrowDown', 'ArrowDown', 40);
  await key('keyUp', 'ArrowDown', 'ArrowDown', 40);
  await sleep(500);
  state = await evaluate('window.__gameState && window.__gameState()');
  console.log('selected:', state && state.selectedCircuit);
  if (!state || state.selectedCircuit !== 'Anchorchain Loop') {
    throw new Error('circuit selection did not move to Anchorchain Loop');
  }
  await key('keyDown', 'Enter', 'Enter', 13);
  await key('keyUp', 'Enter', 'Enter', 13);
  await sleep(1500);
  state = await evaluate('window.__gameState && window.__gameState()');
  if (!state || state.circuit !== 'Anchorchain Loop') {
    throw new Error('race did not start on the selected circuit');
  }
  await key('keyDown', 'w', 'KeyW', 87);
  const deadline = Date.now() + 420000;
  let lastLap = 0;
  let polls = 0;
  while (Date.now() < deadline) {
    await sleep(4000);
    state = await evaluate('window.__gameState && window.__gameState()');
    if (!state) continue;
    polls++;
    if (state.lap !== lastLap || polls % 6 === 0) {
      lastLap = state.lap;
      console.log(`${state.phase} lap ${state.lap} P${state.position} ${state.speedKmh} km/h sling ${state.sling}% item ${state.item}`);
    }
    // Use items when held, like a player would.
    if (state.item) {
      await key('keyDown', 'e', 'KeyE', 69);
      await key('keyUp', 'e', 'KeyE', 69);
    }
    if (state.finished || state.phase === 'podium' || state.phase === 'debrief') break;
  }
  await key('keyUp', 'w', 'KeyW', 87);
  console.log('final state:', JSON.stringify(state));
  if (!state || !(state.finished || state.phase === 'podium' || state.phase === 'debrief')) {
    throw new Error('race did not finish in time');
  }
  // Podium ceremony, then Enter through to the debrief.
  await sleep(3000);
  state = await evaluate('window.__gameState && window.__gameState()');
  console.log('podium state:', JSON.stringify(state));
  if (!state || state.phase !== 'podium' || !state.podium || state.podium.length !== 3) {
    throw new Error('podium ceremony did not show top 3');
  }
  await key('keyDown', 'Enter', 'Enter', 13);
  await key('keyUp', 'Enter', 'Enter', 13);
  await sleep(1200);
  state = await evaluate('window.__gameState && window.__gameState()');
  console.log('debrief state:', JSON.stringify(state));
  if (!state || state.phase !== 'debrief') throw new Error('debrief did not open after podium');
} catch (err) {
  failed = true;
  console.error('WINTEST FAIL:', err.message);
}
const realErrors = consoleErrors.filter((e) => !/ReadPixels|swiftshader|GPU stall/i.test(e));
console.log('console errors:', realErrors.length, realErrors.slice(0, 5));
if (realErrors.length) failed = true;
ws.close();
proc.kill('SIGKILL');
console.log(failed ? 'WINTEST FAILED' : 'WINTEST PASS');
process.exit(failed ? 1 : 0);
