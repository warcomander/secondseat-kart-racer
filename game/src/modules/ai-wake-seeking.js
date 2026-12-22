SS.modules['ai-wake-seeking'] = (() => {
// Rival drivers hunt the wake too: they tuck in astern, charge their own
// sling, and pull out when it is full. The economy is symmetric.
const MODULE = 'ai-wake-seeking';
function aiTargetLat(kart, ahead, racingLat) {
  if (!ahead) return racingLat;
  const gap = ahead.prog - kart.prog;
  if (gap > 4 && gap < 26 && kart.sling < 88) return ahead.lat;
  if (kart.sling >= 88) return ahead.lat > 0 ? ahead.lat - 0.8 : ahead.lat + 0.8;
  return racingLat;
}
function tick(ctx) {
  ctx.derived.aiRidingWake = ctx.race.karts.filter((k) => !k.isPlayer && k.wakeAlignment > 0.3).length;
}
return { MODULE, aiTargetLat, tick };
})();
