SS.modules['grid-slot-order'] = (() => {
// The starting grid: 16 karts, two abreast, staggered rows astern of the
// line. You start P7 — deep enough that the wake economy matters at once.
const MODULE = 'grid-slot-order';
function gridSlot(index) {
  const row = Math.floor(index / 2);
  const col = index % 2;
  return { prog: -8 - row * 9, lat: col === 0 ? -0.42 : 0.42, row, col };
}
function tick(ctx) {
  ctx.derived.gridSlots = ctx.race.karts.map((k, i) => gridSlot(i));
}
return { MODULE, gridSlot, tick };
})();
