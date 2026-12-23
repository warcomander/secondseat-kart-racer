SS.modules['crab-claw-pinch'] = (() => {
const MODULE = 'crab-claw-pinch';
// Crab claw pinches the kart ahead sideways into the shoulder — a
// lateral shove, not a spin, so it punishes the racing line itself.
const CRAB_PINCH_LAT = 1.9;
function tick(ctx) { ctx.derived.crabReady = ctx.player.item === 'crab'; }
return { MODULE, CRAB_PINCH_LAT, tick };
})();
