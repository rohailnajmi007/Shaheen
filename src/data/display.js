// Aerobatics: Sherdils display (owner 2026-12-04). You fly No. 2 (low wing) in a 4-ship
// diamond of K-8s over the parade ground in Islamabad (DISPLAY_VENUE in src/data/world.js). The lead flies each figure on its own autopilot (same
// flight model as you); you hold your slot and switch your smoke with his. Between
// figures the screen fades and the team is put back on the run-in for the next one.
// No DOM here (src/sim/display.js uses it headless too).

export const DISPLAY = {
  aircraft: 'k8',           // the jet the team flies (start screen: only it can fly the mission)
  // Slots in the lead's own frame (m, x forward along his nose, y up), pivot to pivot.
  // Side view of a diamond: lead in front, No. 2 (you) low, No. 3 high (far side,
  // drawn behind and darker), No. 4 in the slot behind the lead.
  slots: { lead: [0, 0], two: [-14, -9], three: [-14, 9], four: [-30, 0] },
  farTint: [0.78, 0.82, 0.9], // No. 3 is on the far side: a little darker
  // Smoke colours (rgb) per jet; yours is the K-8's smoke colour index youSmokeIdx.
  smoke: { lead: [245, 245, 245], three: [40, 170, 70], four: [245, 245, 245] },
  youSmokeIdx: 0,           // green (src/data/aircraft.js k8.smoke.colors)
  teamSmoke: { perS: 110, size: 3.2, life: 4.5, grow: 3.5, alpha: 0.85 }, // the AI jets' trails
  // Slot keeping: distance (m) from your slot. Inside tightM = 100%, falling to 0 at looseM.
  tightM: 7, looseM: 45, // owner 2026-12-04: too hard; was 5 / 35
  lostM: 120,               // further than this: "rejoin" calls
  collideM: 6,              // closer than this to the lead (pivots): mid-air
  smokeGraceS: 0.7,         // after the lead switches his smoke, this long to match it
  weights: { slot: 0.75, smoke: 0.25 }, // figure score = slot keeping and smoke timing
  scorePerPoint: 20,        // display score = average figure % x this (max 2000)
  // Fade between figures: out, black (card shown, team repositioned), in.
  fade: { outS: 0.7, blackS: 1.1, inS: 0.7 },
  endAfterBreakS: 6,        // finale: display over this long after BREAK
  // Auto-throttle (owner 2026-12-04: managing throttle and pitch together was too hard):
  // in the display the game flies your throttle and air brake to hold your place along the
  // lead's line; you fly the nose (high / low). Throttle = his throttle + gainPerM x how far
  // behind the slot you are + dampPerMs x how fast you're falling back; air brake when you're
  // more than brakeAheadM ahead and still closing.
  autoThrottle: { gainPerM: 0.06, dampPerMs: 0.35, brakeAheadM: 6 },
  // Imperfect formation (owner 2026-12-04: the team looked glued together). Drawn only:
  // the lead's physics (and so your slot) are untouched. Each jet wanders on its own,
  // smoothly: up to posM [fore/aft, up/down] m and pitchDeg, at its own slow rates
  // (periodS); the wingmen follow the lead's pitch changes lagS late, so in a pull you see
  // the lead start and them follow.
  wobble: {
    lead: { posM: [0.5, 0.35], pitchDeg: 0.3, periodS: [5.5, 3.7, 4.6] },
    three: { posM: [1.4, 0.9], pitchDeg: 0.8, periodS: [3.1, 4.3, 2.6], lagS: 0.22 },
    four: { posM: [1.6, 0.8], pitchDeg: 0.7, periodS: [4.8, 2.9, 3.4], lagS: 0.3 },
  },
  // On-screen commands (owner 2026-12-04: big text at the top, not the lead talking in the
  // corner). nowS: how long a command shows; leadS: count down this many seconds before a
  // predictable one (3, 2, 1, NOW, with beeps); correctM / clearM: high / low of your slot
  // (m, in his frame) to show NOSE UP / NOSE DOWN, and to take it away again.
  cue: { nowS: 2.2, leadS: 3, correctM: 8, clearM: 4 },
  // Lead autopilot gains: level flight (altitude and speed hold) and attitude hold.
  autopilot: { altGain: 0.6, maxVsMs: 12, pitchGain: 2.5, maxLevelRateDeg: 10, holdGain: 3, maxHoldRateDeg: 15, speedGain: 0.03, thrMin: 0.35, thrMax: 0.92 },
  // Camera: fixed zoom on the formation (Z still changes it), centred on it up high;
  // low down it sinks up to lowShift of the screen height below the formation to keep
  // the ground at groundAtH of the height, the highest jet never above topH.
  cam: { zoom: 0.62, groundAtH: 0.88, topH: 0.3, lowShift: 0.3, rate: 2 }, // topH: clear of the HUD across the top
  // Grades by average figure %.
  grades: [[90, 'SHERDIL STANDARD'], [75, 'DISPLAY READY'], [55, 'NEEDS PRACTICE'], [0, 'BACK TO THE CIRCUIT']],
};

// The figures, in order. Every figure starts startM from the show centre (the middle of
// the parade ground, DISPLAY_VENUE) at altM / kt, level, smoke off. Segments run one after another:
//   level: hold altM (null: the height when it starts) and kt until x >= untilX (from
//          the show centre) or for t seconds
//   pull:  rotate at rate deg/s (negative = push) until turned `turn` deg
//   to:    rotate at rate deg/s until the nose reaches pitch deg
//   hold:  hold pitch deg for t seconds
//   break: the finale: the team splits (No. 3 and 4 fly off), scoring stops
// thr: throttle (manoeuvres; level segments hold speed). smoke: lead's smoke on / off
// from this segment. cue: the big on-screen command as it starts (owner 2026-12-04: written
// on screen, no radio lines), counted down beforehand when the moment is predictable;
// keep: what stays on screen while the segment runs.
export const FIGURES = [
  {
    id: 'arrival', name: 'Arrival', startM: -1700, altM: 70, kt: 300,
    segs: [
      { k: 'level', untilX: -700 },
      { k: 'level', untilX: 700, smoke: true, cue: 'SMOKE ON' },
      { k: 'level', untilX: 1500, smoke: false, cue: 'SMOKE OFF' },
    ],
  },
  {
    id: 'loop', name: 'Diamond loop', startM: -1600, altM: 80, kt: 320,
    segs: [
      { k: 'level', untilX: -250 },
      { k: 'pull', rate: 21, turn: 360, thr: 0.92, smoke: true, cue: 'SMOKE ON · PULL UP', keep: 'KEEP PULLING' },
      { k: 'level', altM: 80, t: 2.5, cue: 'LEVEL OUT' },
      { k: 'level', altM: 80, t: 2.5, smoke: false, cue: 'SMOKE OFF' },
    ],
  },
  {
    id: 'wave', name: 'Roller coaster', startM: -1500, altM: 110, kt: 300,
    segs: [
      { k: 'level', untilX: -500 },
      { k: 'to', pitch: 14, rate: 12, thr: 0.85, smoke: true, cue: 'SMOKE ON · PULL UP' },
      { k: 'hold', pitch: 14, t: 1.4 },
      { k: 'to', pitch: -10, rate: -12, cue: 'PUSH DOWN' },
      { k: 'hold', pitch: -10, t: 1.6 },
      { k: 'to', pitch: 12, rate: 12, cue: 'PULL UP' },
      { k: 'hold', pitch: 12, t: 1.2 },
      { k: 'to', pitch: 0, rate: -12, cue: 'LEVEL OUT' },
      { k: 'level', altM: null, t: 2.5, smoke: false, cue: 'SMOKE OFF' },
    ],
  },
  {
    id: 'climb', name: 'Climb and push-over', startM: -1500, altM: 80, kt: 320,
    segs: [
      { k: 'level', untilX: -300 },
      { k: 'to', pitch: 60, rate: 20, thr: 0.92, smoke: true, cue: 'SMOKE ON · PULL UP' },
      { k: 'hold', pitch: 60, t: 2.5, keep: 'HOLD THE CLIMB' },
      { k: 'to', pitch: 0, rate: -16, cue: 'PUSH OVER', keep: 'KEEP PUSHING' },
      { k: 'level', altM: null, t: 2.5, smoke: false, cue: 'SMOKE OFF' },
    ],
  },
  {
    id: 'burst', name: 'Bomb burst', startM: -1600, altM: 80, kt: 330,
    segs: [
      { k: 'level', untilX: -350 },
      { k: 'to', pitch: 88, rate: 22, thr: 0.92, smoke: true, cue: 'SMOKE ON · PULL UP', keep: 'KEEP PULLING' },
      { k: 'hold', pitch: 88, t: 2.2, keep: 'HOLD VERTICAL' },
      { k: 'break', cue: 'BREAK!' },
      { k: 'pull', rate: 18, turn: 180 },
      { k: 'level', altM: null, t: 10 },
    ],
  },
];

// After BREAK: No. 3 and No. 4 fly off on their own (deg/s pitch rate, speed factor).
export const BREAK_PATHS = { three: { rate: 26, speed: 1 }, four: { rate: -14, speed: 1 } };
