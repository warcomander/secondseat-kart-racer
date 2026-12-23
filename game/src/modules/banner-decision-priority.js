SS.modules['banner-decision-priority'] = (() => {
// One banner, one decision. Priority: finish, spin, cracked gate, gate
// closing, fog risk, the tow call, item ready, drift tier, race state.
const MODULE = 'banner-decision-priority';
function pickBanner(ctx) {
  const p = ctx.player; const d = ctx.derived;
  if (ctx.race.phase === 'countdown') return { head: `ON THE GRID · P${p.position} OF 16 · FIRST PLACE TOWS THE PACK`, sub: '' };
  if (p.finished) return { head: `FINISH P${p.position} OF 16 · +${d.champPointsNow || 0} CHAMP PTS`, sub: 'CHAMPIONSHIP BOARD RESHUFFLES NEXT' };
  if (p.spinT > 0) return { head: 'SPUN EXACTLY ONCE', sub: 'CONTROL RETURNS — FIND A WAKE, REFILL THE METER' };
  if (p.boostT > 0 && ctx.race.phase === 'racing') {
    const kmh = Math.round(p.speed * 3.6);
    const ahead = ctx.race.karts.find((k) => k.position === p.position - 1);
    const closing = ahead ? Math.max(0, Math.round(ahead.prog - p.prog)) : 0;
    // One action line, every number live: speed, metres to the kart
    // ahead, tow meter. The bubble itself carries the rest.
    return {
      head: ahead
        ? `TURBO BUBBLE ${kmh} KM/H · CLOSING ${closing}M TO P${p.position - 1} · TOW ${Math.round(p.towMeter || 0)}%`
        : `TURBO BUBBLE ${kmh} KM/H · LEADING · TOW ${Math.round(p.towMeter || 0)}%`,
      sub: '',
    };
  }
  if (ctx.race.phase === 'racing' && ctx.race.raceTime < 4.5 && (d.lap || 1) === 1) {
    return { head: `GO! 16 KARTS LAUNCH · P${p.position} OF 16 · STEAL THE TOW`, sub: '' };
  }
  if (d.gateCracked && p.nearGate) return { head: `POWER CRACKED THE TIDAL GATE · ${Math.ceil(d.gateCrackLeft)}s`, sub: `SHORTCUT SAVES ${d.shortcutGain} M · NO WAKE INSIDE` };
  if (d.gateUrgent && p.nearGate) return { head: 'TIDAL GATE CLOSING', sub: `CUT SAVES ${d.shortcutGain} M · OR SPEND 25 TOW TO CRACK IT` };
  if (d.inFogBank) return { head: 'FOG BANK — GULL BLIND HITS YOU TOO', sub: 'HOLD THE POWER · DRAFT OUT OF THE FOG' };
  if (p.position === 1) return { head: `LEADING · TOWING ${d.towRiders || 0} KARTS · -${Math.round(d.leaderDragKmh || 0)} KM/H`, sub: 'ENGINE CAPPED · METER BLEEDING · P2 IS CHARGING' };
  if ((p.wakeAlignment || 0) > 0.25) return {
    head: `STEALING THE TOW · METER ${Math.round(p.towMeter || 0)}% · CHAIN x${d.draftChain || 1}`,
    sub: d.nextPower ? `NEXT: ${d.nextPower.name} AT ${d.nextPower.at} — ${d.nextPower.weakness}` : 'FULL METER: GULL BLIND ARMED',
  };
  if (d.meterForecast && (p.towMeter || 0) >= 25) return { head: d.meterForecast, sub: 'KEYS 1-4 SPEND THE METER' };
  if (p.item) return { head: `${d.heldItemDef ? d.heldItemDef.name : 'ITEM'} READY`, sub: 'SHIFT / E TO USE IT' };
  if (d.driftTier >= 2) return { head: 'DRIFT TIER 2 ARMED', sub: 'RELEASE FOR THE MINI-BOOST' };
  if (d.gate && d.gate.open && p.nearGate) return { head: 'TIDAL GATE OPEN', sub: `CUT SAVES ${d.shortcutGain} M · NO WAKE INSIDE` };
  return { head: `P${p.position} OF 16 · LAP ${d.lap}/3 · TOW ${Math.round(p.towMeter || 0)}%`, sub: 'TUCK BEHIND A RIVAL TO STEAL THE TOW' };
}
function tick(ctx) { ctx.derived.banner = pickBanner(ctx); }
return { MODULE, pickBanner, tick };
})();
