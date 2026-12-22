SS.modules['barnacle-slick-slide'] = (() => {
// Barnacle slick: a green slide patch dropped astern. Crossing it breaks
// grip and throws the kart sideways, unless a spare sail shields it.
const MODULE = 'barnacle-slick-slide';
const SLICK_SECONDS = 14;
function slickSlideVelocity(side) { return side * 2.6; }
function tick(ctx) {
  ctx.derived.slicksLive = ctx.race.hazards.filter((h) => h.kind === 'slick').length;
}
return { MODULE, SLICK_SECONDS, slickSlideVelocity, tick };
})();
