// Helicopter rescue missions (owner 2026-12-10). No DOM.
// Sea rescue (owner 2026-12-12; replaced the desert combat rescue): a jet pilot ditched in
// the Arabian Sea off Karachi and bobs in a small life raft. Take off from Masroor, fly out
// over the sea, hover low and steady over the raft, Space lowers the hoist, the pilot hooks
// on and is winched up while you hold steady, then land on the stern deck of a Navy frigate
// (PNS Tughril, F261, the owner's art) whose deck rises and falls on the swell.
// Owner's choices: a survival clock (the pilot is tiring), a rolling deck, the same winch;
// Mi-17 and AW139; rope and people drawn in code; light gusts.
// Distances in m from the home base's threshold; speeds m/s. Sizes: HELI_SCALE x true size,
// like the helicopters (owner 2026-12-12: smaller, more realistic).
import { HELI_SCALE } from './aircraft.js';

export const SEA_RESCUE = {
  base: 'masroor',       // take off from here (on the coast), whatever the helicopter's home
  seaFromM: 1900,        // the coast: past this the ground is open sea (Masroor's runway ends at 1400)
  pilotM: 3500,          // the pilot's raft (3.5 km out, as the combat rescue's pilot was)
  survivalS: 285,        // the pilot holds on this long (~4:45), from the start: then mission failed
  shipGapM: 2600,        // the frigate's stern: this far past the raft
  rope: {
    lowerMs: 4,          // the hoist lowers / raises the cable this fast
    maxM: 45,            // cable length
    trail: 0.6,          // the hook trails behind as you move: s x speed (m) ...
    trailMaxM: 8,        // ... at most this far
    reachM: 3,           // the hook this close to the pilot (along the water) ...
    grabM: 2,            // ... and this low above the raft: the pilot clips on
  },
  // Steady enough to hook on and winch: slower than kt along, |V/S| under fpm.
  steady: { kt: 6, fpm: 350 },
  winchS: 7,             // winching the pilot up, while steady (the winch stops when not)
  // Light gusts (owner): a sideways push that changes every changeS seconds, up to maxMs2,
  // reached gradually (rampMs3).
  gust: { maxMs2: 0.5, changeS: [3, 7], rampMs3: 0.25 },
  // The swell: the raft rides it (height m, period s, wavelength m).
  swell: { ampM: 0.5, periodS: 6, lengthM: 60 },
  aboardCueS: 5,         // "PILOT ON BOARD" shows this long
  // The frigate (sprite: tools/make_ship_sprite.py; texture px of frigate_body).
  ship: {
    name: 'PNS TUGHRIL', full: 'PNS Tughril (F261)',
    sprite: 'frigate_body',
    texM: 134 * HELI_SCALE / 2385, // m per texture px (134 m long, sprite 2385 px wide)
    h: 636,              // sprite height (px); its bottom row sits on the waterline
    deck: [52, 442, 539], // the stern helideck: x from, x to, surface y
    // Solid outline (masts, rails, aerials left out): top y per 40 px column, for collisions.
    skyBin: 40,
    skyline: [442, 439, 512, 512, 513, 513, 514, 514, 514, 515, 519, 400, 351, 353, 380, 334, 329, 359, 359, 403, 403, 382, 316, 313, 309, 205, 188, 191, 380, 380, 438, 82, 27, 27, 75, 78, 156, 277, 317, 314, 307, 316, 339, 495, 488, 488, 489, 492, 430, 430, 440, 470, 470, 471, 478, 476, 474, 473, 423, 423],
    // The deck rises and falls on the swell (owner: time the touchdown).
    heave: { ampM: 1.0, periodS: 9 },
    sinkM: 0.6 * HELI_SCALE, // the sprite drawn this far down into the water (the hull's draught line)
  },
  // Score on top of the landing: rescued, each second of the pilot's time to spare, and
  // the share of the winching you held steady.
  score: { rescued: 1000, perSecondLeft: 3, steadyMax: 300 },
  look: {
    personM: 1.8 * HELI_SCALE, // people's height (m)
    // The pilot: the scramble pilot's flight suit (src/data/scramble.js look.pilot).
    raft: { tube: '#e8731f', tubeDark: '#b9541a', canopy: '#f08a2a', lenM: 2.4 * HELI_SCALE, tubeM: 0.45 * HELI_SCALE },
    chute: ['#f2efe6', '#e2702e'],   // the parachute floating by the raft: white and orange panels
    smoke: [238, 122, 44],           // orange smoke marker (rgb)
    cable: '#2a2a2a', hook: '#c9a227',
    markerCol: 'rgba(255,170,70,0.95)',
    shipMarkerCol: 'rgba(125,255,181,0.95)',
  },
};
