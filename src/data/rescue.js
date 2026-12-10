// Helicopter rescue missions (owner 2026-12-10). No DOM.
// Combat rescue (CSAR, the first one; owner's choices: Mi-17 and AW139, rope and people
// drawn in code, light gusts): a jet pilot shot down behind the lines. Fly out from Nur
// Khan, hover low and steady over the pilot, Space lowers the hoist, the pilot hooks on and
// is winched up while you hold steady, then fly on to a friendly base and land. An enemy
// squad walks toward the pilot: reach the pilot first. No enemy fire.
// Distances in m from the home base's threshold; speeds m/s.

export const CSAR = {
  pilotM: 3500,          // the downed pilot (owner 2026-12-10: 3.5 km out, was 7)
  enemyStartM: 750,      // the enemy squad starts this far past the pilot ...
  enemyMs: 2.6,          // ... walking toward the pilot at this pace (~4:45 to get there)
  enemyReachM: 12,       // this close to an un-hooked pilot: they have the pilot, mission failed
  enemyCount: 6, enemyGapM: 3.2,
  recoveryGapM: 6000,    // the friendly base you land at: this far past the pilot
  noLandM: 200,          // touching down this close to the pilot: failed (use the hoist)
  rope: {
    lowerMs: 4,          // the hoist lowers / raises the cable this fast
    maxM: 45,            // cable length
    trail: 0.6,          // the hook trails behind as you move: s x speed (m) ...
    trailMaxM: 8,        // ... at most this far
    reachM: 4,           // the hook this close to the pilot (along the ground) ...
    grabM: 3,            // ... and this low: the pilot clips on
  },
  // Steady enough to hook on and winch: slower than kt along, |V/S| under fpm.
  steady: { kt: 6, fpm: 350 },
  winchS: 7,             // winching the pilot up, while steady (the winch stops when not)
  // Light gusts (owner): a sideways push that changes every changeS seconds, up to maxMs2,
  // reached gradually (rampMs3).
  gust: { maxMs2: 0.5, changeS: [3, 7], rampMs3: 0.25 },
  aboardCueS: 5,         // "PILOT ON BOARD" shows this long
  // Score on top of the landing: rescued, each second to spare before the enemy would have
  // got there, and the share of the winching you held steady.
  score: { rescued: 1000, perSecondLeft: 3, steadyMax: 300 },
  look: {
    personM: 4,          // people's height (m, ~2.2x true like the aircraft and the scramble crew)
    // Downed pilot: the scramble pilot's flight suit (src/data/scramble.js look.pilot).
    enemy: { legs: '#6b5f45', pocket: '#5a503a', top: '#7a6c4e', band: '#4f4634', skin: '#b07a52', hair: '#1c1a19', glove: '#3d3a33', boot: '#2e2a24', helmet: '#4d4a38', visor: '#4d4a38' },
    rifle: '#1f1f1d',
    chute: ['#f2efe6', '#e2702e'],   // the parachute on the ground: white and orange panels
    smoke: [238, 122, 44],           // orange smoke marker (rgb)
    cable: '#2a2a2a', hook: '#c9a227',
    markerCol: 'rgba(255,170,70,0.95)',
  },
};
