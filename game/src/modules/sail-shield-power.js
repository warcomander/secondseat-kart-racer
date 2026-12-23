SS.modules['sail-shield-power'] = (() => {
const MODULE = 'sail-shield-power';
// POWER 2 SAIL SHIELD (weakness: BREAKS ON BARNACLE). Six seconds of
// shield and a wider wake — one barnacle slick tears it clean off.
const SAIL_SHIELD_SECONDS = 6;
function barnacleBreaksShield(kind) { return kind === 'slick'; }
function tick(ctx) {
  ctx.derived.sailShieldT = ctx.player.sailShieldT || 0;
  ctx.derived.sailShieldUp = !!ctx.player.shield;
}
return { MODULE, SAIL_SHIELD_SECONDS, barnacleBreaksShield, tick };
})();
