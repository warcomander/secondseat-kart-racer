SS.sim.race = (() => {
// Race simulation: 16 karts on the causeway spline. Wake economy, drift,
// items, tidal gate, laps and finish — renderer reads, never decides.
const { RACERS } = SS.core.racers;
const { LAPS_PER_RACE, circuitAt } = SS.core.circuits;
const { drawItem } = SS.core.items;
const { mulberry32, clamp } = SS.core.rng;
const { buildTrack, sampleAt } = SS.sim.trackMath;
const { wakeAlignment, chargeRate } = SS.modules['wake-ribbon-charge'];
const { shouldRelease, boostSeconds } = SS.modules['sling-release-window'];
const { topSpeedFor } = SS.modules['leader-engine-cap'];
const { alignmentWhileDrifting } = SS.modules['drift-breaks-alignment'];
const { driftTier, tierBoostSeconds } = SS.modules['drift-mini-boost-tiers'];
const { gateStateAt } = SS.modules['tidal-gate-shortcut'];
const { gridSlot } = SS.modules['grid-slot-order'];
const { resetKart } = SS.modules['restart-state-reset'];
const { cornerSpeed, idealLat } = SS.modules['racing-line-grip'];
const { bandFactor } = SS.modules['rubber-band-measure'];
const { aiTargetLat } = SS.modules['ai-wake-seeking'];
const { contactPush } = SS.modules['collision-shoulder-rub'];
const { shoulderDrag } = SS.modules['offcauseway-slowdown'];
const { sailWidthFor } = SS.modules['spare-sail-shield'];
const { hornTarget, HORN_WARN_SECONDS } = SS.modules['fog-horn-warning'];
const { BLIND_SECONDS, blindSpeedFactor } = SS.modules['gull-flock-blind'];
const { SPIN_SECONDS } = SS.modules['spin-exactly-once'];
const { SURGE_SECONDS } = SS.modules['tide-surge-boost'];
const { RESPAWN_SECONDS } = SS.modules['item-box-respawn'];

const GATE_FRACTION = [0.6, 0.72];
const ITEM_ROWS = [0.045, 0.3, 0.55, 0.84];

function createRace(cupIndex, circuitIndex, carried) {
  const circuit = circuitAt(cupIndex, circuitIndex);
  const track = buildTrack(circuit);
  const rng = mulberry32(circuit.seed * 104729 + cupIndex * 31 + circuitIndex);
  const karts = RACERS.map((r, i) => {
    const kart = {
      index: i, name: r.name, driver: r.driver, color: r.color, accent: r.accent,
      number: r.number, skill: r.skill, brave: r.brave, isPlayer: i === 0,
      prog: 0, lat: 0, latVel: 0, speed: 0, throttle: 0, steer: 0,
      sling: 0, wakeAlignment: 0, wasRiding: false, boostT: 0, boostKind: '',
      driftT: 0, drifting: false, driftDir: 0, spinT: 0, blindT: 0,
      item: null, shield: false, sailWidth: 1, position: i + 1,
      gapAheadSec: 9, finished: false, finishOrder: 0, finishTime: 0,
      slingReleases: 0, itemsUsed: 0, nearMisses: 0, nearGate: false,
      curvatureAhead: 0, aiItemTimer: 4 + rng() * 8, aiLatJitter: (rng() - 0.5) * 0.5,
      hornWarnT: 0, hornVictim: null, slideT: 0, slideDir: 0, lastLap: 1,
      headingOffset: 0, wheelSpin: 0,
    };
    return resetKart(kart, gridSlot(i === 0 ? 6 : (i < 7 ? i - 1 : i)));
  });
  // Player starts P7; rivals fill the rest of the grid in listed order.
  const itemBoxes = [];
  for (const f of ITEM_ROWS) for (const lat of [-0.52, 0, 0.52]) {
    itemBoxes.push({ prog: f * track.length, fraction: f, lat, respawnAt: 0 });
  }
  return {
    cupIndex, circuitIndex, circuit, track, trackLength: track.length,
    laps: LAPS_PER_RACE, karts, player: karts[0], itemBoxes, hazards: [],
    phase: 'countdown', countdownT: 3.2, time: 0, raceTime: 0,
    events: [], rng, finishCount: 0,
    points: carried ? carried.points : 10,
    refit: carried ? carried.refit : { sail: 0, tyre: 0, keel: 0 },
    boardResults: carried ? carried.boardResults : [],
    cupPoints: carried ? carried.cupPoints : {},
    minimapPoints: track.samples.filter((_, i) => i % 12 === 0),
    gate: gateStateAt(0),
  };
}

function useItem(race, kart) {
  if (!kart.item || kart.finished) return false;
  const item = kart.item;
  kart.item = null;
  kart.itemsUsed++;
  const ahead = hornTarget(race.karts, kart);
  if (item === 'tide') {
    kart.boostT = Math.max(kart.boostT, SURGE_SECONDS);
    kart.boostKind = 'tide';
    race.events.push({ type: 'surge', kart });
  } else if (item === 'gulls') {
    if (ahead && !ahead.shield) { ahead.blindT = BLIND_SECONDS; race.events.push({ type: 'gulls', kart, victim: ahead }); }
    else if (ahead) { ahead.shield = false; race.events.push({ type: 'shield-block', kart, victim: ahead }); }
  } else if (item === 'slick') {
    race.hazards.push({ kind: 'slick', prog: kart.prog - 7, lat: kart.lat, expires: race.time + 14, owner: kart });
    race.events.push({ type: 'slick', kart });
  } else if (item === 'anchor') {
    race.hazards.push({ kind: 'anchor', prog: kart.prog - 9, lat: kart.lat, expires: race.time + 18, owner: kart });
    race.events.push({ type: 'anchor', kart });
  } else if (item === 'horn') {
    if (ahead) {
      kart.hornVictim = ahead;
      kart.hornWarnT = HORN_WARN_SECONDS;
      race.events.push({ type: 'horn-warn', kart, victim: ahead });
    }
  } else if (item === 'sail') {
    kart.shield = true;
    race.events.push({ type: 'sail', kart });
  } else if (item === 'rocket') {
    kart.boostT = Math.max(kart.boostT, 2.2);
    kart.boostKind = 'rocket';
    if (ahead && !ahead.shield) { kart.hornVictim = ahead; kart.hornWarnT = HORN_WARN_SECONDS; }
    else if (ahead) { ahead.shield = false; }
    race.events.push({ type: 'rocket', kart, victim: ahead });
  } else if (item === 'magnet') {
    kart.sling = Math.min(100, kart.sling + 45);
    if (ahead) kart.lat = ahead.lat;
    race.events.push({ type: 'magnet', kart });
  } else if (item === 'crab') {
    if (ahead && !ahead.shield) { ahead.slideT = 1.6; ahead.slideDir = ahead.lat >= 0 ? 1 : -1; }
    else if (ahead) { ahead.shield = false; }
    race.events.push({ type: 'crab', kart, victim: ahead });
  } else if (item === 'lantern') {
    for (const k of race.karts) {
      if (k !== kart && k.prog > kart.prog && k.prog - kart.prog < 90 && !k.shield) k.blindT = BLIND_SECONDS;
    }
    race.events.push({ type: 'lantern', kart });
  } else if (item === 'whirl') {
    race.hazards.push({ kind: 'whirl', prog: kart.prog - 8, lat: kart.lat, expires: race.time + 16, owner: kart });
    race.events.push({ type: 'whirl', kart });
  } else if (item === 'tail') {
    kart.boostT = Math.max(kart.boostT, 3.0);
    kart.boostKind = 'tail';
    kart.shield = true;
    race.events.push({ type: 'tail', kart });
  }
  return true;
}

function applySpin(race, kart, cause) {
  if (kart.shield) {
    kart.shield = false;
    race.events.push({ type: 'shield-block', kart });
    return;
  }
  if (kart.spinT > 0) return; // exactly once
  kart.spinT = SPIN_SECONDS;
  kart.sling = Math.max(0, kart.sling - 35);
  race.events.push({ type: 'spin', kart, cause });
}

function sortedKarts(race) {
  return [...race.karts].sort((a, b) => b.prog - a.prog);
}

function updatePositions(race) {
  const order = sortedKarts(race);
  order.forEach((k, i) => {
    k.position = i + 1;
    k.gapAheadSec = i === 0 ? 0 : Math.max(0, (order[i - 1].prog - k.prog) / Math.max(6, k.speed));
  });
  return order;
}

function aiInput(race, kart, order) {
  const ahead = order[kart.position - 2] || null;
  const sample = sampleAt(race.track, kart.prog + 46);
  kart.curvatureAhead = sample.curvature;
  const racingLat = idealLat(sample.curveSign) + kart.aiLatJitter * 0.4;
  let targetLat = aiTargetLat(kart, ahead, racingLat);
  const fraction = ((kart.prog % race.trackLength) + race.trackLength) % race.trackLength / race.trackLength;
  const gate = gateStateAt(race.time);
  if (fraction > 0.5 && fraction < GATE_FRACTION[0] && gate.open && kart.brave > 0.62) targetLat = 0.78;
  for (const h of race.hazards) {
    const d = h.prog - kart.prog;
    if (d > 4 && d < 30 && Math.abs(h.lat - kart.lat) < 0.4) targetLat = h.lat > 0 ? h.lat - 0.85 : h.lat + 0.85;
  }
  if (!kart.item) {
    for (const box of race.itemBoxes) {
      const d = ((box.prog - kart.prog) % race.trackLength + race.trackLength) % race.trackLength;
      if (d > 6 && d < 42 && race.time >= box.respawnAt) { targetLat = box.lat; break; }
    }
  }
  const steer = clamp((targetLat - kart.lat) * 1.7, -0.72, 0.72);
  const corner = cornerSpeed(sample.curvature, race.circuit.grip);
  const top = topSpeedFor(kart.position, kart.boostT > 0, 0) * kart.skill
    * bandFactor(kart.prog - race.player.prog) * blindSpeedFactor(kart.blindT);
  const targetSpeed = Math.min(top, Math.max(corner * kart.skill, 17));
  return {
    throttle: kart.speed < targetSpeed ? 1 : 0,
    brake: kart.speed > targetSpeed + 4 ? 1 : 0,
    steer,
    drift: sample.curvature > 0.016 && kart.speed > 24 && Math.abs(steer) > 0.55,
    useItem: false,
  };
}

function stepKart(race, kart, input, dt, order) {
  const grip = race.circuit.grip + (kart.isPlayer ? race.refit.tyre * 0.03 : 0);
  kart.throttle = input.throttle;
  kart.steer = input.steer;
  kart.sailWidth = sailWidthFor(kart.shield, kart.isPlayer ? race.refit.sail : 0);
  const sample = sampleAt(race.track, kart.prog + 30);
  kart.curvatureAhead = sample.curvature;
  const fraction = ((kart.prog % race.trackLength) + race.trackLength) % race.trackLength / race.trackLength;
  kart.nearGate = fraction > 0.48 && fraction < GATE_FRACTION[1] + 0.04;
  const inGate = fraction >= GATE_FRACTION[0] && fraction <= GATE_FRACTION[1] && kart.lat > 0.55;
  const gate = gateStateAt(race.time);

  // Drift state
  const wantDrift = input.drift && Math.abs(input.steer) > 0.25 && kart.speed > 15 && kart.spinT <= 0;
  if (wantDrift) {
    if (!kart.drifting) { kart.drifting = true; kart.driftDir = Math.sign(input.steer); kart.driftT = 0; }
    kart.driftT += dt * (kart.isPlayer ? 1 + race.refit.tyre * 0.18 : 1);
  } else if (kart.drifting) {
    const tier = driftTier(kart.driftT);
    if (tier > 0 && kart.spinT <= 0) {
      kart.boostT = Math.max(kart.boostT, tierBoostSeconds(tier));
      kart.boostKind = 'drift';
      if (kart.isPlayer) race.events.push({ type: 'drift-boost', kart, tier });
    }
    kart.drifting = false; kart.driftT = 0;
  }

  // Wake economy
  const ahead = order[kart.position - 2] || null;
  let alignment = 0;
  if (ahead && kart.position > 1) {
    alignment = wakeAlignment(ahead.prog - kart.prog, kart.lat - ahead.lat);
  }
  kart.wakeAlignment = alignment;
  const eff = alignmentWhileDrifting(alignment, kart.drifting);
  if (inGate) {
    // No wake inside the shortcut.
    kart.sling = Math.max(0, kart.sling - 6 * dt);
  } else if (eff > 0.12) {
    kart.sling = Math.min(100, kart.sling + chargeRate(eff, ahead ? ahead.sailWidth : 1) * dt);
    kart.wasRiding = true;
  } else {
    if (shouldRelease(kart.sling, alignment, kart.wasRiding) && kart.spinT <= 0) {
      kart.boostT = Math.max(kart.boostT, boostSeconds(kart.sling));
      kart.boostKind = 'sling';
      kart.slingReleases++;
      race.events.push({ type: 'sling', kart, charge: Math.round(kart.sling) });
      kart.sling = 0;
    }
    kart.wasRiding = false;
    kart.sling = Math.max(0, kart.sling - 3.2 * dt);
  }

  // Speed
  let top = topSpeedFor(kart.position, kart.boostT > 0, kart.isPlayer ? race.refit.keel : 0);
  if (!kart.isPlayer) top *= kart.skill * bandFactor(kart.prog - race.player.prog);
  if (kart.blindT > 0) top *= blindSpeedFactor(kart.blindT);
  if (kart.boostKind === 'tide' && kart.boostT > 0) top = Math.max(top, 47);
  if (kart.spinT > 0) {
    kart.speed = Math.max(5, kart.speed - 26 * dt);
  } else if (input.throttle > 0) {
    const accel = 13.5 * clamp(1.15 - kart.speed / (top + 6), 0.12, 1);
    kart.speed += accel * dt;
    if (kart.speed > top) kart.speed = Math.max(top, kart.speed - 9 * dt);
  } else if (input.brake > 0) {
    kart.speed = Math.max(0, kart.speed - 24 * dt);
  } else {
    kart.speed = Math.max(0, kart.speed - 3.4 * dt);
  }
  kart.speed = Math.max(0, kart.speed - shoulderDrag(kart.lat) * dt);
  if (inGate && !gate.open) kart.speed = Math.max(9, kart.speed - 20 * dt); // flooded cut
  const cornerLimit = cornerSpeed(sample.curvature, grip);
  if (kart.speed > cornerLimit + 7 && !kart.drifting) {
    kart.speed -= (kart.speed - cornerLimit) * 0.55 * dt;
    kart.lat += sample.curveSign * 0.22 * dt; // pushed wide
  }

  // Lateral movement
  const steerPower = (kart.drifting ? 2.5 : 1.85) * grip;
  let latVel = input.steer * steerPower * clamp(kart.speed / 22, 0.25, 1.15);
  if (kart.spinT > 0) latVel = 0;
  if (kart.slideT > 0) latVel += kart.slideDir * 2.4;
  if (kart.blindT > 0 && kart.isPlayer) latVel += Math.sin(race.time * 9) * 0.35;
  kart.latVel = latVel;
  kart.lat = clamp(kart.lat + latVel * dt, -1.12, 1.12);
  kart.headingOffset = clamp(input.steer * 0.16 + (kart.drifting ? kart.driftDir * 0.5 : 0), -0.7, 0.7);

  // Progress (shortcut cuts distance: progress runs faster inside the gate)
  let progRate = kart.speed;
  if (inGate && gate.open) progRate *= 1.38;
  kart.prog += progRate * dt;
  kart.wheelSpin += kart.speed * dt * 2.4;

  // Item boxes
  if (!kart.item && !kart.finished) {
    for (const box of race.itemBoxes) {
      if (race.time < box.respawnAt) continue;
      const d = ((box.prog - kart.prog) % race.trackLength + race.trackLength) % race.trackLength;
      if (d < 4.5 && Math.abs(box.lat - kart.lat) < 0.34) {
        kart.item = drawItem(kart.position, race.rng);
        box.respawnAt = race.time + RESPAWN_SECONDS;
        if (kart.isPlayer) race.events.push({ type: 'item-pickup', kart, item: kart.item });
        break;
      }
    }
  }

  // Hazards
  for (const h of race.hazards) {
    if (h.owner === kart || race.time > h.expires) continue;
    const d = h.prog - kart.prog;
    if (Math.abs(d) < 3 && Math.abs(h.lat - kart.lat) < (h.kind === 'anchor' ? 0.34 : 0.3)) {
      h.expires = race.time; // consumed
      if (h.kind === 'slick') {
        if (kart.shield) { kart.shield = false; race.events.push({ type: 'shield-block', kart }); }
        else { kart.slideT = 0.9; kart.slideDir = kart.lat >= h.lat ? 1 : -1; kart.speed *= 0.82; race.events.push({ type: 'slick-hit', kart }); }
      } else {
        if (kart.shield) { kart.shield = false; race.events.push({ type: 'shield-block', kart }); }
        else { kart.speed = Math.min(kart.speed, 11); race.events.push({ type: 'anchor-hit', kart }); }
      }
    }
  }

  // Timers
  kart.boostT = Math.max(0, kart.boostT - dt);
  kart.spinT = Math.max(0, kart.spinT - dt);
  kart.blindT = Math.max(0, kart.blindT - dt);
  kart.slideT = Math.max(0, kart.slideT - dt);
  if (kart.hornWarnT > 0) {
    kart.hornWarnT -= dt;
    if (kart.hornWarnT <= 0 && kart.hornVictim) {
      applySpin(race, kart.hornVictim, 'horn');
      kart.hornVictim = null;
    }
  }

  // Lap + finish
  const lap = Math.floor(Math.max(0, kart.prog) / race.trackLength) + 1;
  if (lap > kart.lastLap && lap <= race.laps) {
    kart.lastLap = lap;
    if (kart.lapStartTime !== undefined) {
      const lapTime = race.raceTime - kart.lapStartTime;
      if (!kart.bestLap || lapTime < kart.bestLap) kart.bestLap = lapTime;
    }
    kart.lapStartTime = race.raceTime;
    if (kart.isPlayer) race.events.push({ type: 'lap', kart, lap });
  }
  if (!kart.finished && kart.prog >= race.trackLength * race.laps) {
    kart.finished = true;
    kart.finishOrder = ++race.finishCount;
    kart.finishTime = race.raceTime;
    race.events.push({ type: 'finish', kart });
  }
}

function stepRace(race, playerInput, dt) {
  race.time += dt;
  race.gate = gateStateAt(race.time);
  if (race.phase === 'countdown') {
    race.countdownT -= dt;
    if (race.countdownT <= 0) {
      race.phase = 'racing';
      race.events.push({ type: 'go' });
    }
    updatePositions(race);
    return race;
  }
  if (race.phase !== 'racing' && race.phase !== 'finished') return race;
  race.raceTime += dt;
  const order = updatePositions(race);
  for (const kart of race.karts) {
    let input;
    if (kart.isPlayer) {
      input = playerInput;
      if (input.useItem) useItem(race, kart);
    } else {
      input = aiInput(race, kart, order);
      kart.aiItemTimer -= dt;
      if (kart.item && kart.aiItemTimer <= 0) {
        useItem(race, kart);
        kart.aiItemTimer = 5 + race.rng() * 9;
      }
    }
    if (kart.finished) input = { throttle: 0.4, brake: 0, steer: 0, drift: false };
    stepKart(race, kart, input, dt, order);
  }
  // Shoulder contact
  for (let i = 0; i < race.karts.length; i++) {
    for (let j = i + 1; j < race.karts.length; j++) {
      const a = race.karts[i]; const b = race.karts[j];
      const push = contactPush(a, b);
      if (push !== 0) {
        a.lat = clamp(a.lat + push * dt, -1.12, 1.12);
        b.lat = clamp(b.lat - push * dt, -1.12, 1.12);
        const scrub = Math.min(a.speed, b.speed);
        a.speed = Math.min(a.speed, scrub + 1.2);
        b.speed = Math.min(b.speed, scrub + 1.2);
      }
    }
  }
  updatePositions(race);
  if (race.player.finished && race.phase === 'racing') race.phase = 'finished';
  race.hazards = race.hazards.filter((h) => race.time <= h.expires + 0.01);
  return race;
}
return { GATE_FRACTION, ITEM_ROWS, createRace, useItem, stepRace };
})();
