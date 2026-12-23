SS.modules['wake-steal-ledger'] = (() => {
const MODULE = 'wake-steal-ledger';
// Lifetime tow stolen this race: every meter point drafted off a rival,
// totalled for the debrief lesson line.
function tick(ctx) {
  ctx.derived.towStolen = Math.round(ctx.player.towStolen || 0);
  ctx.derived.towLesson = ctx.derived.towStolen >= 150
    ? 'you stole the tow all race and spent it'
    : 'draft longer: the meter is the race';
}
return { MODULE, tick };
})();
