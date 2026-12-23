SS.modules['rival-tow-meter-ai'] = (() => {
const MODULE = 'rival-tow-meter-ai';
// Rivals run the same economy: their meters fill in wakes and they
// spend powers too — the strip shows the richest rival meter.
function richestRival(karts) {
  let best = null;
  for (const k of karts) if (!k.isPlayer && (!best || (k.towMeter || 0) > (best.towMeter || 0))) best = k;
  return best;
}
function tick(ctx) {
  const rival = richestRival(ctx.race.karts);
  ctx.derived.rivalTow = rival ? { name: rival.name, meter: Math.round(rival.towMeter || 0) } : null;
}
return { MODULE, richestRival, tick };
})();
