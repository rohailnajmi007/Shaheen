// Scramble mission (owner 2026-12-04). You sit in the alert hut at the start of the runway;
// the siren goes; run to your jet (parked beside the hut, ladder down), climb in; the
// ground crew take the ladder away; start up, take off; one bandit; refuel from the IL-78
// (already up at its height: F-16s take its boom on top of the fuselage, the J-10C and
// JF-17 put their probes in its hose basket); a second bandit; land at the base you're
// sent to. Jets: src/data/missions.js. Numbers only, no DOM (src/sim/scramble.js).

export const SCRAMBLE = {
  // Where things stand at the home base (m from the runway threshold, base.x).
  hutM: -14,                // the alert hut's centre
  hutW: 9, hutH: 3.6,       // its size (m)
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
    podTail: [561, 344], hoseM: 22, hoseDeg: 14, swayM: 0.5, swayS: 2.3, basketR: 0.55,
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
};
