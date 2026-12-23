SS.modules['tow-meter-decay-leader'] = (() => {
const MODULE = 'tow-meter-decay-leader';
// Leading bleeds the meter: first place tows the pack and pays for it,
// so the leader cannot bank a full meter and run away.
function decayRate(position, alignment) {
  if (position === 1) return 5.5;
  return alignment > 0.12 ? 0 : 1.6;
}
function tick(ctx) {
  ctx.derived.towDecay = decayRate(ctx.player.position, ctx.player.wakeAlignment || 0);
}
return { MODULE, decayRate, tick };
})();
