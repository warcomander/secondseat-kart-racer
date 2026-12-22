SS.modules['collision-shoulder-rub'] = (() => {
// Shoulder-to-shoulder contact: karts push each other sideways and scrub
// a little speed instead of ghosting through one another.
const MODULE = 'collision-shoulder-rub';
function contactPush(a, b) {
  const dProg = a.prog - b.prog;
  const dLat = a.lat - b.lat;
  if (Math.abs(dProg) > 3.4 || Math.abs(dLat) > 0.3) return 0;
  return (dLat >= 0 ? 1 : -1) * (0.3 - Math.abs(dLat)) * 2.2;
}
function tick(ctx) {
  let contacts = 0;
  const ks = ctx.race.karts;
  for (let i = 0; i < ks.length; i++) for (let j = i + 1; j < ks.length; j++) {
    if (contactPush(ks[i], ks[j]) !== 0) contacts++;
  }
  ctx.derived.contacts = contacts;
}
return { MODULE, contactPush, tick };
})();
