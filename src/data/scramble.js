// Scramble mission (owner 2026-12-04). You sit in the alert hut at the start of the runway;
// the siren goes; run to your jet (parked beside the hut, ladder down), climb in; the
// ground crew take the ladder away; start up, take off; one bandit; refuel from the IL-78
// (already up at its height: F-16s take its boom on top of the fuselage, the J-10C and
// JF-17 put their probes in its hose basket); a second bandit; land at the base you're
// sent to. Jets: src/data/missions.js. Numbers only, no DOM (src/sim/scramble.js).

export const SCRAMBLE = {
  // Where things stand at the home base (m from the runway threshold, base.x).
  hutM: -14,                // the alert hut's centre
  hutW: 11, hutH: 6.4,      // its size (m; like the jets and people, drawn about 2x true size)
  doorM: -10.5,             // the pilot comes out of the door here
  jetM: 14,                 // the jet's main wheels (parked, nose toward the runway)
  fuelFrac: 0.45,           // you scramble with this share of a full tank (the tanker tops you up)
  // Timings (s).
  sitS: 2.5,                // quiet in the hut before the siren
  sirenS: 6,                // the siren wails this long
  climbS: 1.6,              // up the ladder
  crewWalkMs: 2.6,          // the crewman's walk (m/s), to the ladder and away with it
  crewFromM: 4,             // he waits this far ahead of the ladder foot (by the nose)
  carryM: 7,                // he carries the ladder this far back from the jet, clear of it
  runMs: 5.5,               // your run (m/s)
  ladderReachM: 1.2,        // this close to the ladder foot: up you go
  // Scramble time (siren to wheels off the ground): a score bonus under goodS.
  goodS: 45, pointsPerSecond: 20,
  // Opponent for both bandits: one of these, at random (src/data/opponents.js, modern).
  opponents: ['mig21', 'su30', 'rafale'],
  // The tanker: IL-78, level at altM, kt, ahead of you by aheadM when it is called in.
  tanker: {
    sprite: 'il78_body', boomSprite: 'il78_elevator',
    pivot: [714, 488],      // texture px: the point it flies about (middle, bottom of the art)
    altM: 1500, kt: 290, aheadM: 1600,
    // Hose and basket (probe jets): from the refuelling pod's tail (texture px), trailing
    // hoseM behind and hoseDeg below, swaying swayM.
    podTail: [561, 344], hoseM: 22, hoseDeg: 14, swayM: 0.5, swayS: 2.3, basketR: 1.3,
    // Boom (F-16s): drawn from root to tip (texture px); the operator telescopes it up to
    // extendM further along it to meet your receptacle.
    boomRoot: [270, 371], boomTip: [60, 482], extendM: 4,
  },
  // Refuelling. Contact: your probe / receptacle within contactM of the basket / boom tip
  // while closing slower than maxCloseMs (faster: it bounces off, wait bounceS). Stay
  // within holdM or it disconnects. Fuel flows at fillKgS (x the jet's tank: a full tank
  // in 1 / fillPerS s). Plugged in, the game holds your speed (assist, owner: throttle and
  // pitch together are hard) by gainPerM per metre fore / aft.
  refuel: { contactM: 3, boomContactM: 3.5, maxCloseMs: 3.5, holdM: 6, bounceS: 2, fillPerS: 1 / 14, assist: true, gainPerM: 0.05, dampPerMs: 0.3, guideM: 120,
    // ... and steadies your nose (stick added: pitchPerM per metre off, pitchPerMs per m/s
    // of climb or sink against the tanker, at most pitchMax; your own stick still wins).
    pitchPerM: 0.12, pitchPerMs: 0.35, pitchMax: 0.4 },
  nextBanditS: 6,           // the second bandit comes this long after you're full
  // Drawing (src/render/scramble.js): code-drawn people, hut and ladder.
  look: {
    personM: 4,             // pilot / crewman height (m, ~2.2x true like the jets)
    doorH: 4.6, window: [1.9, 4.9], // the hut's door height, its window sill and top (m)
    strideM: 2.2,           // one running stride (legs cycle once per 2 strides)
    // Pilot (owner's reference picture, 2026-12-04): olive suit, bomber jacket, fur collar,
    // aviators, dark hair, grey-lilac gloves, brown boots, helmet in hand.
    pilot: { legs: '#6e6a3e', pocket: '#5c5933', top: '#4d5230', band: '#3e4227', collar: '#8f96a3', patch: '#2b2f1e',
      skin: '#c08a62', hair: '#1c1a19', glasses: '#141414', glove: '#9c93ad', boot: '#5a4632', helmet: '#3d4a6b', visor: '#1b2230' },
    crew: { legs: '#2f4c75', top: '#2f4c75', band: '#253d5e', vest: '#e3b42e', skin: '#a8724c', muffs: '#d9a52a', glove: '#3a3a36', boot: '#2e2a26' },
    hutWall: '#cdbb93', hutBase: '#a8987a', hutRoof: '#55534d', hutDoor: '#4c5a44', hutWindow: '#2c2e2c', hutLight: '#f3d38a',
    ladder: '#e2b33a', ladderRungM: 0.6,
    camZoom: 2.6,           // zoomed in on the hut and the jet till the ladder is away
    camAtM: 0,              // framing centre (m from the threshold)
    hoseOutS: 4, boomOutS: 3, // the tanker reels its hose out / lowers its boom over this long
    boomAimMax: 0.15,       // rad: how far the boom operator swings the boom to meet you
    frameTankerM: 500,      // closer than this: the camera frames you and the tanker
    frameUpM: 30,           // ... aiming this much above them, so they sit below the top HUD
    hoseM: 0.18,            // hose thickness (m)
    tankerCol: 'rgba(126,224,143,0.95)', // marker colour
  },
};
