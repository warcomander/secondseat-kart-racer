SS.modules['spin-exactly-once'] = (() => {
// A hit spins a kart exactly once: one full rotation, speed scrubbed,
// then control returns. Never a double spin, never a stun-lock.
const MODULE = 'spin-exactly-once';
const SPIN_SECONDS = 1.15;
function spinAngle(spinT) {
  const k = Math.max(0, Math.min(1, 1 - spinT / SPIN_SECONDS));
  return k * Math.PI * 2;
}
function tick(ctx) {
  ctx.derived.playerSpinAngle = ctx.player.spinT > 0 ? spinAngle(ctx.player.spinT) : 0;
}
return { MODULE, SPIN_SECONDS, spinAngle, tick };
})();
