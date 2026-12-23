SS.modules['tailwind-window'] = (() => {
const MODULE = 'tailwind-window';
// Tailwind: the honest boost — no wake, no meter, just wind, but it
// only blows while you hold the racing line.
function tailwindHolds(lat) { return Math.abs(lat) < 0.62; }
function tick(ctx) {
  ctx.derived.tailwindHolds = tailwindHolds(ctx.player.lat);
}
return { MODULE, tailwindHolds, tick };
})();
