SS.modules['meter-spend-forecast'] = (() => {
const MODULE = 'meter-spend-forecast';
// One line of advice from the meter: spend now, or hold for the next
// unlock — priced against the gate ahead.
function forecast(meter, nearGate, gateOpen) {
  if (nearGate && !gateOpen && meter >= 25) return 'SPEND 25 TOW: CRACK THE GATE';
  if (meter >= 100) return 'FULL METER: GULL BLIND ARMED (40)';
  if (meter >= 75) return 'TIDE SURGE ARMED — STRAIGHTS ONLY';
  if (meter >= 50) return 'SAIL SHIELD ARMED — BREAKS ON BARNACLE';
  if (meter >= 25) return 'ANCHOR ARMED — SLOW IN CORNERS';
  return 'DRAFT TO FILL THE TOW METER';
}
function tick(ctx) {
  ctx.derived.meterForecast = forecast(ctx.player.towMeter || 0,
    ctx.player.nearGate, ctx.derived.gate && ctx.derived.gate.open);
}
return { MODULE, forecast, tick };
})();
