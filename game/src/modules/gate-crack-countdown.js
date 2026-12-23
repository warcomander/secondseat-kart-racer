SS.modules['gate-crack-countdown'] = (() => {
const MODULE = 'gate-crack-countdown';
// The cracked gate counts down on the banner so the whole pack knows
// the shortcut is open and for how long.
function crackLabel(left) { return left > 0 ? 'GATE CRACKED OPEN ' + Math.ceil(left) + 's' : ''; }
function tick(ctx) { ctx.derived.gateCrackLabel = crackLabel(ctx.derived.gateCrackLeft || 0); }
return { MODULE, crackLabel, tick };
})();
