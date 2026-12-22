SS.modules['gate-timer-countdown'] = (() => {
// Formats the gate timer for the arch sign and the HUD chip, and warns
// when the water is about to take the shortcut back.
const MODULE = 'gate-timer-countdown';
function gateLabel(gate) {
  if (!gate) return '';
  return gate.open ? `GATE OPEN ${Math.ceil(gate.secondsLeft)}s` : `GATE FLOODED ${Math.ceil(gate.secondsLeft)}s`;
}
function gateUrgent(gate) { return !!gate && gate.open && gate.secondsLeft < 4; }
function tick(ctx) {
  ctx.derived.gateLabel = gateLabel(ctx.derived.gate);
  ctx.derived.gateUrgent = gateUrgent(ctx.derived.gate);
}
return { MODULE, gateLabel, gateUrgent, tick };
})();
