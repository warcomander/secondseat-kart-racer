SS.modules['countdown-lights'] = (() => {
// Start lights over the grid: three reds, then green. Jumping the start
// is impossible — throttle is dead until the green.
const MODULE = 'countdown-lights';
function lightsAt(countdownT) {
  if (countdownT > 2.4) return { reds: 1, green: false, label: '3' };
  if (countdownT > 1.6) return { reds: 2, green: false, label: '2' };
  if (countdownT > 0.8) return { reds: 3, green: false, label: '1' };
  if (countdownT > 0) return { reds: 3, green: false, label: 'SET' };
  return { reds: 0, green: true, label: 'GO' };
}
function tick(ctx) {
  ctx.derived.lights = lightsAt(ctx.race.countdownT || 0);
}
return { MODULE, lightsAt, tick };
})();
