SS.modules['tide-surge-boost'] = (() => {
// Tide surge: a wave picks the kart up and throws it forward, the one
// boost that does not need a wake — which is why the back rows draw it.
const MODULE = 'tide-surge-boost';
const SURGE_SECONDS = 2.4;
function surgeTopMs() { return 47; }
function tick(ctx) {
  ctx.derived.surgeReady = ctx.player.item === 'tide';
}
return { MODULE, SURGE_SECONDS, surgeTopMs, tick };
})();
