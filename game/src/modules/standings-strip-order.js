SS.modules['standings-strip-order'] = (() => {
// The standings strip shows the leader, the karts around you, and the
// tail — five rows that answer "who is the argument with" at a glance.
const MODULE = 'standings-strip-order';
function stripRows(order, player) {
  const i = order.indexOf(player);
  const keep = new Set([0, 1, i - 1, i, i + 1, i + 2, order.length - 1]);
  return order.map((k, idx) => ({ kart: k, place: idx + 1 })).filter((r) => keep.has(r.place - 1));
}
function tick(ctx) {
  ctx.derived.stripRows = ctx.derived.order ? stripRows(ctx.derived.order, ctx.player) : [];
}
return { MODULE, stripRows, tick };
})();
