SS.modules['refit-sail-tyre-keel'] = (() => {
// Between races the debrief points buy one refit: sail widens the wake,
// tyre sharpens drift grip, keel raises the leader cap you suffer under.
const MODULE = 'refit-sail-tyre-keel';
const REFITS = [
  { id: 'sail', name: 'SAIL +1', cost: 6, blurb: 'wider wake: sling charges 16% faster' },
  { id: 'tyre', name: 'TYRE +1', cost: 6, blurb: 'drift grip up, mini-boost tier 2 sooner' },
  { id: 'keel', name: 'KEEL +1', cost: 8, blurb: 'leader cap +2.5 km/h when you lead' },
];
function canAfford(points, refit) { return points >= refit.cost; }
function tick(ctx) {
  ctx.derived.refitOptions = REFITS.map((r) => ({ ...r, affordable: canAfford(ctx.race.points, r) }));
}
return { MODULE, REFITS, canAfford, tick };
})();
