SS.modules['tow-magnet-pull'] = (() => {
const MODULE = 'tow-magnet-pull';
// Tow magnet: latches the rope to the kart ahead for a +45 km/h pull
// that dies the moment the gap stretches past rope length.
const MAGNET_PULL_MS = 12.5;
const MAGNET_ROPE_METERS = 42;
function pullActive(gapMeters, magnetT) { return magnetT > 0 && gapMeters > 4 && gapMeters < MAGNET_ROPE_METERS; }
function tick(ctx) { ctx.derived.magnetT = ctx.player.magnetT || 0; }
return { MODULE, MAGNET_PULL_MS, MAGNET_ROPE_METERS, pullActive, tick };
})();
