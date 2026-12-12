// Air-to-ground mission: ground units, air defences, countermeasures (owner, 2026-11-19).
// All tunable numbers for src/sim/combat.js live here. Distances in m, times in s.

// Ground units. w/h = drawn size in m (src/render/scenery.js draws them this size and
// rounds hit this box). hp = damage points against gun rounds; armour = share of gun
// damage that gets through (bombs and missiles destroy anything in their blast).
// role: 'objective' (mission target) or 'aaa' / 'sam' (air defence, shoots back).
export const GROUND_UNITS = {
  satcom: { label: 'SATCOM STATION', role: 'objective', w: 18, h: 14, hp: 60, armour: 1 },
  radar: { label: 'RADAR', role: 'objective', w: 14, h: 12, hp: 40, armour: 1 },
  fuel: { label: 'FUEL DEPOT', role: 'objective', w: 26, h: 9, hp: 60, armour: 1 },
  bunker: { label: 'BUNKER', role: 'objective', w: 16, h: 6, hp: 250, armour: 0.08 },
  launcher: { label: 'MISSILE LAUNCHER', role: 'objective', w: 16, h: 7, hp: 70, armour: 0.8 },
  tank: { label: 'TANK', role: 'objective', w: 11, h: 5, hp: 140, armour: 0.2 },
  apc: { label: 'APC', role: 'objective', w: 10, h: 4.5, hp: 80, armour: 0.55 },
  aaa: { label: 'AAA', role: 'aaa', w: 11, h: 5, hp: 35, armour: 0.8 },
  sam: { label: 'SAM', role: 'sam', w: 14, h: 7, hp: 50, armour: 0.8 },
};

// Mission layout.
export const STRIKE = {
  objectives: [4, 5],                 // mission targets: random count in this range
  objectiveKinds: ['satcom', 'radar', 'fuel', 'bunker', 'launcher', 'tank', 'apc'],
  gapM: [450, 850],                   // between mission targets
  aaa: [0, 0],                        // AAA guns near mission targets (owner 2026-11-20: none; code kept)
  aaaOffsetM: [-260, 220],            // ... this far from it
  sams: [1, 2],                       // SAM batteries (one type, owner 2026-11-20)
  samBeforeM: 1200,                   // first SAM this far before the first target
  maxSamLaunches: 1,                  // SAM missiles fired at the jet in the whole run, all sites (owner 2026-11-20)
  recoveryGapM: 4500,                 // landing base this far past the last target
};

// Air defences.
export const AIR_DEFENCE = {
  pastM: 1200,      // they stop engaging once the jet is this far past them
  // Twin 23 mm gun. Shells fly real ballistics (gravity + air drag); the gunner leads
  // the jet (time of flight, gravity drop) and gets more accurate the longer he tracks
  // a steady target: his lead error per burst (1 sigma) shrinks from errStartMrad to
  // errMinMrad over settleS. spreadMrad = shell dispersion (1 sigma).
  // Changing pitch spoils his solution (it assumes the jet keeps its velocity).
  aaa: {
    rangeM: 2300, maxAltM: 1500, muzzleMs: 970, dragK: 0.0007, rps: 24,
    burstS: 1.5, pauseS: 1.8, spreadMrad: 5, errStartMrad: 60, errMinMrad: 30, settleS: 6,
    wanderS: 1.2,   // how fast the aim error drifts
    slewDegS: 35,   // barrel traverse (hand-cranked)
    fireWithinMrad: 40, // fires only with the barrel this close to his lead point
    shellLifeS: 5,  // self-destruct (small black flak puff)
    tracerEvery: 3, dmg: 2,
    heliErrMul: 4.5, // vs a helicopter (slow, hard to jink): his aim error this many times bigger (~1/3 the hits) (owner 2026-12-12)
  },
  // SAM battery (one type, owner 2026-11-20): locks on first (SAM LOCK warning), blind
  // below minAltM (ground clutter). Fires `missiles` (1, owner 2026-11-20) in all, never reloads.
  sam: {
    rangeM: 6000, minAltM: 45, maxAltM: 5500, lockS: 2.5, reloadS: 8, missiles: 1,
    missile: { boostS: 3, boostAcc: 240, maxSpeed: 760, dragK: 0.00022, navN: 4, maxG: 26, lifeS: 15,
      gimbalDeg: 60, fuseM: 14, dmgMax: 75, dmgMin: 30, decoyChance: 0.9 },
  },
};

// Countermeasures: flares and chaff go out together on one key (owner 2026-11-20);
// aircraft carry `countermeasures` salvoes' worth of cartridges (src/data/aircraft.js).
// A decoy alone rarely works (owner): the chance a salvo pulls a missile off is
// decoyChance x geometry, geometry = base + beam x (how square the jet flies across
// the missile's line of sight: 0 flying straight at/away from it, 1 at right angles)
// + g x (how hard it pulls, full at gFull). And a seduced missile whose seeker still
// sees the jet within reacquireDeg of the decoy (jet flying on in line with it)
// re-acquires the jet at reacquirePerS. So: decoys AND break across the missile.
// Unguided air-to-ground rockets (owner 2026-12-04): the 1965/71 fighters carry these in
// place of bombs (aircraft field rocket: id here, bombCount = rockets carried). Space fires
// perSalvo of them, gapS apart. Each leaves along the nose at the jet's speed + ejectMs,
// its motor pushes accel m/s^2 for burnS, then it coasts (drag dragK * v^2, gravity);
// spreadMrad = 1-sigma aim scatter. A hit damages every unit within blastM (+ half its
// width) by dmg x (armour + (1 - armour) x pen): soft targets go in one hit, a tank in
// 2-3, a bunker in 3-4 (GROUND_UNITS hp). Drawn in code: len / dia (m), pods or rails.
export const ROCKETS = {
  // F-86F: 5-inch HVAR (the Sabre's own rocket). Owner 2026-12-04: one pod drawn, whatever the jet.
  hvar: { name: '5 IN HVAR', perSalvo: 2, gapS: 0.12, ejectMs: 2, accel: 400, burnS: 1.05, dragK: 0.00028, spreadMrad: 2.5,
    dmg: 110, pen: 0.55, blastM: 8, len: 1.7, dia: 0.13, mount: 'pods', podLen: 2.8, podDia: 0.5, boom: 0.6 },
  // F-6: 57 mm S-5 in two UB-16 pods.
  s5: { name: 'S-5 57 MM', perSalvo: 4, gapS: 0.06, ejectMs: 1, accel: 520, burnS: 1.1, dragK: 0.0004, spreadMrad: 4,
    dmg: 55, pen: 0.45, blastM: 5.5, len: 1.4, dia: 0.06, mount: 'pods', podLen: 2.2, podDia: 0.4, boom: 0.42 },
  // F-104A: 2.75-inch FFAR in two LAU-3 pods.
  ffar: { name: '2.75 IN FFAR', perSalvo: 4, gapS: 0.06, ejectMs: 1, accel: 580, burnS: 1.1, dragK: 0.00035, spreadMrad: 3.5,
    dmg: 60, pen: 0.5, blastM: 6, len: 1.4, dia: 0.07, mount: 'pods', podLen: 2.6, podDia: 0.4, boom: 0.45 },
};
// Rocket reticle (ground): shown with rockets left, while the rockets would land within
// showM; radius reticleM (at least minPx x screen scale); prediction steps of stepS for at most maxS.
export const ROCKET_AIM = { showM: 4500, stepS: 1 / 60, maxS: 8, reticleM: 9, minPx: 15 };

export const COUNTERMEASURES = {
  geomBase: 0.35, beamWeight: 0.5, gWeight: 0.35, gFull: 5, // owner 2026-11-20: was 0.12/0.6, SAMs near impossible
  reacquireDeg: 2.5, reacquirePerS: 1, // was 2.5 reacquireAfterS: 0.6, // ... checked once the decoy is this old
  perPress: 2,      // cartridges per press (a salvo)
  rangeM: 3500,     // a missile further than this from the jet ignores them (too early)
  minRangeM: 120,   // ... closer than this it is too late
  flareLifeS: 3.5, flareDrag: 0.9,  // the decoys a missile can chase
  breaksLock: 0.5,  // chance a salvo breaks a SAM's lock before launch
};

// The jet: damage and how hits show.
export const DAMAGE = {
  smokeBelow: 60,     // hp: trails smoke
  fireBelow: 30,      // hp: on fire
  engineBelow: 45,    // hp: ENGINE DAMAGE warning
  // Battle damage takes performance away gradually (owner 2026-11-21, you and bandits):
  // at 0 hp left the engine gives thrustAtZero and the jet pitches at controlAtZero.
  thrustAtZero: 0.5,
  controlAtZero: 0.55,
  shotDownCrashS: 20, // a shot-down jet that keeps gliding hits the ground after this
};

// Ejection (owner, 2026-11-20): only once the jet is shot down (beyond saving), E.
// The seat fires up out of the jet (seat axis = the jet's "up"), then the chute opens.
export const EJECT = {
  seatMs: 45,         // seat rocket: speed added along the jet's up axis
  seatDrag: 0.004,    // seat + pilot drag (decel = k v^2) before the chute
  chuteAfterS: 1.6,   // chute opens after this
  chuteSinkMs: 6,     // descent under the canopy
  chuteSlow: 1.2,     // how fast the chute kills horizontal speed (1/s)
  minAltM: 0,         // can eject at any height (zero-zero seat)
  resultWaitS: 14,    // the debrief waits at most this long for the pilot to land
};

// Air to air (owner 2026-11-21): guns only. Take off as usual; past fightStartM the
// bandits come one at a time (2-3, all of the type picked on the start screen:
// src/data/opponents.js, whose `ai` blocks override the numbers below). Both jets fly
// right. Dodge his bursts by climbing, diving, or changing speed so he overshoots.
// When the fight is over the landing base appears recoveryGapM ahead. Missiles later.
// Air-to-air missiles (owner 2026-11-21: within visual range, Space to fire after a lock).
// Lock: keep the bandit inside coneDeg of your nose, between rangeM[0] and rangeM[1], for
// lockS seconds (the box closes in, the growl turns to a steady tone). Launch: 'rail' =
// motor lights on the rail; 'drop' = ejected clear, falls dropS, then the motor lights.
// Flight: +speedMs over the launch speed (accel m/s2) while the motor burns (burnS), then
// it slows by dragMs2; it turns at most turnDegS toward the intercept point; proximity
// fuse fuseM; dmg against the bandit's hit points; flareChance: the bandit's flares (IR)
// or chaff and notching (radar) pull it off; it self-destructs after lifeS.
// Seeker (owner 2026-11-21: "sometimes it won't lock"): min range cut (gun-range fights
// were under it), and once it has the bandit it keeps tracking inside holdConeMult x the
// cone and holdRangeMult x the max range; out of that the lock drains at decayPerS.
// Missile flight after launch (owner 2026-11-21: it spun round on the spot): the flight path
// goes straight on for straightS once the motor lights, then curves toward the target at
// the missile's turnDegS; the body (what is drawn) eases onto the path at alignPerS (1/s),
// never faster than alignMaxDegS. Nothing turns on the spot.
export const AAM_SEEKER = { holdConeMult: 1.8, holdRangeMult: 1.15, decayPerS: 1, straightS: 0.35, alignPerS: 4, alignMaxDegS: 40 };
export const AAMS = {
  // 1965 (owner 2026-11-22): the first Sidewinder, AIM-9B: short range, narrow seeker,
  // slow lock, gentle turns, easily decoyed. Owner: "a lot less accurate, a much lesser hit
  // rate": its path hunts about (wanderDegS) and it may lose the target for good
  // (loseLockPerS, per second). Drawn with the AIM-9 sprite.
  aim9b: { name: 'AIM-9B SIDEWINDER', short: 'AIM-9B', fox: 'FOX TWO', sprite: 'aim9_body', launch: 'rail',
    rangeM: [250, 2200], coneDeg: 14, lockS: 1.4, dropS: 0, speedMs: 480, accel: 360, burnS: 2.2, dragMs2: 85,
    turnDegS: 20, fuseM: 7, dmg: 85, flareChance: 0.5, lifeS: 8, smoke: 0.9, wanderDegS: 14, loseLockPerS: 0.14 },
  aim9: { name: 'AIM-9M SIDEWINDER', short: 'AIM-9M', fox: 'FOX TWO', sprite: 'aim9_body', launch: 'rail',
    rangeM: [150, 2800], coneDeg: 22, lockS: 0.9, dropS: 0, speedMs: 620, accel: 420, burnS: 2.2, dragMs2: 70,
    turnDegS: 42, fuseM: 9, dmg: 90, flareChance: 0.3, lifeS: 9, smoke: 0.9 },
  // ejectMs: a drop launch is pushed down off the rack at this speed (default 5); the AMRAAM
  // falls a long way clear before the motor lights (owner 2026-11-21: was 0.45 s, 5 m/s).
  aim120: { name: 'AIM-120 AMRAAM', short: 'AIM-120', fox: 'FOX THREE', sprite: 'aim120_body', launch: 'drop',
    rangeM: [250, 4000], coneDeg: 30, lockS: 1.4, dropS: 0.85, ejectMs: 9, speedMs: 800, accel: 330, burnS: 3.5, dragMs2: 55,
    turnDegS: 32, fuseM: 12, dmg: 115, flareChance: 0.15, lifeS: 11, smoke: 1 },
  pl15: { name: 'PL-15', short: 'PL-15', fox: 'FOX THREE', sprite: 'pl15_body', launch: 'drop',
    rangeM: [250, 4000], coneDeg: 30, lockS: 1.5, dropS: 0.5, speedMs: 850, accel: 340, burnS: 4, dragMs2: 55,
    turnDegS: 30, fuseM: 12, dmg: 125, flareChance: 0.15, lifeS: 12, smoke: 1 },
  // KAAN (owner 2026-12-10): Turkey's own long-range missile, flown like the AMRAAM.
  gokdogan: { name: 'GOKDOGAN', short: 'GOKDOGAN', fox: 'FOX THREE', sprite: 'aim120_body', launch: 'drop',
    rangeM: [250, 4000], coneDeg: 30, lockS: 1.4, dropS: 0.6, ejectMs: 7, speedMs: 830, accel: 335, burnS: 3.8, dragMs2: 55,
    turnDegS: 32, fuseM: 12, dmg: 120, flareChance: 0.15, lifeS: 11.5, smoke: 1 },
};

// Bandits' missiles (owner 2026-11-21: Su-30 and Rafale shoot back; flares X to beat
// them). Flown by the enemy-missile code in src/sim/combat.js, the same as SAMs, so the
// flight numbers mean the same (boost, PN guidance navN, maxG, gimbal, drag, fuse, damage
// dmgMax at the centre .. dmgMin at fuseM, decoyChance x COUNTERMEASURES geometry).
// Launch rules (src/sim/dogfight.js): you within coneDeg of its nose and rangeM of it for
// lockS (MISSILE LOCK warning; a flare salvo may break it), not before holdS after it
// appears, at least gapS between shots, one in the air at a time. `aam` per opponent.
export const BANDIT_AAMS = {
  r73: { name: 'R-73', short: 'R-73', rangeM: [450, 2600], coneDeg: 22, lockS: 1.8, holdS: 6, gapS: 11,
    boostS: 2.4, boostAcc: 300, maxSpeed: 880, dragK: 0.0002, navN: 4, maxG: 30, lifeS: 10,
    gimbalDeg: 60, fuseM: 12, dmgMax: 65, dmgMin: 28, decoyChance: 0.85 },
  mica: { name: 'MICA IR', short: 'MICA', rangeM: [450, 3000], coneDeg: 26, lockS: 1.3, holdS: 5, gapS: 9,
    boostS: 2.6, boostAcc: 320, maxSpeed: 920, dragK: 0.00019, navN: 4.2, maxG: 32, lifeS: 10,
    gimbalDeg: 62, fuseM: 12, dmgMax: 70, dmgMin: 30, decoyChance: 0.8 },
};

export const DOGFIGHT = {
  bandits: [2, 3],         // bandits per mission (random in this range), one after another
  fightStartM: 4000,       // the first one comes once you're this far from your home base (owner 2026-11-21: 4 km max; was 9)
  nextBanditS: 7,          // the next one comes this long after the last one went
  spawnGapM: [450, 750],   // a bandit starts this far ahead of or behind you
  spawnAltM: [-60, 120],   // ... this much higher than you
  spawnMinAltM: 450,       // ... but at least this high
  spawnMinKt: 380,         // ... at your speed, at least this
  recoveryGapM: 4000,      // landing base this far ahead of you when the fight is over (owner 2026-11-21: max 4 km)
  burnScale: 0.5,          // fuel burn x this on this mission (afterburner fights empty the tanks)
  hitRadiusMult: 2.4,      // jets' hit circles x this (rounds vs jets, both ways): the jets are drawn
                           // bigger than life when zoomed out, so a visual hit should count
  banditAmmoMult: 1.5,     // bandit rounds = its gun's rounds x this
  banditDmgMult: 0.12,     // his rounds hurt you this much x the gun's dmg...
  playerDmgMult: 0.8,      // ... and yours hurt him this much (a kill takes a few good bursts)
  playerAmmoMult: 2.5,     // your gun carries this many times its rounds (2-3 bandits per load)
  holdFireS: 3,            // a new bandit doesn't shoot in its first seconds
  // Bandit AI.
  reactionS: 0.35,         // aims at where you were this long ago (dodging works)
  aimErrDeg: 1.3,          // slow wandering aim error
  fireConeDeg: 2.2,        // fires when its nose is this close to the aim point...
  fireRangeM: 800,         // ... and you are this close
  burstS: [0.35, 0.8],     // burst length
  burstGapS: [0.7, 1.6],   // pause between bursts
  aoaLimit: 0.8,           // it pulls at most this share of the stall angle of attack
  pitchGain: 3.5,          // pitch-rate wanted per radian of pitch error (1/s)
  chaseGapM: 160,          // when chasing, it wants to sit this far behind you
  throttleLagS: 1.1,       // its throttle follows what it wants this slowly (so it can overshoot)
  chaseBrakeMs: 80,        // uses the air brake only when closing faster than this
  speedReadS: 2.5,         // it notices your speed changes this late
  waitGapM: 1300,          // in front of you and further ahead than this: it eases off
  jinkAltM: 170,           // when you're behind it: climbs/dives up to this much...
  jinkEveryS: [1.6, 3.2],  // ... changing its mind this often
  jinkBaseMinM: 500,       // ... around halfway between its height and yours, at least this
  overshootPerS: 0.45,     // chance per s it chops throttle + air brake while you're close behind
  overshootS: [1.4, 2.6],
  overshootRangeM: 550,
  // More ways to make you overshoot (owner 2026-11-21: too easy): a yo-yo (pulls up hard,
  // power back, for yoyoS, so you shoot past underneath), speed surges / chops while
  // jinking (speedJinkChance per jink), and a vertical speed limit for the jinks.
  yoyoPerS: 0,             // chance per s while you're close behind (opponents set it)
  yoyoS: [1.6, 2.6],
  yoyoDeg: [32, 48],       // nose up this much
  speedJinkChance: 0,      // per jink: surge to full power or chop to chopThrottle
  chopThrottle: 0.35,
  jinkVsMs: 70,            // fastest climb / dive while jinking (m/s)
  breakJink: 1,            // when your gun opens up: the jink it starts is this share of jinkAltM at least
  floorM: 160,             // it pulls up below this
  ceilingM: 3200,          // ... and noses down above this
  catchUpM: 1100,          // further apart than this: it gets extra thrust to close up
  catchUpThrust: 1.3,
  // Rules.
  maxFallS: 40,            // a shot-down bandit is dropped after falling this long
  // Missile kill (owner 2026-11-21): the bandit is blown into `pieces` large chunks of
  // debris (sprite split in src/render/renderer.js). blastMs: how hard the blast throws
  // them out; upMs: extra upward; carry: share of the jet's velocity they keep; spinDegS:
  // tumble; dragX / dragY: air drag per piece (1/s, random in the range; light pieces
  // more); burnChance: share that burn (the heavy middle always does), the rest smoke.
  breakup: { pieces: [7, 11], blastMs: [5, 16], upMs: [0, 6], carry: 0.9, spinDegS: [40, 200],
    dragX: [0.35, 0.9], dragY: [0.04, 0.1], burnChance: 0.55 },
  noAmmoEndS: 5,           // your gun empty this long: fight over, he leaves, you go home
  fleeGoneM: 3500,         // ... gone once this far away
  outOfRangeM: 4000,       // further apart than this for outOfRangeS: he got away (next one comes)
  outOfRangeS: 12,
};
