// VIP flying (owner 2026-12-04): a mission. An Air Marshal on board; fly him from PAF Base
// Nur Khan to the base you choose (VIP_ROUTE_M in src/data/world.js) as smoothly as you
// can, and in good time. The comfort bar starts full and drains slowly while you fly
// rough (src/sim/vip.js); it never refills. Jets: src/data/missions.js. Numbers only.
//
// Roughness: each kind below adds (amount past its free limit) / its step; their sum
// (capped at maxRough) drains comfort at drainPerS % a second. The worst kind is named
// on the comfort card. The side view has no turns: smooth means pitch, power and brakes.
export const VIP = {
  passenger: 'AIR MARSHAL',
  comfort: {
    // Eased 2026-12-05 (owner: "we can hardly fly without dropping comfort").
    drainPerS: 1.0,
    maxRough: 4,
    // Felt G (seat axis, smoothed: sim Aircraft.gLoad): free within gFree of 1 G.
    gFree: 0.45, gStep: 0.3,
    // Fore-aft push (G along the cabin: power, air brake, wheel brakes, steep climb).
    surgeFree: 0.8, surgeStep: 0.25,
    // Vertical speed (ft/min).
    climbFpm: 5000, descentFpm: 3500, fpmStep: 2500,
    // Close to the ground (below lowFt): sink no faster than lowDescentFpm.
    lowFt: 1500, lowDescentFpm: 2000,
    // Attitude (deg), and how fast the nose moves (deg/s): jerky = rough.
    pitchUpDeg: 22, pitchDownDeg: -14, pitchStepDeg: 8,
    rateFreeDeg: 6, rateStepDeg: 5,
    // Flat roughness while it lasts.
    stall: 3, inverted: 4, overspeed: 1,
    // Touchdown: comfort lost by landing grade (PERFECT, GOOD, FIRM, HARD), and a bounce.
    touchdown: [0, 2, 6, 15], bounce: 5,
    // After a touchdown the jolt is judged by the landing grade, not by G, for this long.
    settleS: 0.8,
    // The card shows a kind of roughness this long after it stops.
    showS: 1.5,
  },
  // The destination's runway is at least this long on a VIP flight (m; owner 2026-12-05:
  // the big jets were very hard to stop on the 1200-1500 m fighter runways).
  runwayM: 2600,
  // Target time: groundS (start, taxi, take-off, landing roll) + the route at cruiseFrac
  // of the jet's top speed.
  par: { groundS: 95, cruiseFrac: 0.75 },
  // Score: comfort % x comfortPerPct, plus time points (full at or under the target,
  // latePerS fewer each second over), plus the landing (as a ferry flight).
  score: { comfortPerPct: 10, timeMax: 300, latePerS: 5 },
  // The result's title by comfort (%).
  titles: [[95, 'FIVE-STAR FLIGHT'], [85, 'SMOOTH RIDE'], [70, 'A FEW BUMPS'], [50, 'ROUGH RIDE'], [0, 'AIR MARSHAL NOT AMUSED']],
  // On the comfort card while it drains.
  labels: {
    g: 'BUMPY · EASE THE STICK', surge: 'LURCHING · EASE POWER AND BRAKES', climb: 'CLIMB TOO STEEP', descent: 'SINKING TOO FAST',
    pitchUp: 'NOSE TOO HIGH', pitchDown: 'NOSE TOO LOW', rate: 'JERKY · TAP THE KEYS', stall: 'STALL', inverted: 'UPSIDE DOWN', overspeed: 'TOO FAST',
  },
  // The Air Marshal's remarks: the first time each kind of roughness shows, as comfort
  // falls past each mark, and on landing.
  says: {
    start: 'Morning. Smooth and on time, please. Carry on.',
    g: 'Smooth hands, please. This isn\'t a dogfight.',
    surge: 'Easy! I nearly ended up in the cockpit.',
    climb: 'Easy on the climb. I\'m in no hurry to see the stars.',
    descent: 'We\'re dropping like a stone! Gently down.',
    pitchUp: 'That attitude is for fighters. Lower the nose.',
    pitchDown: 'Nose up a little. My tea is sliding forward.',
    rate: 'Stop jerking the nose about.',
    stall: 'Was that a stall?! Speed, man, speed!',
    inverted: 'Have you lost your mind?!',
    overspeed: 'Slow down. The aircraft has limits.',
    marks: [[90, 'A little smoother, please. My tea is on the move.'], [75, 'Is this a VIP flight or a training sortie? Steady.'],
      [50, 'Half my tea is on my uniform. Smoothly, I said!'], [25, 'Just get us down. We will talk on the ground.']],
    landed: ['Butter. Very nice indeed.', 'Good landing. Thank you.', 'Firm. My back noticed.', 'That was a landing? My spine disagrees.'],
  },
};

// Target time (s) for a route of distM in this jet.
export const vipParS = (distM, data) => VIP.par.groundS + distM / (data.maxSpeedKt / 1.94384 * VIP.par.cruiseFrac);
export const vipTitle = (pct) => VIP.titles.find(([min]) => pct >= min)[1];
