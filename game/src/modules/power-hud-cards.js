SS.modules['power-hud-cards'] = (() => {
const MODULE = 'power-hud-cards';
// The 4 power cards on the HUD: name, cost, weakness, and whether the
// meter has unlocked and can afford each one right now.
const { POWERS } = SS.core.powers;
function cards(meter) {
  return POWERS.map((p) => ({ ...p, unlocked: meter >= p.unlock,
    affordable: meter >= p.unlock && meter >= p.cost }));
}
function tick(ctx) { ctx.derived.powerCards = cards(ctx.player.towMeter || 0); }
return { MODULE, cards, tick };
})();
