SS.modules['banner-decision-priority'] = (() => {
// One banner, one decision. Priority: finish, spin, gate closing, the
// wake call, item ready, drift tier, then the quiet race state.
const MODULE = 'banner-decision-priority';
function pickBanner(ctx) {
  const p = ctx.player; const d = ctx.derived;
  if (ctx.race.phase === 'countdown') return { head: '16 KARTS ON THE GRID', sub: 'STEAL THE LEADER WAKE — FIRST PLACE CRAWLS CAPPED' };
  if (ctx.race.raceTime < 3 && (d.lap || 1) === 1) return { head: 'GO! 16 KARTS LAUNCH', sub: 'STEAL A WAKE — THE LEADER HAS NONE' };
  if (p.finished) return { head: `FINISH P${p.position} OF 16`, sub: 'DEBRIEF AND REFIT NEXT' };
  if (p.spinT > 0) return { head: 'SPUN EXACTLY ONCE', sub: 'CONTROL RETURNS — FIND A WAKE' };
  if (d.gateUrgent && p.nearGate) return { head: 'TIDAL GATE CLOSING', sub: `SHORTCUT SAVES ${d.shortcutGain} M · NO WAKE INSIDE` };
  if (p.boostKind === 'sling' && p.boostT > 0) return {
    head: `WAKE STOLEN x${d.chainMult || 1} · +38 KM/H`,
    sub: 'PASSING THE CAPPED LEADER — NOW YOU HAVE NO WAKE',
  };
  if (p.position === 1) return { head: 'LEADING · NO WAKE TO RIDE', sub: 'ENGINE CAPPED · P2 IS CHARGING A SLING' };
  if ((p.wakeAlignment || 0) > 0.25) return {
    head: `RIDING THE WAKE · SLING ${Math.round(p.sling)}%`,
    sub: `PASS NOW: NO WAKE · HOLD 2s: +${d.holdForecastKmh} KM/H`,
  };
  if (p.item) return { head: `${d.heldItemDef ? d.heldItemDef.name : 'ITEM'} READY`, sub: 'SHIFT / E TO USE IT' };
  if (d.driftTier >= 2) return { head: 'DRIFT TIER 2 ARMED', sub: 'RELEASE FOR THE MINI-BOOST' };
  if (d.gate && d.gate.open && p.nearGate) return { head: 'TIDAL GATE OPEN', sub: `CUT SAVES ${d.shortcutGain} M · NO WAKE INSIDE` };
  return { head: `P${p.position} OF 16 · LAP ${d.lap}/3`, sub: 'TUCK BEHIND A RIVAL TO STEAL THE WAKE' };
}
function tick(ctx) { ctx.derived.banner = pickBanner(ctx); }
return { MODULE, pickBanner, tick };
})();
