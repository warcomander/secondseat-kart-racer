// Module pipeline: every named mechanic module ticks once per frame in
// dependency order and writes into ctx.derived, which the simulator, HUD
// and renderer all read. The logic test fails if any module stops firing.
SS.modulesIndex = (() => {
const MODULE_ORDER = [
  'wake-ribbon-charge',
  'sling-release-window',
  'leader-engine-cap',
  'pass-now-cost-ledger',
  'hold-forecast-kmh',
  'drift-breaks-alignment',
  'drift-mini-boost-tiers',
  'tidal-gate-shortcut',
  'gate-timer-countdown',
  'comeback-item-table',
  'item-box-respawn',
  'spin-exactly-once',
  'gull-flock-blind',
  'barnacle-slick-slide',
  'anchor-drop-hazard',
  'spare-sail-shield',
  'tide-surge-boost',
  'fog-horn-warning',
  'cup-board-matrix-16',
  'refit-sail-tyre-keel',
  'debrief-grade-ledger',
  'lap-counter-crossing',
  'finish-first-crossing',
  'grid-slot-order',
  'position-gap-ledger',
  'minimap-projection',
  'racing-line-grip',
  'surface-grip-table',
  'rubber-band-measure',
  'ai-wake-seeking',
  'collision-shoulder-rub',
  'offcauseway-slowdown',
  'boost-speed-lines',
  'title-enumeration-proof',
  'hud-gauge-clamp',
  'countdown-lights',
  'cup-points-table',
  'weather-sunset-clock',
  'ferry-crossing-warning',
  'buoy-bob-phase',
  'lighthouse-beam-sweep',
  'engine-note-pitch',
  'screenshot-moment-picker',
  'restart-state-reset',
  'wake-ribbon-width',
  'item-warning-telegraph',
  'near-miss-ledger',
  'final-lap-bell',
  'causeway-edge-lamps',
  'drift-spray-particles',
  'camera-chase-lean',
  'standings-strip-order',
  'wake-ribbon-trail',
  'wakesteal-chain-multiplier',
  'leader-cap-ring',
  'banner-decision-priority',
  'wake-steal-chain',
  'sling-tiers',
  'tow-beam-pulse',
  'item-roulette-12',
  'cup-points-6-cups',
  'grid-16-stagger',
  'mirror-circuit-flag',
];
const MODULES = MODULE_ORDER.map((name) => SS.modules[name]);
function runModules(ctx) {
  ctx.derived = ctx.derived || {};
  ctx.fired = ctx.fired || new Set();
  for (const mod of MODULES) {
    mod.tick(ctx);
    ctx.fired.add(mod.MODULE);
  }
  return ctx.derived;
}
const MODULE_COUNT = MODULES.length;
return { MODULES, runModules, MODULE_COUNT };
})();
