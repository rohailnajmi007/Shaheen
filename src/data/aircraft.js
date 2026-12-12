// Aircraft data, ported from the Godot project's .tres files.
// Physics in SI units. Sprite numbers are texture pixels (nose points right).

// Going supersonic (owner 2026-11-21): a sonic boom when Mach 1 is crossed (again only
// after dropping below resetBelow), the vapour cone from coneFrom, strongest at conePeak,
// gone by coneTo; above muffleFrom every sound but the boom (engine, wind, guns...) is
// muffled to muffleHz at muffleGain. boom: loudness and the gap of the double boom.
export const SONIC = { boomAt: 1, resetBelow: 0.96, coneFrom: 0.92, conePeak: 0.995, coneTo: 1.05, coneAlpha: 0.75,
  muffleFrom: 1, muffleHz: 260, muffleGain: 0.35, boom: { vol: 2.2, gapMs: 130 } };

// Helicopter size (owner 2026-12-12: they were drawn twice true size like the jets, far too
// big): this many times true size. Their sprites are 32 px per true metre. The sea rescue's
// people, raft and ship use the same scale (src/data/rescue.js).
export const HELI_SCALE = 1.25;

// Locked aircraft (the J-35 and KAAN: unlock in each entry). false unlocks everything
// (owner 2026-12-10 used that for testing; back on at that day's final push).
export const LOCKS_ON = true;

export const COMMON = {
  thrustZeroSpeedKt: 0,
  speedResponse: 1.2,
  engineSpoolS: 4,
  hasPropeller: false,
  afterburnerN: 0,
  afterburnerThreshold: 0.85,
  afterburnerBurnMult: 3,
  // Ram air (owner 2026-11-21: every fighter can go supersonic, each at its own rate):
  // in afterburner the thrust grows through the transonic range: x (1 + ramGain * A/B * k),
  // k rising smoothly from 0 at ramMach[0] to 1 at ramMach[1] (subsonic feel unchanged).
  ramGain: 1.1, ramMach: [0.72, 1.0],
  idleBurnFraction: 0.12,
  lowFuelFraction: 0.15,
  inducedDrag: 2,
  pitchRateDrag: 0.05,
  stallAoaDeg: 18,
  // Past stallAoaDeg the wing holds full lift (buffet, no stall) for this many more
  // degrees; only beyond that it stalls (owner 2026-11-21: stalling was far too easy).
  stallMarginDeg: 8,
  zeroAoaLift: 0.1,
  postStallLift: 0.35,
  minStallTimeS: 1,
  flapLift: [0, 0.12, 0.25],
  flapDrag: [0, 0.1, 0.25],
  flapMoveS: 1,
  defaultFlap: 1,
  retractableGear: true,
  gearDrag: 0.15,
  gearTransitS: 3,
  airbrakeDrag: 1.2,
  pitchRateDeg: 30,
  pitchAccelDeg: 300,
  rotateStartFraction: 0.7,
  autoRotateDeg: 4,
  noseDownFraction: 0.75,
  derotateDeg: 5,
  maxGroundPitchDeg: 12,
  tailStrikeDeg: 15,
  rollingFriction: 0.02,
  brakeStrength: 1.2,
  perfectFpm: 120,
  goodFpm: 250,
  firmFpm: 400,
  hardFpm: 900,
  bounceFromFpm: 400,
  bounceMinM: 0.2,
  bounceMaxM: 0.6,
  maxNoseDownTouchdownDeg: 1,
  noseFirstCrashDeg: 5,
  overrunCrashKt: 40,
  serviceCeilingM: 6000,
  ceilingFadeM: 2000,
  elevatorMaxDeg: 20,
  elevatorSpeed: 6,
  // Cockpit panel: 'analog' (grey, round dials), 'darkAnalog' (Mirage), 'glass' (F-16 green MFDs),
  // 'colorGlass' (JF-17: colour PFD with horizon, engine page), 'vintage' (1965 jets).
  cockpitStyle: 'analog',
  gaugeVsiMaxFpm: 6000,
  gEffects: true,
  gEffectMinKt: 250,
  blackoutStartG: 7, // owner 2026-11-21: was 5/9 and -1.5/-4, came on too easily
  blackoutFullG: 11,
  redoutStartG: -2.5,
  redoutFullG: -5.5,
  // Instructor lines (owner 2026-11-20): 'full' coaching (trainer) or 'minimal'
  // (fighters: urgent lines only: stall, pull up, gear, SAM, hits, results).
  instructorLines: 'minimal',
  // Missions this jet flies (owner 2026-11-21): 'ferry', 'strike' (air to ground),
  // 'dogfight' (air to air). Cards for the others are shown greyed out.
  modes: ['ferry', 'strike', 'dogfight'],
  // Weapons
  strikeCapable: false,
  bombCount: 0,
  bombDrag: 0.0002,
  bombEjectMs: 2,
  blastRadiusM: 18,
  bombGuided: false,
  guidanceReachM: 250,
  guidanceAccel: 15,
  bombScatterMs: 0,
  weaponIsMissile: false,
  // Weight of the stores (owner 2026-11-21: loaded = heftier, lighter and more agile as
  // they go): each weapon weighs storeMassKg; fully loaded the pitch rate is down by
  // pitchLoss and drag up by dragAdd (both shrink with each weapon gone). The extra
  // mass also raises the stall speed a little (lift is sized for the empty jet).
  storeMassKg: 0,
  stores: { pitchLoss: 0.15, dragAdd: 0.12 },
  // Gun (air to ground): null = none. rps rounds/s, muzzleMs m/s, dragK air drag
  // (decel = dragK * v^2), spreadMrad dispersion, dmg per round (src/data/combat.js hp),
  // port = muzzle on the sprite (texture px), tracerEvery = one tracer in N rounds.
  gun: null,
  // Countermeasure cartridges, flares and chaff together (src/data/combat.js COUNTERMEASURES).
  countermeasures: 0,
  // Damage: hit points, and the hit circle (m) centred hitCenterUpM above the wheels.
  airframeHp: 100,
  hitRadiusM: 5,
  hitCenterUpM: 2.5,
  // Stores drawn under the jet: one per hardpoint, so at most hardpoints.length show
  // even when bombCount is larger (owner: 4 carried, 2 drawn).
  // Strike mission: first ground target this far (m) from the departure threshold.
  strikeAreaStartM: 6000, // owner 2026-11-21: 8000 too far (was 4500 before that: too soon)
  // Missile lock: only airborne with the gear up; the seeker needs lockS seconds on a
  // target between rangeMin and rangeMax ahead before it reads LOCKED.
  missile: { rangeMin: 500, rangeMax: 4000, lockS: 1.5, dropS: 0.35, burnS: 8, speed: 420, accel: 140, turnDeg: 35, loft: 0.25, loftMax: 250 },
  // Sprite: 1 texture px = 1/16 m (the art is drawn about 2x true size so it reads well).
  texM: 1 / 16,
  gearX: null, gearTopY: null, gearWheel: null,
  // Moving foreplane layer (J-10C canards): sprite, hinge (texture px), max deflection.
  canardSprite: null, canardHinge: null, canardMaxDeg: 15,
  sound: 'jet',
  // Smoky engine trail (renderer): kind 'smoke' grey / 'dark' black, puffs per frame and
  // chance each, size (m), life (s), alpha, grow, from this throttle, dryOnly = not in afterburner.
  engineSmoke: null,
  // Air-to-air missiles (owner 2026-11-21): type (AAMS in src/data/combat.js), how many,
  // and where they hang (texture px; default: the strike hardpoints). null = guns only.
  aam: null,
  // Display smoke (aerobatic trainer, owner 2026-11-21): Space switches it on and off in
  // ferry flights; each time it comes on it takes the next colour. null = none.
  smoke: null,
  // Gear layer drawn in front of the body while fully down (F-7PG: the main wheel
  // stands in front of the stores); behind it while moving, so it hides as it retracts.
  gearFrontWhenDown: false,
  // Era (owner 2026-11-22): 'modern' or '1965'; the start screen lists one era's aircraft.
  // 1965 jets get the film-grain look and the old analog panel (src/render, src/ui/cockpit.js).
  era: 'modern',
  // Gear in parts (1965 art, tools/make_1965_sprites.py): 'leg' layers rotate deg about their
  // hinge into the fuselage (drawn behind the body, so they disappear inside it); 'door'
  // layers fold flat to hingeY as the gear comes up (GEAR_PARTS in src/render/renderer.js).
  gearParts: null,
  // Unguided rockets in place of bombs (ROCKETS id in src/data/combat.js; bombCount = rockets).
  rocket: null,
};

// VIP flying jets (owner 2026-12-04): shared settings. Flown only in the VIP mission.
const VIP_COMMON = {
  ...COMMON,
  era: 'vip', modes: ['vip'], homeBase: 'nurkhan',
  gEffects: false, instructorLines: 'minimal',
  afterburnerN: 0, engineSpoolS: 5, idleBurnFraction: 0.15,
  // Soft wheel brakes and air brake: hard braking throws the passengers forward.
  brakeStrength: 0.5, airbrakeDrag: 0.6,
  // Flaps and gear add real drag, so the approach comes down without floating.
  flapDrag: [0, 0.2, 0.7], gearDrag: 0.3,
  maxGroundPitchDeg: 12, tailStrikeDeg: 14, gearTransitS: 4,
  perfectFpm: 150, goodFpm: 280, firmFpm: 450, hardFpm: 900,
  serviceCeilingM: 9000, gaugeVsiMaxFpm: 4000,
  // Camera: the big jets are framed a little wider (x the usual zoom).
  camZoom: 1,
  // Prop blur discs drawn over still props in the art (C-130): [{ c: [x, y], r }] texture px.
  propDiscs: null,
};

// Helicopters (owner 2026-12-10): their own section on the era page, flown with their own
// model (src/sim/heli.js): Up = rotor lift (let go: it sinks slowly), Left / Right = fly
// left / right, no Down key, no hover assist. Owner's art, rotors taken off by
// tools/make_heli_sprites.py and drawn turning by the game (rotor / tailRotor, texture px:
// hub, r, blades, chord = blade thickness, revS = turns a second, colours; droop = how far
// the blade tips sag with the rotor stopped). Rescue and attack missions come next.
const HELI_COMMON = {
  ...COMMON,
  era: 'heli', modes: ['ferry'], heli: true, sound: 'heli',
  retractableGear: false, gEffects: false, instructorLines: 'minimal',
  afterburnerN: 0, maxThrustN: 0, idleBurnFraction: 0.35, idleThrottle: 0.3,
  engineSpoolS: 4,          // engine start to full rotor speed (s) (owner 2026-12-12: was 8, too slow)
  collectiveS: 0.45,        // Up: lift from idle to full (and back when let go) (s)
  liftIdle: 0.72,           // lift with Up let go, share of the weight (it sinks)
  liftMax: 1.45,            // lift with Up held (it climbs)
  sinkMs: 4.5,              // the most it sinks with Up let go (m/s, ~890 ft/min)
  // Lean (owner 2026-12-10: big, but slow and smooth, never bouncy): the disc tilt with
  // Right held (maxTiltDeg) or Left held (backTiltDeg). The lean rate builds up at
  // tiltAccelDeg (deg/s per s) to at most tiltRateDeg (deg/s) and eases off as it arrives
  // (tiltEase, 1/s): no overshoot, pressing or letting go. flareGain: leaning back while
  // moving forward brakes this much harder. backDragMult: flying backwards drags this much
  // more (a slow crawl, ~25 kt at most).
  // Owner 2026-12-12: far more active (full lean ~0.9 s, was ~1.7 s), still never overshooting.
  maxTiltDeg: 35, backTiltDeg: 30, tiltRateDeg: 55, tiltAccelDeg: 140, tiltEase: 4.5,
  returnSlow: 0.7,          // keys let go: back to level a little slower (rate, accel and ease x this; ~1.3 s)
  flareGain: 1.4, backDragMult: 4,
  coastDrag: 0.06,          // keys let go, level: slows down by itself (per s)
  groundBrake: 0.35,        // on the wheels: braking, in g
  // On the wheels (owner 2026-12-12): it can't lean freely, it rocks on its wheels. Right lifts
  // the rear wheels and puts it on the front ones (up to rockFwdDeg), Left the other way
  // (rockBackDeg); the more the rotor carries (lift share from rockFrom to 1), the further.
  // It rocks at rockRateDeg (deg/s) and settles back onto all its wheels at settleRateDeg.
  // In the air it leans about its centre of mass (cg), not its wheels.
  rockFwdDeg: 5, rockBackDeg: 4, rockFrom: 0.5, rockRateDeg: 14, settleRateDeg: 30,
  // Touchdown: vertical speed grades (ft/min), and what wrecks it.
  perfectFpm: 120, goodFpm: 250, firmFpm: 450, hardFpm: 750,
  maxTouchKt: 30,           // rolling faster than this on touchdown: it tips over
  maxTouchDeg: 14,          // tilted more than this on touchdown: the rotor hits the ground
  stallKt: 60,              // crash severity scale only (no stall)
  serviceCeilingM: 4500, ceilingFadeM: 1500, gaugeVsiMaxFpm: 2000,
  camZoom: 1, cockpitStyle: 'analog',
  texM: HELI_SCALE / 32,     // m per texture px (owner 2026-12-12: smaller, HELI_SCALE)
  strikeCapable: false, nozzle: null, flameLength: 0, flameWidth: 0,
  kit: '',                  // aircraft card: what it carries
};

// Start-screen order (owner 2026-11-21): trainers (Mushshak, K-8), then F-7PG, Mirage V, JF-17, F-16A, F-16D, J-10C.
export const AIRCRAFT = [
  {
    ...COMMON,
    id: 'mushshak',
    modes: ['ferry'],
    name: 'Super Mushshak',
    role: 'Trainer',
    rank: 'AVN CDT', rankCall: 'Cadet', rankFull: 'Aviation Cadet', rankBadge: 'white', homeBase: 'risalpur',
    instructorLines: 'full',
    stats: { speed: 0.25, agility: 0.55, difficulty: 0.15 },
    massKg: 1100, maxThrustN: 8400, thrustZeroSpeedKt: 215, speedResponse: 1.4,
    engineSpoolS: 1.5, hasPropeller: true, sound: 'prop',
    fuelKg: 90, burnFullKgS: 0.25, idleBurnFraction: 0.15,
    dragCoef: 0.7, pitchRateDrag: 0.35,
    stallKt: 55, stallAoaDeg: 15, zeroAoaLift: 0.25, postStallLift: 0.45,
    flapLift: [0, 0.2, 0.45], flapDrag: [0, 0.25, 0.7], flapMoveS: 1.2,
    gearDrag: 0.25, pitchRateDeg: 25, pitchAccelDeg: 150, rotateKt: 60,
    rollingFriction: 0.03, brakeStrength: 0.9,
    perfectFpm: 150, goodFpm: 300, firmFpm: 500, hardFpm: 1000,
    bounceFromFpm: 500, bounceMinM: 0.3, bounceMaxM: 1.2, maxNoseDownTouchdownDeg: 2,
    overrunCrashKt: 30, maxSpeedKt: 160, serviceCeilingM: 3000, ceilingFadeM: 1000,
    gEffects: false, cockpitStyle: 'analog', gaugeVsiMaxFpm: 2000,
    sprite: 'super_mushshak_body', gearSprite: 'super_mushshak_gear', gearTravel: 26,
    propSprite: 'super_mushshak_prop', propCenter: [272, 57], propRadius: 34,
    pivot: [172, 105],
    lights: { navNear: [170, 38], navFar: [176, 34], tail: [5, 46], beacon: [14, 4], landing: [240, 82] },
  },
  {
    ...COMMON,
    id: 'k8',
    modes: ['ferry', 'display'], // display: Aerobatics: Sherdils (owner 2026-12-04)
    // Owner 2026-11-21: jet trainer at Risalpur, more powerful than the Mushshak, well
    // below the fighters; no afterburner; aerobatic display smoke on Space.
    name: 'K-8 Karakoram',
    role: 'Jet trainer',
    rank: 'AVN CDT', rankCall: 'Cadet', rankFull: 'Aviation Cadet', rankBadge: 'white', homeBase: 'risalpur',
    instructorLines: 'full',
    stats: { speed: 0.55, agility: 0.7, difficulty: 0.4 },
    // Small turbofan trainer: T/W about 0.43, top speed about 430 kt, stall about 95 kt.
    massKg: 3800, maxThrustN: 16000, engineSpoolS: 3,
    fuelKg: 450, burnFullKgS: 0.55, dragCoef: 0.31,
    stallKt: 95, rotateKt: 112, maxSpeedKt: 450, pitchRateDeg: 30, pitchAccelDeg: 240,
    cockpitStyle: 'analog', gaugeVsiMaxFpm: 6000,
    // Owner's art (tools/make_aircraft_sprites.py "k8"): gear layer, all-moving tailplane.
    sprite: 'k8_body', gearSprite: 'k8_gear', gearTravel: 30,
    elevatorSprite: 'k8_elevator', elevatorHinge: [24, 80],
    pivot: [143, 150], nozzle: [5, 93], flameLength: 0, flameWidth: 14,
    smoke: { colors: [[40, 170, 70], [245, 245, 245], [225, 50, 40], [50, 110, 230]], perS: 120, size: 3.2, life: 6, grow: 3.5, alpha: 0.9 },
    lights: { navNear: [150, 102], navFar: [158, 99], tail: [1, 80], beacon: [20, 7], landing: [290, 125] },
  },
  {
    ...COMMON,
    id: 'f7pg',
    modes: ['ferry', 'dogfight'],
    // Owner 2026-11-21: air superiority, air to air only (and ferry); light; thrust
    // below the JF-17, about the Mirage's; brittle in a fight (fewer hit points).
    airCombat: { maxThrustN: 46000, afterburnerN: 31000, pitchRateDeg: 32, pitchAccelDeg: 300, stallMarginDeg: 12 }, // T/W 1.03

    name: 'F-7PG Skybolt',
    role: 'Air superiority fighter',
    // Rank and home base: my picks (owner did not say). Real F-7PGs fly from Rafiqui,
    // not in the game yet, so Mushaf for now.
    rank: 'FLT LT', rankCall: 'Flight Lieutenant', rankFull: 'Flight Lieutenant', rankBadge: 'white', homeBase: 'mushaf',
    stats: { speed: 0.88, agility: 0.85, difficulty: 0.75 },
    // MiG-21 family: small and light, a delta with a high landing speed.
    massKg: 7600, maxThrustN: 44000, afterburnerN: 30000,
    fuelKg: 900, burnFullKgS: 2.4, dragCoef: 0.93,
    stallKt: 136, rotateKt: 158, maxSpeedKt: 900, cockpitStyle: 'darkAnalog',
    airframeHp: 65, hitRadiusM: 4.6, hitCenterUpM: 2.2,
    // Owner's art (tools/make_aircraft_sprites.py "f7pg"): gear layer, all-moving tailplane.
    sprite: 'f7pg_body', gearTravel: 31, gearFrontWhenDown: true,
    // Gear legs rotate up (owner 2026-11-22; tools/split_modern_gear.py).
    gearParts: [
      { sprite: 'f7pg_gear_main', kind: 'leg', hinge: [184.0, 91.0], deg: -90 },
      { sprite: 'f7pg_gear_nose', kind: 'leg', hinge: [335.0, 87.0], deg: 90 },
    ],
    elevatorSprite: 'f7pg_elevator', elevatorHinge: [67, 75],
    pivot: [185, 122], nozzle: [43, 76], flameLength: 220, flameWidth: 24,
    strikeCapable: false,
    aam: { type: 'aim9', count: 2, points: [[170, 97], [205, 99]] },
    gun: { name: '2 x TYPE 30-1 30MM', rps: 40, muzzleMs: 780, dragK: 0.0003, spreadMrad: 5, dmg: 7, rounds: 200, port: [310, 89], tracerEvery: 4 },
    countermeasures: 16,
    lights: { navNear: [100, 90], navFar: [110, 88], tail: [41, 53], beacon: [172, 45], landing: [331, 95] },
  },
  {
    ...COMMON,
    id: 'mirage5',
    modes: ['ferry', 'strike', 'dogfight'], // air to air again (owner 2026-11-21)
    engineSmoke: { kind: 'smoke', perFrame: 1, chance: 0.6, size: 1.6, life: 1.6, alpha: 0.18, grow: 3, minThrottle: 0.5, dryOnly: true },
    // Air to air only (owner 2026-11-21): power (thrust/weight) Mirage < JF-17 < F-16A <
    // F-16D = J-10C; J-10C and F-16s lightest and most agile, JF-17 a bit less, Mirage sluggish.
    airCombat: { maxThrustN: 60000, afterburnerN: 38000, pitchRateDeg: 23, pitchAccelDeg: 160 }, // T/W 1.00

    name: 'Mirage V',
    role: 'Strike fighter',
    rank: 'FLT LT', rankCall: 'Flight Lieutenant', rankFull: 'Flight Lieutenant', rankBadge: 'white', homeBase: 'masroor',
    stats: { speed: 0.85, agility: 0.6, difficulty: 0.8 },
    massKg: 10000, maxThrustN: 58000, afterburnerN: 34000,
    fuelKg: 1000, burnFullKgS: 2.6, dragCoef: 1.15,
    stallKt: 140, rotateKt: 160, maxSpeedKt: 900, cockpitStyle: 'darkAnalog',
    sprite: 'mirage5_body', gearTravel: 48,
    // Gear legs rotate up, the nose door folds shut (owner 2026-11-22; tools/split_modern_gear.py).
    gearParts: [
      { sprite: 'mirage5_gear_main', kind: 'leg', hinge: [169.3, 126.0], deg: -90 },
      { sprite: 'mirage5_gear_nose', kind: 'leg', hinge: [325.1, 101.0], deg: -90 },
      { sprite: 'mirage5_door_0', kind: 'door', hingeY: 111 },
    ],
    pivot: [170, 159], nozzle: [16, 89], flameLength: 190, flameWidth: 26,
    strikeCapable: true, bombCount: 4, hardpoints: [[150, 140], [205, 140]],
    weaponSprite: 'mk82_body', weaponName: 'MK 82', weaponLabel: 'Unguided bomb', storeMassKg: 240,
    bombScatterMs: 2.5, blastRadiusM: 26,
    aam: { type: 'aim9', count: 2 },
    gun: { name: '2 x DEFA 552 30MM', rps: 40, muzzleMs: 815, dragK: 0.0003, spreadMrad: 5, dmg: 7, rounds: 250, port: [300, 118], tracerEvery: 4 },
    countermeasures: 16,
    lights: { navNear: [100, 108], navFar: [110, 105], tail: [16, 64], beacon: [6, 3], landing: [328, 131] },
  },
  {
    ...COMMON,
    id: 'jf17',
    // RD-93: famously smoky (owner 2026-11-21): a thin black trail, noticeable, not heavy.
    // JF-17 (owner 2026-11-21): faint, thick at the nozzle and thinning out behind (grow < 1 shrinks).
    engineSmoke: { kind: 'dark', perFrame: 3, chance: 1, size: 3, life: 1.8, alpha: 0.14, grow: 0.55, minThrottle: 0.3, dryOnly: false },
    airCombat: { maxThrustN: 68000, afterburnerN: 45400, pitchRateDeg: 30, pitchAccelDeg: 280 }, // T/W 1.07

    name: 'JF-17 Thunder',
    role: 'Multirole fighter',
    rank: 'SQN LDR', rankCall: 'Squadron Leader', rankFull: 'Squadron Leader', rankBadge: 'blue', homeBase: 'masroor',
    stats: { speed: 0.92, agility: 0.8, difficulty: 0.72 },
    // Between the Mirage V and the F-16 (owner): better thrust-to-weight and lower
    // stall/rotate speeds than the Mirage, less thrust than the F-16.
    massKg: 10800, maxThrustN: 66000, afterburnerN: 43000,
    fuelKg: 1100, burnFullKgS: 2.8, dragCoef: 1.3,
    stallKt: 132, rotateKt: 152, maxSpeedKt: 900, cockpitStyle: 'glass',
    // Owner's art (tools/make_aircraft_sprites.py "jf17"): gear layer, all-moving tailplane.
    sprite: 'jf17_body', gearTravel: 29,
    // Gear legs rotate up (owner 2026-11-22; tools/split_modern_gear.py).
    gearParts: [
      { sprite: 'jf17_gear_main', kind: 'leg', hinge: [158.7, 133.0], deg: -90 },
      { sprite: 'jf17_gear_nose', kind: 'leg', hinge: [326.3, 128.0], deg: 90 },
    ],
    elevatorSprite: 'jf17_elevator', elevatorHinge: [55, 124],
    pivot: [160, 170], nozzle: [7, 107], flameLength: 250, flameWidth: 28,
    // Ra'ad (Hatf-VIII) air-launched cruise missile (owner, 2026-11-19): drops clear,
    // turbojet starts, cruises low and level, dives onto the target. Long range, so
    // the targets start further out. Two carried (near and far wing).
    strikeCapable: true, bombCount: 2, hardpoints: [[236, 132], [244, 136]],
    weaponSprite: 'raad_body', weaponName: "RA'AD", weaponLabel: 'Cruise missile', storeMassKg: 550,
    weaponIsMissile: true, bombGuided: true,
    strikeAreaStartM: 11000, // owner 2026-11-21: 15000 too far
    aam: { type: 'pl15', count: 2 },
    gun: { name: 'GSH-23 23MM', rps: 55, muzzleMs: 715, dragK: 0.0004, spreadMrad: 5, dmg: 4, rounds: 220, port: [318, 128], tracerEvery: 4 },
    countermeasures: 24,
    missile: { rangeMin: 1500, rangeMax: 8000, lockS: 2, dropS: 0.9, burnS: 60, speed: 240, accel: 50, turnDeg: 18,
      loft: 0, loftMax: 0, cruiseAltM: 60, diveM: 900, flame: 0.4, trail: 0.25 },
    cockpit: [330, 82], refuel: { kind: 'probe', point: [385, 80] }, // scramble: ladder, probe (beside the canopy)
    lights: { navNear: [110, 118], navFar: [120, 115], tail: [20, 75], beacon: [41, 3], landing: [328, 143] },
    // Paint schemes (owner 2026-12-04): only the look changes, everything else is this jet.
    // Each skin's look replaces the sprite fields (texture px of its own art). Art:
    // tools/make_aircraft_sprites.py "jf17_grey" (+ tools/split_modern_gear.py).
    skins: [
      { id: 'standard', name: 'Air Tattoo Special 2025' },
      { id: 'grey', name: 'Haiders grey',
        look: {
          sprite: 'jf17_grey_body', gearTravel: 34,
          gearParts: [
            { sprite: 'jf17_grey_gear_main', kind: 'leg', hinge: [171.1, 135.0], deg: -90 },
            { sprite: 'jf17_grey_gear_nose', kind: 'leg', hinge: [319.4, 121.0], deg: -90 },
          ],
          elevatorSprite: 'jf17_grey_elevator', elevatorHinge: [59, 123],
          pivot: [171, 167], nozzle: [4, 105],
          cockpit: [325, 80], refuel: { kind: 'probe', point: [380, 79] },
          hardpoints: [[178, 134], [189, 136]],
          gunPort: [300, 129],
          lights: { navNear: [167, 110], navFar: [178, 108], tail: [28, 74], beacon: [39, 4], landing: [321, 136] },
        } },
    ],
  },
  {
    ...COMMON,
    id: 'f16a',
    airCombat: { maxThrustN: 76000, afterburnerN: 56000, pitchRateDeg: 35, pitchAccelDeg: 360, stallMarginDeg: 11 }, // T/W 1.12

    name: 'F-16A Fighting Falcon',
    role: 'Multirole fighter',
    rank: 'SQN LDR', rankCall: 'Squadron Leader', rankFull: 'Squadron Leader', rankBadge: 'blue', homeBase: 'mushaf',
    stats: { speed: 1, agility: 0.9, difficulty: 0.7 },
    massKg: 12000, maxThrustN: 76000, afterburnerN: 53000,
    fuelKg: 1200, burnFullKgS: 3, dragCoef: 1.42,
    stallKt: 125, rotateKt: 145, maxSpeedKt: 900, cockpitStyle: 'glass',
    sprite: 'f16a_body', elevatorSprite: 'f16a_elevator', elevatorHinge: [55, 114],
    // Owner 2026-11-21: main wheels a little further back, gear a little shorter (like the F-16D).
    gearX: [196, 292], gearTopY: [148, 147], gearWheel: [20, 16], gearDeg: [-90, 90], gearHingeLift: 3, // legs rotate up (owner 2026-11-22)
    pivot: [196, 179], nozzle: [7, 102], flameLength: 320, flameWidth: 30,
    strikeCapable: true, bombCount: 4, hardpoints: [[182, 152], [226, 154]],
    weaponSprite: 'gbu12_body', weaponName: 'GBU-12 PAVEWAY II', weaponLabel: 'Laser guided bomb', storeMassKg: 230,
    bombGuided: true,
    aam: { type: 'aim120', count: 4 },
    gun: { name: 'M61A1 20MM', rps: 100, muzzleMs: 1050, dragK: 0.00036, spreadMrad: 4, dmg: 3, rounds: 510, port: [312, 95], tracerEvery: 5 },
    countermeasures: 30,
    // Scramble (owner 2026-12-04): ladder at the cockpit; the tanker's boom plugs into the
    // receptacle on top of the fuselage behind the canopy (texture px).
    cockpit: [325, 82], refuel: { kind: 'boom', point: [245, 76] },
    lights: { navNear: [118, 110], navFar: [128, 107], tail: [23, 72], beacon: [16, 4], landing: [298, 164] },
  },
  {
    ...COMMON,
    id: 'f16d',
    airCombat: { maxThrustN: 80000, afterburnerN: 60400, pitchRateDeg: 35, pitchAccelDeg: 360, stallMarginDeg: 11 }, // T/W 1.19

    name: 'F-16D Fighting Falcon',
    role: 'Multirole fighter',
    rank: 'WG CDR', rankCall: 'Wing Commander', rankFull: 'Wing Commander', rankBadge: 'red', homeBase: 'shahbaz',
    stats: { speed: 1, agility: 0.9, difficulty: 0.7 },
    massKg: 12000, maxThrustN: 76000, afterburnerN: 53000,
    fuelKg: 1200, burnFullKgS: 3, dragCoef: 1.42,
    stallKt: 125, rotateKt: 145, maxSpeedKt: 900, cockpitStyle: 'colorGlass',
    sprite: 'f16_body', elevatorSprite: 'f16_elevator', elevatorHinge: [58, 113],
    gearTravel: 33,
    // Gear legs rotate up (owner 2026-11-22; tools/split_modern_gear.py).
    gearParts: [
      { sprite: 'f16_gear_main', kind: 'leg', hinge: [176.0, 133.0], deg: 90 },
      { sprite: 'f16_gear_nose', kind: 'leg', hinge: [290.0, 148.0], deg: 90 },
    ],
    pivot: [169, 175], nozzle: [6, 101], flameLength: 320, flameWidth: 30,
    strikeCapable: true, bombCount: 4, hardpoints: [[192, 128], [206, 134]],
    weaponSprite: 'agm88_body', weaponName: 'AGM-88 HARM', weaponLabel: 'Air to ground missile', storeMassKg: 360,
    weaponIsMissile: true, bombGuided: true,
    // Targets further out than for bombs, so the HARM locks well after take-off.
    strikeAreaStartM: 9000, // owner 2026-11-21: 12000 too far
    aam: { type: 'aim120', count: 4 },
    gun: { name: 'M61A1 20MM', rps: 100, muzzleMs: 1050, dragK: 0.00036, spreadMrad: 4, dmg: 3, rounds: 510, port: [300, 100], tracerEvery: 5 },
    countermeasures: 30,
    cockpit: [330, 84], refuel: { kind: 'boom', point: [235, 78] }, // scramble: ladder, boom receptacle
    lights: { navNear: [118, 110], navFar: [128, 107], tail: [10, 72], beacon: [16, 4], landing: [291, 153] },
  },
  {
    ...COMMON,
    id: 'j10c',
    modes: ['ferry', 'dogfight'],
    airCombat: { maxThrustN: 84000, afterburnerN: 62250, pitchRateDeg: 35, pitchAccelDeg: 360, stallMarginDeg: 11 }, // T/W 1.19 (= F-16D)

    name: 'J-10C Vigorous Dragon',
    role: 'Air superiority fighter', // owner 2026-11-21
    // Rank: my pick (owner did not say). Home: Kamra (owner 2026-11-21).
    rank: 'WG CDR', rankCall: 'Wing Commander', rankFull: 'Wing Commander', rankBadge: 'red', homeBase: 'kamra',
    stats: { speed: 1, agility: 0.95, difficulty: 0.7 },
    // Delta-canard, AL-31-class engine: F-16-like thrust, a little heavier, lower stall.
    massKg: 12500, maxThrustN: 78000, afterburnerN: 58000,
    fuelKg: 1250, burnFullKgS: 3, dragCoef: 1.4,
    stallKt: 120, rotateKt: 142, maxSpeedKt: 900, cockpitStyle: 'colorGlass',
    // Owner's art (tools/make_aircraft_sprites.py "j10c"): gear up in the art, drawn in
    // code; the canards are their own layer and move with the stick (canardMaxDeg).
    sprite: 'j10c_body', canardSprite: 'j10c_canard', canardHinge: [290, 106], canardMaxDeg: 18,
    gearX: [206, 340], gearTopY: [136, 130], gearWheel: [20, 16], gearDeg: [-90, 90], // legs rotate up (owner 2026-11-22)
    pivot: [206, 178], nozzle: [8, 114], flameLength: 320, flameWidth: 30,
    // Air to ground: not yet (owner to pick its weapon). The PL-15 under the wing is part of the art.
    strikeCapable: false,
    aam: { type: 'pl15', count: 4, points: [[222, 134], [250, 137]] },
    gun: { name: 'GSH-23 23MM', rps: 55, muzzleMs: 715, dragK: 0.0004, spreadMrad: 5, dmg: 4, rounds: 200, port: [330, 122], tracerEvery: 4 },
    countermeasures: 30,
    cockpit: [340, 86], refuel: { kind: 'probe', point: [418, 88] }, // scramble: ladder, probe tip
    lights: { navNear: [85, 125], navFar: [95, 122], tail: [21, 81], beacon: [24, 2], landing: [340, 135] },
    // Paint schemes (owner 2026-12-04): only the look changes (see the JF-17). The camo art
    // has its gear down: legs cut from it fold up (no code-drawn gear: gearX cleared).
    skins: [
      { id: 'standard', name: 'Standard grey' },
      { id: 'camo', name: 'Camouflage',
        look: {
          sprite: 'j10c_camo_body', canardSprite: 'j10c_camo_canard', canardHinge: [298, 96],
          gearX: null, gearTopY: null, gearWheel: null, gearDeg: null, gearTravel: 36,
          gearParts: [
            { sprite: 'j10c_camo_gear_main', kind: 'leg', hinge: [175.1, 130.0], deg: -90 },
            { sprite: 'j10c_camo_gear_nose', kind: 'leg', hinge: [316.1, 125.0], deg: 90 },
          ],
          pivot: [175, 168], nozzle: [20, 102],
          cockpit: [340, 80], refuel: { kind: 'probe', point: [420, 72] },
          aamPoints: [[136, 136], [161, 135]],
          gunPort: [301, 124],
          lights: { navNear: [161, 119], navFar: [170, 116], tail: [15, 76], beacon: [21, 2], landing: [319, 136] },
        } },
    ],
  },

  // ---------------- Fifth generation (owner 2026-12-10) ----------------
  // The J-35 and the KAAN, rumoured to be joining the PAF: air to air only, the best
  // performers in the game (faster, quicker to accelerate, tighter turning than every other
  // jet). Measured headless at 5000 m, 2026-12-10: top speed / 150-450 kt / degrees turned in
  // a 3 s pull from 400 kt: F-16D 488 kt 10.8 s 71, J-10C 767 9.6 75, JF-17 809 11.9 85,
  // J-35 887 8.1 98, KAAN 1042 7.6 116. Locked at first (unlock: any of these done; src/ui/screens.js
  // isUnlocked): the KAAN by finishing the tutorial or a Scramble, the J-35 by a Scramble.
  // Their cards carry a BONUS tag. Owner's art, tools/make_5thgen_sprites.py (gear legs
  // fold up, moving tailplane); missiles from internal bays. Ranks, homes: my picks.
  {
    ...COMMON,
    id: 'j35',
    modes: ['dogfight'],
    unlock: { by: ['scramble'], note: 'Complete a Scramble mission to unlock' },
    name: 'J-35',
    role: 'Stealth fighter',
    rank: 'WG CDR', rankCall: 'Wing Commander', rankFull: 'Wing Commander', rankBadge: 'red', homeBase: 'kamra',
    stats: { speed: 1, agility: 1, difficulty: 0.6 },
    // T/W 1.25 (F-16D 1.19), lower drag, the quickest pitch rate.
    massKg: 13000, maxThrustN: 90000, afterburnerN: 70000,
    fuelKg: 1400, burnFullKgS: 3.2, dragCoef: 1.25,
    stallKt: 115, rotateKt: 138, maxSpeedKt: 1000, cockpitStyle: 'colorGlass',
    pitchRateDeg: 41, pitchAccelDeg: 430, stallMarginDeg: 13,
    airCombat: { maxThrustN: 90000, afterburnerN: 70000, pitchRateDeg: 41, pitchAccelDeg: 430, stallMarginDeg: 13 },
    hitRadiusM: 5.5,
    sprite: 'j35_body', elevatorSprite: 'j35_elevator', elevatorHinge: [69.5, 90.1], elevatorMaxDeg: 14,
    gearTravel: 36,
    // Folds measured so each leg ends inside the body (owner 2026-12-10: the legs stopped
    // below the belly, then vanished): both swing forward and rise by lift px.
    gearParts: [
      { sprite: 'j35_gear_main', kind: 'leg', hinge: [200.8, 118.5], deg: -95, lift: 10 },
      { sprite: 'j35_gear_nose', kind: 'leg', hinge: [346.3, 118.5], deg: -95, lift: 4 },
    ],
    pivot: [202, 155], nozzle: [35, 92], flameLength: 320, flameWidth: 30,
    strikeCapable: false,
    aam: { type: 'pl15', count: 6, points: [[268, 116], [290, 116]] },
    gun: { name: 'GSH-30 30MM', rps: 50, muzzleMs: 870, dragK: 0.0004, spreadMrad: 4, dmg: 6, rounds: 180, port: [438, 84], tracerEvery: 4 },
    countermeasures: 36,
    cockpit: [410, 56], refuel: { kind: 'probe', point: [440, 50] },
    lights: { navNear: [290, 99], navFar: [300, 96], tail: [1, 92], beacon: [77, 1], landing: [371, 127] },
  },
  {
    ...COMMON,
    id: 'kaan',
    modes: ['dogfight'],
    unlock: { by: ['tutorial', 'scramble'], note: 'Finish the tutorial or a Scramble to unlock' },
    name: 'TAI KAAN',
    role: 'Stealth fighter',
    rank: 'WG CDR', rankCall: 'Wing Commander', rankFull: 'Wing Commander', rankBadge: 'red', homeBase: 'mushaf',
    stats: { speed: 1, agility: 1, difficulty: 0.6 },
    // T/W 1.27: the fastest and the tightest turning of all.
    massKg: 14500, maxThrustN: 100000, afterburnerN: 80000,
    fuelKg: 1500, burnFullKgS: 3.4, dragCoef: 1.3,
    stallKt: 118, rotateKt: 140, maxSpeedKt: 1050, cockpitStyle: 'colorGlass',
    pitchRateDeg: 39, pitchAccelDeg: 410, stallMarginDeg: 13,
    airCombat: { maxThrustN: 100000, afterburnerN: 80000, pitchRateDeg: 39, pitchAccelDeg: 410, stallMarginDeg: 13 },
    hitRadiusM: 6,
    sprite: 'kaan_body', elevatorSprite: 'kaan_elevator', elevatorHinge: [88.1, 104.8], elevatorMaxDeg: 14,
    gearTravel: 43,
    gearParts: [ // folds measured to end inside the body (see the J-35)
      { sprite: 'kaan_gear_main', kind: 'leg', hinge: [239.0, 139.2], deg: -95, lift: 12 },
      { sprite: 'kaan_gear_nose', kind: 'leg', hinge: [434.5, 137.5], deg: -95, lift: 12 },
    ],
    pivot: [239, 182], nozzle: [39, 107], flameLength: 340, flameWidth: 32,
    strikeCapable: false,
    aam: { type: 'gokdogan', count: 6, points: [[323, 137], [345, 137]] },
    gun: { name: 'M61A1 20MM', rps: 100, muzzleMs: 1050, dragK: 0.00036, spreadMrad: 4, dmg: 3, rounds: 500, port: [541, 107], tracerEvery: 5 },
    countermeasures: 36,
    cockpit: [507, 82], refuel: { kind: 'boom', point: [420, 80] },
    lights: { navNear: [340, 120], navFar: [350, 117], tail: [1, 110], beacon: [55, 1], landing: [465, 149] },
  },

  // ---------------- 1965 war (owner 2026-11-22) ----------------
  // Old jets: slower and weaker than the modern ones but not sluggish. Top speed comes from
  // thrust against drag (drag = dragCoef x v^2): F-86 ~420 kt dry, no afterburner, the
  // slowest to accelerate of the fighters but nimble; F-6 quicker, with afterburner;
  // F-104 the fastest with the most afterburner (supersonic), long, not very agile, high
  // landing speed; B-57 bomber, slowest and most sluggish, 6 bombs. Owner's art,
  // tools/make_1965_sprites.py (gear legs rotate up, doors close). Ranks and home bases:
  // my picks (the owner chose 1965 base names; the Kamra airfield is Peshawar in 1965).
  {
    ...COMMON,
    // T-33 Shooting Star (owner 2026-12-04): the 1965 jet trainer, ferry only, numbers close
    // to the K-8 (a little heavier and slower, older engine slower to spool). Owner's art,
    // tools/make_1965_sprites.py "t33": gear legs rotate up, moving tailplane. Rank and home
    // base follow the trainers (AVN CDT, Risalpur).
    id: 't33', era: '1965', cockpitStyle: 'vintage', gaugeVsiMaxFpm: 6000,
    modes: ['ferry'],
    name: 'T-33 Shooting Star',
    role: 'Jet trainer',
    rank: 'AVN CDT', rankCall: 'Cadet', rankFull: 'Aviation Cadet', rankBadge: 'white', homeBase: 'risalpur',
    instructorLines: 'full',
    stats: { speed: 0.42, agility: 0.6, difficulty: 0.4 },
    // T/W about 0.41, top speed about 420 kt level, stall about 100 kt.
    massKg: 5200, maxThrustN: 21000, afterburnerN: 0, engineSpoolS: 4.5,
    fuelKg: 650, burnFullKgS: 0.75, dragCoef: 0.45,
    stallKt: 100, rotateKt: 118, maxSpeedKt: 480, pitchRateDeg: 28, pitchAccelDeg: 220,
    engineSmoke: { kind: 'smoke', perFrame: 1, chance: 0.4, size: 1.3, life: 1.4, alpha: 0.12, grow: 3, minThrottle: 0.5, dryOnly: true },
    airframeHp: 80, hitRadiusM: 4.5, hitCenterUpM: 3,
    elevatorSprite: 't33_elevator', elevatorHinge: [32.7, 63.5], elevatorMaxDeg: 15,
    sprite: 't33_body', gearTravel: 30,
    gearParts: [
      { sprite: 't33_gear_nose', kind: 'leg', hinge: [298.0, 83.8], deg: 95 },
      { sprite: 't33_gear_main', kind: 'leg', hinge: [158.2, 89.8], deg: -90 },
    ],
    pivot: [158, 127], nozzle: [2, 72], flameLength: 0, flameWidth: 14,
    lights: { navNear: [199, 86], navFar: [218, 100], tail: [2, 69], beacon: [21, 4], landing: [340, 80] },
  },
  {
    ...COMMON,
    id: 'f86', era: '1965', cockpitStyle: 'vintage', gaugeVsiMaxFpm: 6000,
    name: 'F-86F Sabre',
    role: 'Day fighter',
    rank: 'FLT LT', rankCall: 'Flight Lieutenant', rankFull: 'Flight Lieutenant', rankBadge: 'white', homeBase: 'mushaf',
    stats: { speed: 0.45, agility: 0.8, difficulty: 0.45 },
    massKg: 7000, maxThrustN: 37000, afterburnerN: 0,
    fuelKg: 900, burnFullKgS: 1.8, dragCoef: 0.78,
    stallKt: 112, rotateKt: 128, maxSpeedKt: 600, pitchRateDeg: 31, pitchAccelDeg: 290,
    engineSpoolS: 5,
    engineSmoke: { kind: 'smoke', perFrame: 1, chance: 0.5, size: 1.5, life: 1.6, alpha: 0.14, grow: 3, minThrottle: 0.5, dryOnly: true },
    airframeHp: 85, hitRadiusM: 4.5, hitCenterUpM: 3.4,
    elevatorSprite: 'f86_elevator', elevatorHinge: [38.8, 61.3], elevatorMaxDeg: 12, // moving tailplane (owner 2026-11-22)
    sprite: 'f86_body', gearTravel: 30,
    gearParts: [
      { sprite: 'f86_gear_nose', kind: 'leg', hinge: [327.4, 83.8], deg: 95 },
      { sprite: 'f86_door_nose', kind: 'door', hingeY: 95.3 },
      { sprite: 'f86_gear_main', kind: 'leg', hinge: [185.4, 83.8], deg: -90 },
    ],
    pivot: [180, 125], nozzle: [38, 77], flameLength: 120, flameWidth: 20,
    // Rockets, not bombs (owner 2026-12-04): 32 x 5 in HVAR (ROCKETS in src/data/combat.js).
    strikeCapable: true, rocket: 'hvar', bombCount: 32, hardpoints: [[160, 100], [200, 100]],
    weaponSprite: null, weaponName: '5 IN HVAR', weaponLabel: 'Unguided rocket', storeMassKg: 30,
    aam: { type: 'aim9b', count: 2, points: [[165, 96], [200, 96]] },
    gun: { name: '6 x M3 .50 CAL', rps: 66, muzzleMs: 880, dragK: 0.0004, spreadMrad: 6, dmg: 2.2, rounds: 540, port: [318, 72], tracerEvery: 5 },
    countermeasures: 12,
    lights: { navNear: [152, 92], navFar: [162, 89], tail: [10, 62], beacon: [26, 4], landing: [330, 100] },
  },
  {
    ...COMMON,
    id: 'f6', era: '1965', cockpitStyle: 'vintage', gaugeVsiMaxFpm: 6000,
    name: 'F-6 Farmer',
    role: 'Fighter',
    rank: 'FLT LT', rankCall: 'Flight Lieutenant', rankFull: 'Flight Lieutenant', rankBadge: 'white', homeBase: 'masroor',
    stats: { speed: 0.65, agility: 0.7, difficulty: 0.6 },
    massKg: 7500, maxThrustN: 42000, afterburnerN: 18000, ramGain: 1.1,
    fuelKg: 900, burnFullKgS: 2.4, dragCoef: 0.85,
    stallKt: 135, rotateKt: 155, maxSpeedKt: 780, pitchRateDeg: 29, pitchAccelDeg: 270,
    engineSpoolS: 4.5,
    airframeHp: 75, hitRadiusM: 4.8, hitCenterUpM: 3.2,
    elevatorSprite: 'f6_elevator', elevatorHinge: [60.1, 63.3], elevatorMaxDeg: 12, // moving tailplane (owner 2026-11-22)
    sprite: 'f6_body', gearTravel: 28,
    gearParts: [
      { sprite: 'f6_gear_nose', kind: 'leg', hinge: [317.5, 85.3], deg: 95 },
      { sprite: 'f6_door_nose', kind: 'door', hingeY: 94.1 },
      { sprite: 'f6_gear_main', kind: 'leg', hinge: [175.2, 94.1], deg: -85 },
    ],
    pivot: [174, 122], nozzle: [28, 70], flameLength: 200, flameWidth: 24,
    // Rockets, not bombs (owner 2026-12-04): 32 x S-5 57 mm.
    strikeCapable: true, rocket: 's5', bombCount: 32, hardpoints: [[150, 100], [205, 100]],
    weaponSprite: null, weaponName: 'S-5 57 MM', weaponLabel: 'Unguided rocket', storeMassKg: 12,
    gun: { name: '3 x NR-30 30MM', rps: 36, muzzleMs: 780, dragK: 0.0003, spreadMrad: 5, dmg: 7, rounds: 210, port: [300, 78], tracerEvery: 4 },
    countermeasures: 12,
    lights: { navNear: [140, 86], navFar: [150, 83], tail: [8, 64], beacon: [12, 4], landing: [330, 100] },
  },
  {
    ...COMMON,
    id: 'f104', era: '1965', cockpitStyle: 'vintage', gaugeVsiMaxFpm: 6000,
    name: 'F-104A Starfighter',
    role: 'Interceptor',
    rank: 'SQN LDR', rankCall: 'Squadron Leader', rankFull: 'Squadron Leader', rankBadge: 'blue', homeBase: 'mushaf',
    stats: { speed: 0.95, agility: 0.45, difficulty: 0.8 },
    massKg: 9500, maxThrustN: 46000, afterburnerN: 38000, ramGain: 0.75,
    fuelKg: 1000, burnFullKgS: 2.6, dragCoef: 0.84,
    stallKt: 165, rotateKt: 185, tailStrikeDeg: 10, // long jet: tail strikes come easily (owner 2026-11-22; others 15). Approach is ~8 deg nose up, so flare gently
    maxSpeedKt: 1150, pitchRateDeg: 22, pitchAccelDeg: 200,
    airframeHp: 80, hitRadiusM: 5.5, hitCenterUpM: 4.3,
    elevatorSprite: 'f104_elevator', elevatorHinge: [40.5, 10.3], elevatorMaxDeg: 12, // moving tailplane (owner 2026-11-22)
    sprite: 'f104_body', gearTravel: 39, // sprite made longer (owner 2026-11-22): display width 128 -> 140
    gearParts: [
      { sprite: 'f104_gear_nose', kind: 'leg', hinge: [356.2, 116.7], deg: -95 },
      { sprite: 'f104_gear_main', kind: 'leg', hinge: [212.1, 109.8], deg: -90 },
    ],
    pivot: [209, 161], nozzle: [32, 93], flameLength: 360, flameWidth: 30,
    // Rockets, not bombs (owner 2026-12-04): 25 x 2.75 in FFAR (fewer than the F-86 and F-6).
    strikeCapable: true, rocket: 'ffar', bombCount: 25, hardpoints: [[191, 123], [263, 125]],
    weaponSprite: null, weaponName: '2.75 IN FFAR', weaponLabel: 'Unguided rocket', storeMassKg: 14,
    aam: { type: 'aim9b', count: 2, points: [[164, 109], [180, 109]] },
    gun: { name: 'M61 VULCAN 20MM', rps: 100, muzzleMs: 1030, dragK: 0.00036, spreadMrad: 4, dmg: 3, rounds: 420, port: [350, 109], tracerEvery: 5 },
    countermeasures: 12,
    lights: { navNear: [164, 109], navFar: [175, 106], tail: [22, 85], beacon: [35, 3], landing: [361, 133] },
  },
  {
    ...COMMON,
    id: 'b57', era: '1965', cockpitStyle: 'vintage', gaugeVsiMaxFpm: 6000,
    modes: ['ferry', 'strike'], // bomber: bombs only (owner)
    name: 'B-57B Canberra',
    role: 'Bomber',
    rank: 'SQN LDR', rankCall: 'Squadron Leader', rankFull: 'Squadron Leader', rankBadge: 'blue', homeBase: 'kamra',
    stats: { speed: 0.38, agility: 0.4, difficulty: 0.5 },
    massKg: 20000, maxThrustN: 64000, afterburnerN: 0,
    fuelKg: 2000, burnFullKgS: 3.5, dragCoef: 1.35,
    stallKt: 108, rotateKt: 125, maxSpeedKt: 500, pitchRateDeg: 22, pitchAccelDeg: 180,
    engineSpoolS: 4.5,
    engineSmoke: { kind: 'smoke', perFrame: 1, chance: 0.5, size: 1.8, life: 1.8, alpha: 0.14, grow: 3, minThrottle: 0.5, dryOnly: true },
    airframeHp: 150, hitRadiusM: 7, hitCenterUpM: 4.8,
    sprite: 'b57_body', gearTravel: 38,
    gearParts: [
      { sprite: 'b57_door_nose', kind: 'door', hingeY: 135.4 },
      { sprite: 'b57_gear_nose', kind: 'leg', hinge: [446.9, 127.3], deg: 95 },
      { sprite: 'b57_gear_main', kind: 'leg', hinge: [304.8, 116.2], deg: -90 },
    ],
    pivot: [304, 172], nozzle: [200, 106], flameLength: 120, flameWidth: 24,
    strikeCapable: true, bombCount: 6, hardpoints: [[255, 128], [345, 128]],
    weaponSprite: 'mk82_body', weaponName: '500 LB BOMB', weaponLabel: 'Unguided bomb', storeMassKg: 230,
    stores: { pitchLoss: 0.25, dragAdd: 0.15 },
    bombScatterMs: 2.5, blastRadiusM: 26,
    gun: null,
    countermeasures: 12,
    lights: { navNear: [150, 112], navFar: [165, 108], tail: [6, 66], beacon: [30, 4], landing: [530, 130] },
  },
  // --- VIP flying (owner 2026-12-04): the VIP mission's own aircraft, flown from Nur Khan
  // (src/data/vip.js). era 'vip': listed only for that mission, never in free flight.
  // Owner's art (tools/make_vip_sprites.py): moving tailplane, gear legs that fold (the
  // C-130's wheels slide up into their pods). Slow, gentle pitch (smooth is the point),
  // soft brakes and air brake (no lurching), no G effects. Ranks: my picks.
  {
    ...VIP_COMMON,
    id: 'phenom',
    name: 'Phenom 100',
    role: 'Light VIP jet',
    rank: 'FLT LT', rankCall: 'Flight Lieutenant', rankFull: 'Flight Lieutenant', rankBadge: 'white',
    stats: { speed: 0.4, agility: 0.5, difficulty: 0.3 },
    massKg: 4800, maxThrustN: 19800, dragCoef: 0.47, engineSpoolS: 3,
    fuelKg: 1300, burnFullKgS: 1.1,
    stallKt: 90, rotateKt: 105, maxSpeedKt: 400, pitchRateDeg: 14, pitchAccelDeg: 32,
    cockpitStyle: 'colorGlass',
    sprite: 'phenom_body', gearTravel: 30,
    gearParts: [
      { sprite: 'phenom_gear_nose', kind: 'leg', hinge: [352.7, 106.2], deg: 95 },
      { sprite: 'phenom_gear_main', kind: 'leg', hinge: [200.3, 109.5], deg: -90 },
    ],
    elevatorSprite: 'phenom_elevator', elevatorHinge: [41.8, 3.9], elevatorMaxDeg: 12,
    pivot: [197, 136], nozzle: [108, 72], flameLength: 0, flameWidth: 12,
    lights: { navNear: [196, 105], navFar: [206, 101], tail: [1, 5], beacon: [47, 2], landing: [392, 98] },
  },
  {
    ...VIP_COMMON,
    id: 'falcon20',
    name: 'Falcon 20',
    role: 'VIP jet',
    rank: 'SQN LDR', rankCall: 'Squadron Leader', rankFull: 'Squadron Leader', rankBadge: 'blue',
    stats: { speed: 0.5, agility: 0.45, difficulty: 0.4 },
    massKg: 13000, maxThrustN: 48500, dragCoef: 0.87,
    fuelKg: 4000, burnFullKgS: 3,
    stallKt: 100, rotateKt: 118, maxSpeedKt: 460, pitchRateDeg: 12, pitchAccelDeg: 28,
    cockpitStyle: 'analog', camZoom: 0.95,
    sprite: 'falcon20_body', gearTravel: 32,
    gearParts: [
      { sprite: 'falcon20_gear_main', kind: 'leg', hinge: [213.8, 129.0], deg: -90 },
      { sprite: 'falcon20_gear_nose', kind: 'leg', hinge: [407.6, 128.3], deg: 95 },
    ],
    elevatorSprite: 'falcon20_elevator', elevatorHinge: [42.8, 58.4], elevatorMaxDeg: 12,
    pivot: [214, 168], nozzle: [104, 93], flameLength: 0, flameWidth: 14,
    lights: { navNear: [276, 123], navFar: [286, 119], tail: [1, 57], beacon: [27, 3], landing: [488, 115] },
  },
  {
    ...VIP_COMMON,
    id: 'gulfstream',
    name: 'Gulfstream IV-SP',
    role: 'VIP jet',
    rank: 'WG CDR', rankCall: 'Wing Commander', rankFull: 'Wing Commander', rankBadge: 'red',
    stats: { speed: 0.55, agility: 0.4, difficulty: 0.5 },
    massKg: 33000, maxThrustN: 129500, dragCoef: 2.02,
    fuelKg: 10000, burnFullKgS: 7.5,
    stallKt: 108, rotateKt: 128, maxSpeedKt: 490, pitchRateDeg: 11, pitchAccelDeg: 24,
    cockpitStyle: 'colorGlass', camZoom: 0.88,
    sprite: 'gulfstream_body', gearTravel: 36,
    gearParts: [
      { sprite: 'gulfstream_gear_nose', kind: 'leg', hinge: [590.1, 141.5], deg: 95 },
      { sprite: 'gulfstream_gear_main', kind: 'leg', hinge: [296.6, 147.9], deg: -90 },
    ],
    elevatorSprite: 'gulfstream_elevator', elevatorHinge: [57.9, 8.8], elevatorMaxDeg: 12,
    pivot: [293, 187], nozzle: [132, 97], flameLength: 0, flameWidth: 16,
    lights: { navNear: [295, 142], navFar: [305, 138], tail: [1, 6], beacon: [88, 2], landing: [648, 129] },
  },
  {
    ...VIP_COMMON,
    id: 'c130',
    name: 'C-130 Hercules',
    role: 'Transport',
    rank: 'SQN LDR', rankCall: 'Squadron Leader', rankFull: 'Squadron Leader', rankBadge: 'blue',
    stats: { speed: 0.3, agility: 0.35, difficulty: 0.45 },
    // Four turboprops: strong pull at low speed that fades with speed (thrustZeroSpeedKt).
    massKg: 70000, maxThrustN: 343000, thrustZeroSpeedKt: 430, dragCoef: 4.16, engineSpoolS: 4,
    hasPropeller: true, sound: 'prop',
    fuelKg: 9000, burnFullKgS: 7,
    stallKt: 90, rotateKt: 105, maxSpeedKt: 320, pitchRateDeg: 10, pitchAccelDeg: 20,
    cockpitStyle: 'analog', camZoom: 0.82,
    sprite: 'c130_body', gearTravel: 32,
    // The wheels slide straight up into the fuselage and the gear pods.
    gearParts: [
      { sprite: 'c130_gear_nose', kind: 'leg', hinge: [667.8, 278.8], slide: 32.5 },
      { sprite: 'c130_gear_main', kind: 'leg', hinge: [408.8, 278.8], slide: 31.4 },
    ],
    elevatorSprite: 'c130_elevator', elevatorHinge: [89.1, 181.4], elevatorMaxDeg: 12,
    // The props are drawn still in the art; running, a blur disc is drawn over each (texture px).
    propDiscs: [{ c: [515, 193], r: 50 }, { c: [495, 189], r: 48 }],
    pivot: [411, 311], nozzle: null, flameLength: 0, flameWidth: 0,
    lights: { navNear: [372, 170], navFar: [382, 166], tail: [1, 178], beacon: [66, 2], landing: [689, 245] },
  },
  {
    ...VIP_COMMON,
    id: 'a321',
    name: 'Airbus A321',
    role: 'VIP airliner',
    rank: 'WG CDR', rankCall: 'Wing Commander', rankFull: 'Wing Commander', rankBadge: 'red',
    stats: { speed: 0.55, agility: 0.3, difficulty: 0.6 },
    massKg: 89000, maxThrustN: 331800, dragCoef: 5.4,
    fuelKg: 15000, burnFullKgS: 11,
    stallKt: 118, rotateKt: 140, maxSpeedKt: 480, pitchRateDeg: 9, pitchAccelDeg: 18,
    cockpitStyle: 'colorGlass', camZoom: 0.75,
    sprite: 'a321_body', gearTravel: 40,
    gearParts: [
      { sprite: 'a321_gear_main', kind: 'leg', hinge: [461.3, 211.9], deg: -90 },
      { sprite: 'a321_gear_nose', kind: 'leg', hinge: [828.7, 214.4], deg: 95 },
    ],
    elevatorSprite: 'a321_elevator', elevatorHinge: [66.4, 158.0], elevatorMaxDeg: 10,
    pivot: [459, 271], nozzle: [386, 217], flameLength: 0, flameWidth: 18,
    lights: { navNear: [555, 223], navFar: [565, 219], tail: [1, 152], beacon: [24, 5], landing: [931, 198] },
  },

  // ---------------- Helicopters (owner 2026-12-10) ----------------
  // Ranks and home bases (owner chose the bases): Alouette III the trainer, AVN CDT, Risalpur;
  // Mi-17 SQN LDR and AW139 FLT LT, Nur Khan; Z-10ME (Pakistan Army) MAJ, Kamra. Numbers
  // close to the real ones: top speed, weight, rotor size and speed, blade counts.
  {
    ...HELI_COMMON,
    id: 'alouette3',
    name: 'Alouette III',
    role: 'Training helicopter', kit: 'Unarmed · two pilots side by side',
    rank: 'AVN CDT', rankCall: 'Cadet', rankFull: 'Aviation Cadet', rankBadge: 'white', homeBase: 'risalpur',
    instructorLines: 'full',
    stats: { speed: 0.2, agility: 0.5, difficulty: 0.25 },
    massKg: 2200, fuelKg: 460, burnFullKgS: 0.09, maxSpeedKt: 113,
    liftMax: 1.45, sinkMs: 4.2,
    sprite: 'alouette3_body', cardSprite: 'alouette3_card', pivot: [227.8, 119.9],
    wheels: { rear: [227.8, 119.9], front: [338, 119.9] }, cg: [258, 78], // texture px
    rotor: { hub: [263.4, 9.0], r: 176, blades: 3, chord: 5, revS: 5.9, droop: 7, color: '#3b4237', tip: '#c99a3c' },
    tailRotor: { hub: [24.7, 45.2], r: 36, blades: 3, chord: 6, revS: 11, color: '#46523f', tip: null },
    lights: { navNear: [215, 75], navFar: [222, 72], tail: [4, 42], beacon: [262, 30], landing: [345, 100] },
  },
  {
    ...HELI_COMMON,
    id: 'mi17',
    name: 'Mi-17',
    role: 'Transport helicopter', kit: 'Rescue hoist · 24 troops',
    rank: 'SQN LDR', rankCall: 'Squadron Leader', rankFull: 'Squadron Leader', rankBadge: 'blue', homeBase: 'nurkhan',
    stats: { speed: 0.3, agility: 0.3, difficulty: 0.45 },
    massKg: 11100, fuelKg: 1800, burnFullKgS: 0.22, maxSpeedKt: 135,
    liftMax: 1.32, sinkMs: 4.8, engineSpoolS: 5, tiltRateDeg: 46, tiltAccelDeg: 100, tiltEase: 3.8, maxTiltDeg: 30, // heavy: full lean ~1.1 s
    camZoom: 0.85,
    hoist: [601, 111],        // rescue hoist over the cabin door (texture px)
    sprite: 'mi17_body', cardSprite: 'mi17_card', pivot: [430.5, 235.2],
    wheels: { rear: [430.5, 235.2], front: [624, 235.2] }, cg: [476, 140],
    rotor: { hub: [476.0, 14.8], r: 341, blades: 5, chord: 8, revS: 3.2, droop: 16, color: '#565c60', tip: '#d6ad40' },
    tailRotor: { hub: [-3.4, 31.8], r: 79, blades: 3, chord: 13, revS: 9, color: '#b9bfc5', tip: '#c8302a' },
    lights: { navNear: [480, 150], navFar: [490, 146], tail: [40, 60], beacon: [470, 60], landing: [690, 200] },
  },
  {
    ...HELI_COMMON,
    id: 'z10me',
    name: 'Z-10ME',
    role: 'Attack helicopter', kit: '23 mm cannon · rockets · missiles',
    rank: 'MAJ', rankCall: 'Major', rankFull: 'Major', rankBadge: 'blue', homeBase: 'kamra',
    stats: { speed: 0.4, agility: 0.7, difficulty: 0.55 },
    massKg: 5800, fuelKg: 1000, burnFullKgS: 0.16, maxSpeedKt: 162,
    liftMax: 1.6, sinkMs: 4.6, tiltRateDeg: 62, tiltAccelDeg: 170, tiltEase: 4.8, maxTiltDeg: 40, // nimble: ~0.8 s
    sprite: 'z10me_body', cardSprite: 'z10me_card', pivot: [369.7, 144.6],
    wheels: { rear: [70, 144.6], front: [369.7, 144.6] }, cg: [338, 85], // a tail wheel at the back, the mains in front
    // Helicopter attack (owner 2026-12-12): the 23 mm chin gun (V, fires along the nose,
    // a few degrees down: depressDeg) and 8 guided missiles (Space after LOCK). The missiles
    // are painted on the sprite (storesPainted: no extra ones drawn).
    strikeCapable: true, bombCount: 8, hardpoints: [[300, 108], [300, 118]], storesPainted: true,
    weaponSprite: 'agm88_body', weaponName: 'AKD-10', weaponLabel: 'Guided missile', storeMassKg: 0,
    weaponIsMissile: true, bombGuided: true, blastRadiusM: 9,
    missile: { rangeMin: 250, rangeMax: 2500, lockS: 1.2, dropS: 0.25, burnS: 6, speed: 300, accel: 160, turnDeg: 45, loft: 0.12, loftMax: 60 },
    gun: { name: '23 MM CANNON', rps: 10, muzzleMs: 700, dragK: 0.0004, spreadMrad: 5, dmg: 6, rounds: 300, port: [509, 114], tracerEvery: 3, depressDeg: 4 },
    airframeHp: 100, hitRadiusM: 3.2, hitCenterUpM: 2,
    rotor: { hub: [337.6, 6.4], r: 208, blades: 5, chord: 6, revS: 4.8, droop: 9, color: '#2a2d31', tip: '#4a4f55' },
    tailRotor: { hub: [22.1, 18.5], r: 48, blades: 4, chord: 8, revS: 10, color: '#33373b', tip: '#8a9096' },
    lights: { navNear: [330, 95], navFar: [338, 92], tail: [8, 40], beacon: [337, 20], landing: [470, 120] },
  },
  {
    ...HELI_COMMON,
    id: 'aw139',
    name: 'AW139',
    role: 'Utility helicopter', kit: 'Rescue hoist · search and rescue',
    rank: 'FLT LT', rankCall: 'Flight Lieutenant', rankFull: 'Flight Lieutenant', rankBadge: 'white', homeBase: 'nurkhan',
    stats: { speed: 0.45, agility: 0.55, difficulty: 0.4 },
    massKg: 6400, fuelKg: 1250, burnFullKgS: 0.17, maxSpeedKt: 167,
    liftMax: 1.5, sinkMs: 4.4, tiltRateDeg: 58, tiltAccelDeg: 150, tiltEase: 4.6, maxTiltDeg: 36,
    hoist: [316, 33],         // rescue hoist over the cabin door (texture px)
    sprite: 'aw139_body', cardSprite: 'aw139_card', pivot: [268.6, 146.5],
    wheels: { rear: [268.6, 146.5], front: [434, 146.5] }, cg: [355, 85],
    rotor: { hub: [360.6, 0.7], r: 221, blades: 5, chord: 6, revS: 4.9, droop: 9, color: '#4a5157', tip: '#d4a043' },
    tailRotor: { hub: [22.1, 11.8], r: 46, blades: 4, chord: 8, revS: 10, color: '#ebebe8', tip: '#e0a030', stripes: '#c83232' },
    lights: { navNear: [330, 95], navFar: [338, 92], tail: [8, 30], beacon: [360, 14], landing: [470, 125] },
  },
];

// The aircraft with a paint scheme (skins, owner 2026-12-04): the skin's look replaces
// the sprite fields; gunPort / aamPoints go into gun.port / aam.points. No skin, or one
// without a look (the standard scheme): the aircraft as it is.
export function withSkin(a, skinId) {
  const k = a.skins?.find((x) => x.id === skinId);
  if (!k?.look) return a;
  const { gunPort, aamPoints, ...look } = k.look;
  const d = { ...a, ...look, skin: k.id };
  if (gunPort && a.gun) d.gun = { ...a.gun, port: gunPort };
  if (aamPoints && a.aam) d.aam = { ...a.aam, points: aamPoints };
  return d;
}
export const aircraftById = (id, skin = null) => withSkin(AIRCRAFT.find((a) => a.id === id) || AIRCRAFT[0], skin);
