// One flight: world layout, mission rules, landing judge, weapons, instructor.
import { Aircraft, KT, FT, G, MACH_KT } from './aircraft.js';
import { Heli } from './heli.js';
import { SeaRescue, makeShip } from './rescue.js';
import { SEA_RESCUE } from '../data/rescue.js';
import { aircraftById, SONIC } from '../data/aircraft.js';
import { BASES, baseOf, ferryLayout, recoveryBases, REFUEL, TAXI, VIP_ROUTE_M, DISPLAY_VENUE } from '../data/world.js';
import { GROUND_UNITS, STRIKE, AIR_DEFENCE, EJECT, DOGFIGHT, ROCKETS, ROCKET_AIM } from '../data/combat.js';
import { Combat } from './combat.js';
import { Dogfight } from './dogfight.js';
import { Display } from './display.js';
import { DISPLAY } from '../data/display.js';
import { opponentById } from '../data/opponents.js';
import { Scramble } from './scramble.js';
import { SCRAMBLE } from '../data/scramble.js';
import { MISSIONS, missionById } from '../data/missions.js';
import { Vip } from './vip.js';
import { VIP, vipParS, vipTitle } from '../data/vip.js';
import { Tutorial } from './tutorial.js';
import { TUTORIAL, lessonById } from '../data/tutorial.js';
import { HELI_ATTACK } from '../data/heliattack.js';

const GRADES = ['PERFECT', 'GOOD', 'FIRM', 'HARD'];
// Helicopters: flown this far back past the home base, the flight ends (lost).
const HELI_FLIGHT = { lostBehindM: 9000 };
// Score per bandit shot down, by opponent difficulty.
const DOGFIGHT_KILL_SCORE = { EASY: 400, MEDIUM: 600, HARD: 900 };
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const rand = (a, b) => a + Math.random() * (b - a);
const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) * 2; // ~1 sigma
const lerpX = (a, b, t) => a + (b - a) * t;
const randInt = ([a, b]) => a + Math.floor(Math.random() * (b - a + 1));
const shuffle = (arr) => arr.map((v) => [Math.random(), v]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);

// A ground unit (mission target or air defence) at x.
function makeUnit(kind, x) {
  const u = GROUND_UNITS[kind];
  const unit = { x, kind, role: u.role, objective: u.role === 'objective', alive: true, w: u.w, h: u.h, hp: u.hp, armour: u.armour, deadAt: 0 };
  if (u.role === 'sam') unit.missiles = AIR_DEFENCE[kind].missiles;
  return unit;
}

// Bomb ballistics (same as the Godot Bomb class).
export function bombStep(v, k, dt) {
  const s = Math.hypot(v.x, v.y);
  return { x: v.x + (-v.x * s * k) * dt, y: v.y + (-G - v.y * s * k) * dt };
}
export function predictImpact(pos, vel, k, out) {
  let p = { x: pos.x, y: pos.y }, v = { x: vel.x, y: vel.y }, t = 0;
  const h = 1 / 30;
  if (out) out.length = 0;
  while (p.y > 0 && t < 30) {
    const prev = p;
    v = bombStep(v, k, h);
    p = { x: p.x + v.x * h, y: p.y + v.y * h };
    t += h;
    if (out && out.length < 400) out.push(p);
    if (p.y <= 0) {
      const f = prev.y / Math.max(prev.y - p.y, 1e-4);
      return { x: prev.x + (p.x - prev.x) * f, t: t - h * (1 - f) };
    }
  }
  return { x: p.x, t };
}

export class Flight {
  constructor(opts) {
    this.opts = opts;
    // Tutorial (src/data/tutorial.js): a lesson flies one of the usual modes, made gentle.
    this.lesson = opts.mode === 'tutorial' ? lessonById(opts.lesson) : null;
    if (this.lesson) opts = this.opts = { ...opts, aircraftId: this.lesson.aircraft, skin: null, mode: this.lesson.mode, opponent: this.lesson.opponent ?? opts.opponent };
    this.data = aircraftById(opts.aircraftId, opts.skin);
    // Missions (src/data/missions.js) list their own jets; free flight uses the jet's modes.
    const mission = MISSIONS.some((m) => m.id === opts.mode) ? missionById(opts.mode) : null;
    // A mission may fly on another mode's machinery (mission.mode: the helicopter attack runs
    // as 'strike'); missionId keeps which mission it is.
    this.mode = mission ? (mission.aircraft.includes(this.data.id) ? mission.mode ?? mission.id : 'ferry')
      : (this.data.modes || ['ferry']).includes(opts.mode) ? opts.mode : 'ferry';
    this.missionId = mission && mission.aircraft.includes(this.data.id) ? mission.id : null;
    this.heliAttack = this.missionId === 'heliattack'; // helicopter attack (src/data/heliattack.js)
    this.ridges = [];      // hills you can hit, land on, hide behind (helicopter attack)
    this.armed = this.mode === 'strike' || this.mode === 'dogfight' || this.mode === 'scramble'; // gun, damage, eject
    // Air to air: each jet's dogfight power and agility (airCombat in src/data/aircraft.js).
    if ((this.mode === 'dogfight' || this.mode === 'scramble') && this.data.airCombat) this.data = { ...this.data, ...this.data.airCombat };
    // Helicopters (owner 2026-12-10): their own flight model, no taxi, land anywhere flat.
    this.heli = !!this.data.heli;
    this.ac = this.heli ? new Heli(this.data) : new Aircraft(this.data);
    this.ac.reset(60);
    this.state = 'preflight'; // preflight, flying, rollout, stopover, done
    this.time = 0;
    this.flightTime = 0;
    this.fx = [];        // effects and sounds for the renderer/audio
    this.messages = [];  // instructor lines for the HUD
    this.said = new Set();
    this.weapons = [];
    this.targets = [];
    this.result = null;
    this.worstFpm = 0;
    this.noseFirst = false;
    this.overran = false;
    this.airborneOnce = false;
    this.refuel = null;
    this.fuelStart = this.data.fuelKg;
    this.extraFuel = 0;
    this.revealed = true;
    this.seeker = { target: null, t: 0 }; // missile seeker: candidate target and time on it
    this.eject = null;      // ejection seat / parachute once the pilot has ejected
    this.cb = new Combat(this);
    this.df = null;         // the dogfight (air to air): bandits, one at a time
    this.buildWorld();
    // Taxi out first (TAXI): from the taxiway to the home base's holding point.
    this.taxi = { done: false, doneAt: 0, holdX: this.bases[0].x + (this.bases[0].holdM ?? 60) };
    this.taxi.fromX = this.bases[0].x + (this.bases[0].taxiFromM ?? TAXI.startM);
    this.ac.pos.x = this.taxi.fromX;
    if (this.heli) { this.taxi.done = true; this.taxi.doneAt = -99; } // lifts straight off
    if (this.mode === 'dogfight') {
      this.df = new Dogfight(this, opponentById(opts.opponent, this.data.era));
      this.ac.burnScale = DOGFIGHT.burnScale;
      if (this.lesson?.total) this.df.total = this.lesson.total;
    }
    this.tut = null;        // tutorial lesson (src/sim/tutorial.js)
    if (this.lesson) {
      this.tut = new Tutorial(this, this.lesson);
      this.tut.airStart();
      this.tut.announce();
      return;
    }
    this.scr = null;        // scramble: hut, pilot, ladder, tanker (src/sim/scramble.js)
    if (this.mode === 'scramble') {
      const ids = SCRAMBLE.opponents;
      this.df = new Dogfight(this, opponentById(ids[Math.floor(Math.random() * ids.length)], this.data.era));
      this.df.total = 2; // one, the tanker, the other
      this.ac.burnScale = DOGFIGHT.burnScale;
      this.scr = new Scramble(this);
      return;
    }
    this.disp = null;       // aerobatic display (Sherdils): the team, figures, scores
    if (this.mode === 'display') {
      // Starts airborne on the run-in, in formation (no taxi, no take-off).
      this.taxi.done = true;
      this.taxi.doneAt = -99;
      this.state = 'flying';
      this.airborneOnce = true;
      this.smokeIdx = DISPLAY.youSmokeIdx;
      this.disp = new Display(this);
      return;
    }
    this.rescue = null;     // sea rescue (helicopters): the pilot in the raft, the ship (src/sim/rescue.js)
    if (this.mode === 'sea') {
      this.rescue = new SeaRescue(this);
      this.say(`${this.callsign()}! Pilot in the water off Karachi. Get out there before they give up!`, true);
      return;
    }
    this.vip = null;        // VIP flying: the Air Marshal's comfort (src/sim/vip.js)
    if (this.mode === 'vip') {
      this.vip = new Vip(this);
      this.vip.parS = vipParS(this.dest.x - this.bases[0].x, this.data);
      this.vip.say(VIP.says.start);
      return;
    }
    if (this.heliAttack) this.say(`${this.callsign()}! Their camp's in the hills, armour on the road beyond. Start up and go!`, true);
    else if (this.heli) this.say(`${this.callsign()}! Engine start: E. Let the rotor spin up, then hold UP.`);
    else this.say(`${this.callsign()}! Engine start: E. Then throttle up. Move it!`);
  }

  // Ground height at x (m): 0, or a ridge (helicopter attack). A ridge: a smooth hump with
  // a second, smaller bump on it, so it reads as a hill, not a dome.
  groundAt(x) {
    let h = 0;
    for (const r of this.ridges) {
      const u = (x - r.x) / r.w;
      if (u <= 0 || u >= 1) continue;
      const y = r.h * Math.pow(Math.sin(Math.PI * u), 0.75) * (0.86 + 0.14 * Math.sin(u * 9.4 + r.x * 0.01));
      if (y > h) h = y;
    }
    return h;
  }

  // Does a ridge block the straight line between two points? (AA guns can't see you behind one.)
  terrainBlocks(x0, y0, x1, y1) {
    if (!this.ridges.length) return false;
    const n = Math.ceil(Math.abs(x1 - x0) / 8);
    for (let i = 1; i < n; i++) {
      const t = i / n;
      if (this.groundAt(x0 + (x1 - x0) * t) > y0 + (y1 - y0) * t) return true;
    }
    return false;
  }

  callsign() {
    const n = (this.opts.name || 'Shaheen').trim();
    return `${this.data.rankCall} ${n}`;
  }

  buildWorld() {
    // Every flight starts at the aircraft's home base (x = 0).
    const home = BASES[this.data.homeBase] ? this.data.homeBase : 'risalpur';
    const era = this.data.era; // 1965: the bases' 1965 names (baseOf)
    this.home = home;
    if (this.mode === 'display') {
      // Over the parade ground in Islamabad (owner 2026-12-05; was Risalpur); no airfield.
      this.bases = [{ ...DISPLAY_VENUE, x: 0, visible: true }];
      this.dest = this.bases[0];
      this.revealed = false;
      this.themeStops = [{ x: -1e5, theme: DISPLAY_VENUE.theme }, { x: 1e5, theme: DISPLAY_VENUE.theme }];
      this.lastX = 1e9;
      return;
    } else if (this.mode === 'dogfight' || this.mode === 'scramble') {
      // Take off from home; the landing base (any other base, at random) is placed
      // and shown only when the fight is over (dogfightOver), so it sits ahead of you.
      const others = recoveryBases(home);
      const recId = others[Math.floor(Math.random() * others.length)];
      const far = 1e6; // placeholder until the fight is over
      this.bases = [{ ...baseOf(home, era), x: 0, visible: true }, { ...baseOf(recId, era), x: far, visible: false }];
      this.dest = this.bases[1];
      this.revealed = false;
      this.themeStops = [
        { x: -900, theme: BASES[home].theme }, { x: 2100, theme: BASES[home].theme },
        { x: 3800, theme: 'desert' }, { x: far - 2500, theme: 'desert' },
        { x: far - 900, theme: this.dest.theme }, { x: far + this.dest.runwayM + 900, theme: this.dest.theme },
      ];
    } else if (this.mode === 'vip') {
      // Straight from Nur Khan to the chosen base (VIP_ROUTE_M); nothing in between.
      const destId = VIP_ROUTE_M[this.opts.dest] ? this.opts.dest : Object.keys(VIP_ROUTE_M)[0];
      const far = VIP_ROUTE_M[destId];
      const destBase = baseOf(destId, era);
      this.bases = [{ ...baseOf(home, era), x: 0, visible: true }, { ...destBase, x: far, visible: true, runwayM: Math.max(destBase.runwayM, VIP.runwayM) }];
      this.dest = this.bases[1];
      const mid = far * 0.5;
      this.themeStops = [
        { x: -900, theme: BASES[home].theme }, { x: mid - 1500, theme: BASES[home].theme },
        { x: mid + 1500, theme: this.dest.theme }, { x: far + this.dest.runwayM + 900, theme: this.dest.theme },
      ];
    } else if (this.mode === 'sea') {
      // Sea rescue: from Masroor out over the Arabian Sea to the pilot's raft, then on to
      // the frigate (the destination, not a base: its stern deck is the landing spot).
      const C = SEA_RESCUE, from = C.base;
      this.home = from;
      this.bases = [{ ...baseOf(from, era), x: 0, visible: true }];
      this.dest = makeShip(C.pilotM + C.shipGapM);
      this.seaFromX = C.seaFromM; // the renderer draws open sea past here
      this.themeStops = [
        { x: -900, theme: BASES[from].theme }, { x: C.seaFromM, theme: BASES[from].theme },
        { x: C.seaFromM + 900, theme: 'opensea' }, { x: 1e5, theme: 'opensea' },
      ];
    } else if (this.heliAttack) {
      // Helicopter attack: from Kamra over their camp among the ridges, then the column on
      // the road beyond, then the Army forward base (a helipad, the destination; not a base).
      const H = HELI_ATTACK;
      this.home = H.base;
      this.bases = [{ ...baseOf(H.base, era), x: 0, visible: true }];
      const C = H.column;
      const units = C.units.map((k, i) => ({ ...makeUnit(k, C.startM + i * C.gapM), vx: -C.ms, stopX: C.stopM + i * C.gapM }));
      for (const u of H.camp) units.push(makeUnit(u.kind, u.x));
      units.sort((p, q) => p.x - q.x);
      this.targets = units;
      this.ridges = H.ridges.map((r) => ({ ...r }));
      const lastThing = Math.max(...this.ridges.map((r) => r.x + r.w), C.startM + (C.units.length - 1) * C.gapM);
      this.dest = { id: 'fob', pad: true, name: H.fob.name, short: H.fob.short, x: lastThing + H.fob.gapM, runwayM: H.fob.padM, visible: true, theme: H.theme };
      this.revealed = false;
      this.themeStops = [{ x: -900, theme: H.theme }, { x: 1e5, theme: H.theme }];
      this.ac.floorAt = (x) => ({ y: this.groundAt(x), vy: 0 }); // land on a ridge, or fly into one
      this.ac.bombsLeft = this.data.bombCount; // the missiles
    } else if (this.mode === 'ferry') {
      this.bases = ferryLayout(home).map(([id, x]) => ({ ...baseOf(id, era), x, visible: true }));
      this.dest = this.bases.slice(1).find((b) => b.id === this.opts.dest) || this.bases[1];
      this.themeStops = [];
      for (const b of this.bases) this.themeStops.push({ x: b.x - 900, theme: b.theme }, { x: b.x + b.runwayM + 900, theme: b.theme });
    } else {
      this.ac.bombsLeft = this.data.bombCount;
      // Mission targets (4-5), AAA guns next to some of them, SAM sites around them.
      const kinds = shuffle(STRIKE.objectiveKinds);
      const easy = this.lesson?.strike; // tutorial: fewer targets, no defences
      const n = easy ? easy.objectives : randInt(STRIKE.objectives);
      let x = this.data.strikeAreaStartM;
      const objs = [];
      for (let i = 0; i < n; i++) {
        objs.push(makeUnit(kinds[i % kinds.length], x));
        x += rand(STRIKE.gapM[0], STRIKE.gapM[1]);
      }
      const units = [...objs];
      for (const o of shuffle(objs).slice(0, easy ? easy.aaa : randInt(STRIKE.aaa))) {
        const off = Math.random() < 0.5 ? STRIKE.aaaOffsetM[0] : STRIKE.aaaOffsetM[1];
        units.push(makeUnit('aaa', o.x + off * rand(0.7, 1)));
      }
      const first = objs[0].x, last = objs[objs.length - 1].x;
      const samKinds = Array.from({ length: easy ? easy.sams : randInt(STRIKE.sams) }, () => 'sam');
      samKinds.forEach((k, i) => {
        const sx = i === 0 ? first - rand(STRIKE.samBeforeM * 0.5, STRIKE.samBeforeM) : lerpX(first, last, rand(0.4, 0.8));
        units.push(makeUnit(k, sx));
      });
      units.sort((p, q) => p.x - q.x);
      this.targets = units;
      const lastT = last;
      // Landing base: any other base, at random.
      const others = recoveryBases(home);
      const recId = others[Math.floor(Math.random() * others.length)];
      this.bases = [
        { ...baseOf(home, era), x: 0, visible: true },
        { ...baseOf(recId, era), x: lastT + STRIKE.recoveryGapM, visible: false },
      ];
      this.dest = this.bases[1];
      this.revealed = false;
      this.themeStops = [
        { x: -900, theme: BASES[home].theme }, { x: 2100, theme: BASES[home].theme },
        { x: 3800, theme: 'desert' }, { x: lastT + 600, theme: 'desert' },
        { x: this.dest.x - 900, theme: this.dest.theme }, { x: this.dest.x + this.dest.runwayM + 900, theme: this.dest.theme },
      ];
    }
    this.lastX = Math.max(...this.bases.map((b) => b.x + b.runwayM), this.dest.x + this.dest.runwayM);
  }

  runwayAt(x) {
    return this.bases.find((b) => b.visible && x >= b.x && x <= b.x + b.runwayM) || null;
  }

  // Instructor line. urgent lines replace the current one at once. who: someone else
  // speaking (VIP flying: the Air Marshal), shown as a name over the line.
  say(text, urgent = false, key = null, who = null) {
    if (!urgent && this.data.instructorLines !== 'full') return; // fighters: the minimum
    if (this.disp && !this.disp.over) return; // display: commands are written on screen (Display.cue)
    if (this.tut) return; // tutorial (owner 2026-12-04): only its orders on screen, no talk
    if (key) {
      if (this.said.has(key)) return;
      this.said.add(key);
    }
    this.messages.push({ text, urgent, who, t: this.time });
  }

  emit(type, extra = {}) { this.fx.push({ type, ...extra }); }

  approachKt() { return Math.round(this.data.stallKt * 1.18); }

  // Glide path to the destination aim point (300 m past the threshold).
  glide() {
    const aim = this.dest.x + 300;
    const dist = aim - this.ac.pos.x;
    if (!this.revealed || dist < 150 || dist > 6000) return null;
    const angle = Math.atan2(this.ac.pos.y, dist) * 180 / Math.PI;
    return { dist, angle, dev: angle - 3 };
  }

  get phase() {
    const a = this.ac;
    if (this.state === 'done') return this.result?.grade === 'CRASH' ? 'CRASHED' : 'COMPLETE';
    if (this.state === 'stopover') return 'REFUEL STOP';
    if (this.state === 'rollout') return 'LANDED';
    if (this.disp) return this.disp.phase;
    if (this.tut) return this.tut.phase;
    if (this.scr?.phase) return this.scr.phase;
    if (a.onGround && !this.taxi.done) return a.speed > 0.5 ? 'TAXI' : 'PRE-FLIGHT';
    if (a.onGround) return a.speed > 1 ? 'TAKE OFF ROLL' : 'LINED UP';
    if (this.mode === 'strike' && !this.revealed) return a.bombsLeft > 0 ? 'ATTACK RUN' : 'EGRESS';
    if (this.df && !this.revealed) {
      const df = this.df;
      if (df.b) return df.fleeing ? 'WINCHESTER · RTB' : df.dx > 0 ? 'DOGFIGHT · ON HIS TAIL' : 'DOGFIGHT · BANDIT BEHIND';
      return df.phase === 'inbound' ? 'INTERCEPT' : 'NEXT BANDIT INBOUND';
    }
    const toGo = this.dest.x - a.pos.x;
    if (toGo > 0 && toGo < 3000 && a.altFt < 3000) return 'APPROACH';
    if (a.vsFpm > 300) return 'CLIMB';
    if (a.vsFpm < -300) return 'DESCENT';
    return 'CRUISE';
  }

  // --- player actions ---
  action(name) {
    if (this.state === 'done') return;
    const a = this.ac;
    switch (name) {
      case 'engine': if (a.shotDown) this.ejectPilot(); else if (!this.scr || this.scr.stage === 'go') a.toggleEngine(); break; // E = eject once shot down; scramble: once you're in
      case 'eject': this.bailOut(); break; // touch EJECT button: any time airborne in a strike
      case 'gear': a.toggleGear(); break;
      case 'drop':
        if (this.rescue) this.rescue.toggleRope(); // sea rescue: the hoist
        else if (this.data.smoke && (this.mode === 'ferry' || this.mode === 'display')) this.toggleSmoke();
        else if (this.df) this.df.fireAam(); // air to air: missile (after a lock)
        else this.dropStore();
        break;
      case 'countermeasure': if (this.armed) this.cb.dispense(); break;
    }
  }

  // Display smoke (K-8): on with the next colour, or off.
  toggleSmoke() {
    if (this.smokeOn) { this.smokeOn = false; return; }
    // Display: your colour in the team's smoke (fixed); ferry: the next colour.
    if (!this.disp) this.smokeIdx = ((this.smokeIdx ?? -1) + 1) % this.data.smoke.colors.length;
    this.smokeOn = true;
    this.emit('smokeOn');
  }

  // Rocket salvo (1965/71 fighters, owner 2026-12-04): perSalvo rockets, gapS apart,
  // alternating hardpoints, along the nose with a little scatter.
  fireRockets() {
    const a = this.ac, d = this.data, R = ROCKETS[d.rocket];
    if (a.bombsLeft <= 0 || a.onGround || a.crashed || !a.controls) return;
    const n = Math.min(R.perSalvo, a.bombsLeft);
    for (let i = 0; i < n; i++) {
      a.bombsLeft -= 1;
      const s = this.rocketLaunch(a.bombsLeft, i * R.gapS);
      const ang = a.pitch + gauss() * R.spreadMrad / 1000;
      const sp = Math.hypot(s.vel.x, s.vel.y);
      this.weapons.push({ rocket: true, pos: s.pos, vel: { x: Math.cos(ang) * sp, y: Math.sin(ang) * sp }, t: -i * R.gapS, trail: [], k: R.dragK, motor: false });
    }
    this.emit('rocketFire', { x: a.pos.x, y: a.pos.y, n });
    if (a.bombsLeft === 0) this.say('Rockets gone. Egress, head for home!', false);
  }

  // Where rocket number idx leaves (hardpoint by idx), delayS later on the jet's path.
  rocketLaunch(idx, delayS = 0) {
    const a = this.ac, d = this.data, R = ROCKETS[d.rocket];
    const hp = d.hardpoints[idx % d.hardpoints.length];
    const p = a.pointM(hp[0], hp[1] + 4);
    const sp = Math.hypot(a.vel.x, a.vel.y) + R.ejectMs;
    return { pos: { x: p.x + a.vel.x * delayS, y: p.y + a.vel.y * delayS }, vel: { x: Math.cos(a.pitch) * sp, y: Math.sin(a.pitch) * sp } };
  }

  // One rocket step: motor along its path while it burns, then drag and gravity.
  rocketStep(w, R, dt) {
    w.motor = w.t >= 0 && w.t < R.burnS;
    if (w.motor) {
      const s = Math.hypot(w.vel.x, w.vel.y) || 1;
      w.vel.x += w.vel.x / s * R.accel * dt; w.vel.y += w.vel.y / s * R.accel * dt;
    }
    w.vel = bombStep(w.vel, R.dragK, dt);
  }

  dropStore() {
    if (this.data.rocket) { this.fireRockets(); return; }
    const a = this.ac;
    const r = a.releaseStore();
    if (!r) return;
    const d = this.data;
    const w = {
      pos: r.pos, vel: r.vel, t: 0, missile: d.weaponIsMissile, sprite: d.weaponSprite,
      guideX: null, trail: [], k: d.bombDrag,
    };
    if (d.bombScatterMs > 0) w.vel.x += rand(-d.bombScatterMs, d.bombScatterMs);
    if (d.weaponIsMissile) {
      const tgt = this.missileTarget();
      if (tgt) { w.guideX = tgt.x; w.guideT = tgt; } // guideT: it follows a moving target (the column)
      this.seeker = { target: null, t: 0 };
    } else {
      w.predX = predictImpact(r.pos, r.vel, w.k).x;
      if (d.bombGuided) {
        const tgt = this.guidedTargetNear(w.predX);
        if (tgt) w.guideX = tgt.x;
      }
    }
    this.weapons.push(w);
    this.emit(w.missile ? 'missileLaunch' : 'bombRelease', { x: r.pos.x, y: r.pos.y });
    if (a.bombsLeft === 0) this.say(w.guideX != null ? 'Weapon away, guided. Now get out of there!' : 'Last one gone. Egress, head for home!', false);
  }

  // --- targeting (ported from the Godot strike_mission.gd) ---

  // Targets are picked automatically (owner 2026-11-20: Q target switching removed;
  // the LOCK box / impact marker / release cue show which one).

  // True if a weapon already in the air will take this target out (guided onto it,
  // or an unguided bomb predicted to land on it), so the aids move on to the next.
  claimed(t) {
    const r = this.data.blastRadiusM + t.w / 2;
    return this.weapons.some((w) => !w.rocket && (w.guideT === t || (w.guideX != null ? w.guideX === t.x : !w.missile && Math.abs(w.predX - t.x) <= r)));
  }

  // Missile can lock: airborne, gear fully up, still flying the mission.
  missileArmed() {
    const a = this.ac;
    return this.mode === 'strike' && !a.onGround && !a.crashed && !a.shotDown && (this.heli || a.gearPos <= 0) && a.bombsLeft > 0 && this.state === 'flying';
  }

  // Nearest live, unclaimed target between the missile's min and max range ahead.
  missileCandidate() {
    if (!this.missileArmed()) return null;
    const a = this.ac;
    const m = this.data.missile;
    // In range ahead, and in sight (a ridge in between: no lock; pop up over it).
    const inRange = (t) => t.x - a.pos.x >= m.rangeMin && t.x - a.pos.x <= m.rangeMax && !this.terrainBlocks(a.pos.x, a.pos.y, t.x, t.h * 0.5);
    let best = null;
    for (const t of this.targets) {
      if (t.alive && inRange(t) && !this.claimed(t) && (!best || t.x < best.x)) best = t;
    }
    return best;
  }

  // The seeker must stay on one candidate for lockS seconds (run every step).
  stepSeeker(dt) {
    const c = this.data.weaponIsMissile ? this.missileCandidate() : null;
    if (c && c === this.seeker.target) this.seeker.t += dt;
    else this.seeker = { target: c, t: 0 };
  }

  // Locked target, or null. Fired with no lock, the missile flies on unguided.
  missileTarget() {
    const s = this.seeker;
    return s.target && s.t >= this.data.missile.lockS && s.target.alive ? s.target : null;
  }

  // For the HUD: 'safe' (gear down / on the ground), 'search', 'seeking', 'locked', 'empty'.
  missileState() {
    const a = this.ac;
    if (a.bombsLeft <= 0) return 'empty';
    if (!this.missileArmed()) return 'safe';
    if (this.missileTarget()) return 'locked';
    return this.seeker.target ? 'seeking' : 'search';
  }

  // Guided bombs: the live, unclaimed target nearest x within the guidance reach.
  guidedTargetNear(x) {
    const reach = this.data.guidanceReachM;
    let best = null;
    for (const t of this.targets) {
      if (t.alive && Math.abs(t.x - x) <= reach && !this.claimed(t) && (!best || Math.abs(t.x - x) < Math.abs(best.x - x))) best = t;
    }
    return best;
  }

  // The live target a bomb hitting x would destroy, or null.
  targetAt(x) {
    const r = this.data.blastRadiusM;
    return this.targets.find((t) => t.alive && Math.abs(x - t.x) <= r + t.w / 2) || null;
  }

  // Metres to the next live mission target ahead (Infinity if none).
  distanceToNextTarget() {
    const a = this.ac;
    let best = Infinity;
    for (const t of this.targets) if (t.objective && t.alive && t.x > a.pos.x - 50) best = Math.min(best, t.x - a.pos.x);
    return best;
  }

  get objectives() { return this.targets.filter((t) => t.objective); }
  get defences() { return this.targets.filter((t) => !t.objective); }

  // Where the weapons already in the air will hit (bomb sight white bars).
  fallingImpacts() {
    const out = [];
    for (const w of this.weapons) {
      if (w.rocket) continue;
      if (w.missile) { if (w.guideX != null) out.push(w.guideX); } else out.push(w.predX);
    }
    return out;
  }

  // Bomb sight wanted (guided bombs, F-16s; not rockets: owner wants just the reticle): airborne on the target run with weapons left or in the air.
  sightWanted() {
    const a = this.ac;
    return this.mode === 'strike' && !this.revealed && this.data.bombGuided && !a.crashed && !a.onGround
      && (a.bombsLeft > 0 || this.weapons.length > 0);
  }

  // Unguided release cue (Mirage) for the next live target ahead: seconds until a bomb
  // released now would land on its middle (negative = late), window = +- seconds that
  // still hit it. null if there is none.
  nextRelease() {
    const a = this.ac;
    const aim = this.data.rocket ? null : this.bombImpact();
    if (!aim || a.vel.x < 1) return null;
    let out = null;
    for (const t of this.targets) {
      if (!t.alive || this.claimed(t)) continue;
      const window = (this.data.blastRadiusM + t.w / 2) / a.vel.x;
      const s = (t.x - aim.x) / a.vel.x;
      if (s > -window - 1.5 && (!out || s < out.seconds)) out = { seconds: s, window, target: t };
    }
    return out;
  }

  // --- simulation step (fixed dt) ---
  snap() {
    const a = this.ac;
    return { x: a.pos.x, y: a.pos.y, pitch: a.pitch, vx: a.vel.x, vy: a.vel.y, gearPos: a.gearPos, elevator: a.elevator };
  }

  // Aircraft state between the last two physics steps, for smooth drawing.
  renderState(alpha) {
    const a = this.ac;
    const p = this.prev || this.snap();
    const c = this.snap();
    const l = (k) => p[k] + (c[k] - p[k]) * alpha;
    let dp = c.pitch - p.pitch;
    if (dp > Math.PI) dp -= Math.PI * 2;
    if (dp < -Math.PI) dp += Math.PI * 2;
    return {
      x: l('x'), y: l('y'), pitch: p.pitch + dp * alpha, vx: l('vx'), vy: l('vy'), gearPos: l('gearPos'), elevator: l('elevator'),
      onGround: a.onGround, afterburner: a.afterburner, rpm: a.rpm, propAngle: a.propAngle,
      bombsLeft: a.bombsLeft, engineOn: a.engineOn, mach: a.speedKt / MACH_KT, aamLeft: this.df ? this.df.missiles : 0,
      rotorAngle: a.rotorAngle, tailAngle: a.tailAngle,
    };
  }

  step(dt, input) {
    if (this.disp) input = this.disp.autoThrottle(input); // display: the game flies your throttle
    if (this.scr) input = this.scr.filterInput(input, dt); // scramble: walking; refuelling assist
    this.prev = this.snap();
    this.time += dt;
    const a = this.ac;
    if (this.state !== 'done') this.flightTime += dt;
    const noAb = !this.taxi.done && a.onGround && this.data.afterburnerN > 0;
    if (noAb) a.throttle = Math.min(a.throttle, this.data.afterburnerThreshold - 0.01); // no A/B while taxiing
    a.step(dt, input);
    if (noAb) a.throttle = Math.min(a.throttle, this.data.afterburnerThreshold - 0.01);
    for (const e of a.events) this.onAircraftEvent(e);
    a.events.length = 0;
    if (!this.taxi.done) this.stepTaxi();
    // Sonic boom on crossing Mach 1 (once, until slowed below resetBelow).
    const mach = a.speedKt / MACH_KT;
    if (!this.supersonic && mach >= SONIC.boomAt && !a.crashed) { this.supersonic = true; this.emit('sonicBoom', { x: a.pos.x, y: a.pos.y }); }
    else if (this.supersonic && mach < SONIC.resetBelow) this.supersonic = false;
    this.stepWeapons(dt);
    this.stepEject(dt);
    if (this.armed) this.cb.step(dt, input);
    if (this.heliAttack) this.stepHeliAttack(dt);
    if (this.df) this.df.step(dt);
    if (this.scr) this.scr.step(dt);
    if (this.vip) this.vip.step(dt);
    if (this.rescue) this.rescue.step(dt);
    if (this.tut) {
      this.tut.step(dt);
      if (this.tut.complete && this.state !== 'done' && this.time - this.tut.doneAt > TUTORIAL.endS) this.finishLesson();
    }
    if (this.disp) this.disp.step(dt);
    for (const t of this.targets) if (!t.alive) t.deadAt += dt;
    if (this.state === 'done') return;

    if (a.onGround && (this.state === 'rollout' || this.state === 'stopover' || this.state === 'preflight')) this.checkGroundRoll();
    if (this.state === 'preflight' && !a.onGround) this.state = 'flying';
    if (this.refuel) this.stepRefuel(dt);
    this.instructor();
    if (this.mode === 'strike') { this.stepSeeker(dt); this.stepStrike(); }
    // Too far past everything: fuel or not, end the misery.
    if (a.pos.x > this.lastX + 9000) this.crash('Lost. You flew right past the base.', -1);
    if (this.heli && a.pos.x < this.bases[0].x - HELI_FLIGHT.lostBehindM) this.crash('Lost. You flew the wrong way.', -1);
  }

  // Helicopter attack: the column drives on; flying into a ridge (the body, or the rotor
  // disc at the hub's height) is a crash.
  stepHeliAttack(dt) {
    for (const t of this.targets) if (t.vx && t.alive) t.x = Math.max(t.stopX ?? -1e9, t.x + t.vx * dt); // halts at the foot of the hills
    const a = this.ac, d = this.data;
    if (this.state !== 'flying' || a.onGround || a.crashed) return;
    const hub = a.pointM(...d.rotor.hub), r = d.rotor.r * d.texM;
    for (let k = -1; k <= 1; k += 0.25) {
      if (this.groundAt(hub.x + k * r) > hub.y - 0.3) { this.crash('The rotor hit the hillside.', -1); return; }
    }
    const nose = a.pointM(d.gun.port[0], d.gun.port[1]), g = this.groundAt(nose.x);
    if (g > 1 && g > nose.y + 0.5) this.crash('Flew into the hillside.', -1);
  }

  // Taxi: speed held to TAXI.maxKt until you roll over the holding point (owner
  // 2026-11-25: no stop there any more). Crossing it clears you and sets take-off
  // power (TAXI.launchThrottle: 1 = full A/B) so the take-off run starts by itself.
  stepTaxi() {
    const a = this.ac, T = TAXI, tx = this.taxi;
    if (a.onGround && a.speedKt > T.maxKt) a.vel.x *= T.maxKt / a.speedKt;
    if (a.engineOn && a.pos.x >= tx.holdX) {
      tx.done = true; tx.doneAt = this.time;
      a.throttle = Math.max(a.throttle, T.launchThrottle);
      this.emit('cleared');
      this.say(`${this.callsign()}, cleared for take-off! Full power, go go go!`, true);
    }
  }

  // On-screen taxi prompt for the HUD: { t: title, s: subline } or null.
  get taxiCue() {
    const tx = this.taxi, a = this.ac;
    if (this.scr) { const c = this.scr.cue; if (c) return c; if (this.scr.airborneAt != null) return null; }
    if (this.tut) return this.tut.cue;
    if (this.heli) return this.heliCue();
    if (tx.done) return this.time - tx.doneAt < TAXI.clearedShowS ? { t: 'CLEARED FOR TAKE-OFF', s: 'FULL POWER · PULL UP AT ROTATE SPEED', go: true } : null;
    if (!a.engineOn) return { t: 'START THE ENGINE', s: 'PRESS E' };
    const d = Math.max(0, Math.round(tx.holdX - a.pos.x));
    return { t: 'TAXI TO THE HOLDING POINT', s: `${d} M · A LITTLE THROTTLE · NO NEED TO STOP` };
  }

  onAircraftEvent(e) {
    const a = this.ac;
    switch (e.type) {
      case 'liftoff':
        if (!this.airborneOnce) this.emit('liftoff');
        this.airborneOnce = true;
        if (this.state === 'stopover' || this.state === 'rollout' || this.state === 'preflight') {
          this.state = 'flying';
          this.worstFpm = 0; this.noseFirst = false; this.overran = false;
        }
        break;
      case 'touchdown': {
        const first = this.state === 'flying';
        this.onTouchdown(e.vy); a.maybeBounce();
        if (first && this.vip && a.bounced && this.state === 'rollout') this.vip.bounced();
        break;
      }
      case 'tailStrike':
        this.crash('Tail strike: you over-rotated near the ground.', Math.max(-a.vel.y, 0) * FT * 60);
        break;
      case 'stall':
        if (!a.onGround) this.say('STALL! Nose DOWN, d*mn it! Get your speed back!', true, `stall${Math.floor(this.time / 10)}`);
        this.emit('stall');
        break;
      case 'flameout': this.say('Flamed out! No fuel! Glide it in, gently!', true); this.emit('flameout'); break;
      default: this.emit(e.type, e);
    }
  }

  onTouchdown(vy) {
    const a = this.ac;
    const d = this.data;
    const fpm = Math.abs(vy) * FT * 60;
    this.emit('touchdown', { fpm, x: a.pos.x });
    if (this.state !== 'flying') return;
    if (this.heli) { this.heliTouchdown(fpm); return; }
    if (a.shotDown) { this.crash(this.cb.killer ? `Shot down by ${this.cb.killer}.` : 'The pilot ejected; the jet flew into the ground.', fpm); return; }
    this.worstFpm = Math.max(this.worstFpm, fpm);
    const where = this.runwayAt(a.pos.x);
    const p = a.touchdownPitch * 180 / Math.PI;
    if (!where) this.crash(fpm > d.hardFpm || p < -d.noseFirstCrashDeg ? 'Flew into the ground.' : 'Touched down off the runway.', fpm);
    else if (a.gearPos < 0.95) this.crash('The gear was up: belly landing.', fpm);
    else if (Math.abs(p) > 90) this.crash('Hit the ground upside down.', fpm);
    else if (p > d.tailStrikeDeg) this.crash('Tail strike: the nose was far too high.', fpm);
    else if (p < -d.noseFirstCrashDeg) this.crash('Slammed it onto the nose wheel. Flare first!', fpm);
    else if (fpm > d.hardFpm) this.crash(`Far too hard: ${Math.round(fpm)} ft/min. The gear collapsed.`, fpm);
    else {
      if (p < -d.maxNoseDownTouchdownDeg) {
        this.noseFirst = true;
        this.say('NOSE WHEEL FIRST?! Main wheels first, raise the nose!', true);
      } else if (fpm <= d.goodFpm) this.say('Smooth. Now brakes! Hold B!', false);
      else this.say('Firm! Brakes, hold B!', false);
      if (this.vip) this.vip.touchdown(Math.min(this.gradeFor(fpm) + (this.noseFirst ? 1 : 0), 3), false);
      this.state = 'rollout';
      this.landedOn = where;
    }
  }

  // --- helicopters (owner 2026-12-10) ---
  // On-screen prompt on the ground: engine, rotor spin-up, lift off.
  heliCue() {
    const a = this.ac;
    if (this.tut) return this.tut.cue;
    if (this.rescue && this.airborneOnce) return this.rescue.cue;
    if (!a.onGround || this.state === 'rollout' || this.state === 'stopover') return null;
    if (!a.engineOn) return { t: 'START THE ENGINE', s: 'PRESS E' };
    if (a.rpm < 0.97) return { t: 'ROTOR SPINNING UP', s: `${Math.round(a.rpm * 100)}% · WAIT FOR IT` };
    return { t: 'LIFT OFF', s: 'HOLD ↑ · LET GO TO SINK · → TO FLY FORWARD', go: true };
  }

  // Touchdown: too fast down, too fast along or tilted = crash; else landed (rolls to a stop).
  heliTouchdown(fpm) {
    const a = this.ac, d = this.data;
    this.worstFpm = Math.max(this.worstFpm, fpm);
    const kt = Math.abs(a.touchVx) * KT;
    const tilt = Math.abs(a.touchdownPitch) * 180 / Math.PI;
    if (a.floor.water) this.crash('Ditched in the sea.', fpm);
    else if (fpm > d.hardFpm) this.crash(`Far too hard: ${Math.round(fpm)} ft/min. ${a.floor.deck ? 'Mind the deck coming up.' : 'Hold UP before the ground.'}`, fpm);
    else if (tilt > d.maxTouchDeg) this.crash('Landed tilted: the rotor hit the ground.', fpm);
    else if (kt > d.maxTouchKt) this.crash(this.groundAt(a.pos.x) > 1 ? 'Flew into the hillside.' : `Touched down at ${Math.round(kt)} kt: it tipped over. Slow down first.`, fpm);
    else {
      this.say(fpm <= d.goodFpm ? 'Nice and soft.' : 'Firm! Less sink next time.', false);
      this.state = 'rollout';
      const D = this.dest;
      this.landedOn = a.floor.deck || (D.pad && a.pos.x >= D.x && a.pos.x <= D.x + D.runwayM) ? D : this.runwayAt(a.pos.x);
    }
  }

  // Landed and stopped: at the destination it is over; at a base on the way, refuel;
  // anywhere else you may lift off again.
  heliGroundRoll() {
    const a = this.ac;
    if (this.state !== 'rollout' || a.speedKt >= 1) return;
    const at = this.landedOn;
    if (at === this.dest) { this.finishLanding(); return; }
    if (at && at.x > this.bases[0].x && at.x < this.dest.x) { this.beginStopover(); return; }
    this.state = 'preflight';
    this.worstFpm = 0;
    const km = Math.round(Math.abs(this.dest.x - a.pos.x) / 100) / 10;
    this.say(`Landed. ${this.dest.short} is ${km} km ${this.dest.x > a.pos.x ? 'ahead' : 'behind'}.`, false, `field${Math.round(a.pos.x / 500)}`);
  }

  heliInstructor() {
    const a = this.ac;
    if (a.lowFuel && a.engineOn) this.say('Fuel is LOW. Put it down soon.', true, 'lowfuel');
    if (this.state === 'flying' && !a.onGround) {
      if (Math.abs(this.dest.x - a.pos.x) < 1500) this.say(`${this.dest.short} ahead. Slow down, let it sink, tap UP to land softly.`, false, 'approach');
      if (a.pos.y < 30 && a.vsFpm < -this.data.hardFpm) this.say('Sinking too fast! Hold UP!', true, `sink${Math.floor(this.time / 6)}`);
    }
  }

  checkGroundRoll() {
    const a = this.ac;
    if (this.heli) { this.heliGroundRoll(); return; }
    const onRunway = !!this.runwayAt(a.pos.x);
    if (!onRunway && a.speedKt > this.data.overrunCrashKt) {
      this.crash('Ran off the end of the runway.', this.state === 'rollout' ? this.worstFpm : -1);
      return;
    }
    if (!onRunway && this.state === 'rollout') this.overran = true;
    if (this.state === 'rollout' && a.speedKt < 1) {
      if (this.landedOn && this.landedOn !== this.dest && this.landedOn.x > 0 && this.landedOn.x < this.dest.x) this.beginStopover();
      else this.finishLanding();
    }
  }

  beginStopover() {
    this.state = 'stopover';
    this.say(`Stopped at ${this.landedOn.short}. Fuel truck is coming. Sit still!`, true);
    this.refuel = { t: 0, dur: REFUEL.driveS * 2 + REFUEL.pumpS, x: this.ac.pos.x, pumped: false };
    this.emit('refuelStart');
  }

  stepRefuel(dt) {
    const r = this.refuel;
    if (!r) return;
    const a = this.ac;
    // Rolling away before the tanks are full sends the truck off.
    if (!r.pumped && a.speedKt > REFUEL.cancelKt && r.t < REFUEL.driveS + REFUEL.pumpS) {
      r.pumped = true;
      r.t = REFUEL.driveS + REFUEL.pumpS;
      this.say('You left with half a tank! Your funeral.', true);
    }
    r.t += dt;
    const pump = r.t - REFUEL.driveS;
    if (!r.pumped && pump > 0) {
      const before = a.fuel;
      a.fuel = Math.min(this.data.fuelKg, a.fuel + (this.data.fuelKg / REFUEL.pumpS) * dt);
      this.extraFuel += a.fuel - before;
      if (pump >= REFUEL.pumpS) {
        r.pumped = true;
        this.emit('refuelDone');
        this.say(`Tanks full. Throttle up and get to ${this.dest.short}!`, true);
      }
    }
    if (r.t >= r.dur) this.refuel = null;
  }

  stepStrike() {
    const a = this.ac;
    const d = this.data;
    const live = this.objectives.filter((t) => t.alive);
    const dist = this.distanceToNextTarget();
    if (!this.said.has('targets') && !this.revealed && !a.onGround && !a.crashed && dist < 3000) {
      const km = (dist / 1000).toFixed(1);
      if (d.weaponIsMissile) this.say(`Targets ${km} km! Wait for LOCK, then FIRE! Space!`, false, 'targets');
      else if (d.rocket) this.say(`Targets ${km} km! Down to 500 ft, nose a touch down. Reticle on the target, FIRE! Space!`, false, 'targets');
      else if (d.bombGuided) this.say(`Targets ${km} km! Down to 300 ft. Target in the bracket, then FIRE!`, false, 'targets');
      else this.say(`Targets ${km} km! Down to 300 ft. Watch the RELEASE CUE, drop on DROP!`, false, 'targets');
    }
    if (d.weaponIsMissile && !this.heli && !this.said.has('armgear') && !this.revealed && !a.onGround && a.gearPos > 0 && a.bombsLeft > 0
      && this.targets.some((t) => t.alive && t.x - a.pos.x <= d.missile.rangeMax && t.x > a.pos.x)) {
      this.say(`Gear UP! The ${d.weaponName} stays SAFE with the wheels hanging out!`, true, 'armgear');
    }
    if (!this.revealed) {
      const objs = this.objectives;
      const last = objs[objs.length - 1].x;
      // The gun can still finish targets, so only all targets down or flying past ends the run.
      const over = live.length === 0 || a.pos.x > last + 300;
      if (over && this.weapons.length === 0) {
        this.revealed = true;
        this.dest.visible = true;
        const hit = objs.length - live.length;
        this.say(`${hit}/${objs.length} targets down. Recover at ${this.dest.short}. Go!`, true);
        this.emit('revealed');
      }
    }
  }

  stepWeapons(dt) {
    const d = this.data;
    for (let i = this.weapons.length - 1; i >= 0; i--) {
      const w = this.weapons[i];
      w.t += dt;
      if (w.rocket) {
        if (w.t < 0) { w.pos = { x: w.pos.x + this.ac.vel.x * dt, y: w.pos.y + this.ac.vel.y * dt }; continue; } // still on the rail
        this.rocketStep(w, ROCKETS[d.rocket], dt);
      } else if (w.missile) {
        const m = d.missile;
        if (w.guideT && w.guideT.alive) w.guideX = w.guideT.x;
        if (w.t < m.dropS || w.guideX == null) {
          w.vel = bombStep(w.vel, w.k, dt);
          if (w.t >= m.dropS && w.t < m.dropS + m.burnS) {
            const s = Math.hypot(w.vel.x, w.vel.y) || 1;
            w.vel.x += w.vel.x / s * m.accel * dt; w.vel.y += w.vel.y / s * m.accel * dt;
          }
        } else {
          const dist = w.guideX - w.pos.x;
          // Cruise missile: hold cruiseAltM, dive in the last diveM. Others: loft.
          const aimY = m.cruiseAltM != null ? (dist > m.diveM ? m.cruiseAltM : 0) : clamp(dist * m.loft, 0, m.loftMax);
          const want = Math.atan2(aimY - w.pos.y, w.guideX - w.pos.x);
          let heading = Math.atan2(w.vel.y, w.vel.x);
          let diff = want - heading;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          const turn = m.turnDeg * Math.PI / 180 * dt;
          heading += clamp(diff, -turn, turn);
          let s = Math.hypot(w.vel.x, w.vel.y);
          if (w.t < m.dropS + m.burnS) s += clamp(m.speed - s, -m.accel * dt, m.accel * dt);
          w.vel = { x: Math.cos(heading) * s, y: Math.sin(heading) * s };
        }
        w.motor = w.t >= m.dropS && w.t < m.dropS + m.burnS;
      } else {
        if (w.guideX != null) {
          const hit = predictImpact(w.pos, w.vel, w.k);
          w.predX = hit.x;
          const need = (w.guideX - hit.x) / Math.max(hit.t, 0.3);
          w.vel.x += clamp(need, -d.guidanceAccel * dt, d.guidanceAccel * dt);
        }
        w.vel = bombStep(w.vel, w.k, dt);
      }
      w.pos = { x: w.pos.x + w.vel.x * dt, y: w.pos.y + w.vel.y * dt };
      const gy = this.groundAt(w.pos.x); // a ridge stops it short
      if (w.pos.y <= gy) {
        this.weapons.splice(i, 1);
        if (w.rocket) this.rocketHit(w.pos.x); else this.impact(w.pos.x, gy);
      }
    }
  }

  impact(x, y = 0) {
    const r = this.data.blastRadiusM;
    let hit = null;
    for (const t of this.targets) {
      if (t.alive && y < r && Math.abs(t.x - x) <= r + t.w * 0.5) { this.kill(t); hit = t; } // on a ridge top: nothing below is hit
    }
    this.emit('explosion', { x, y, big: !!hit, kind: hit?.kind });
    if (hit && !hit.objective) this.say(`${GROUND_UNITS[hit.kind].label} destroyed! One less gun on you.`, true);
    else if (hit) this.say(['SHACK! Direct hit!', 'Target destroyed! Good drop!', 'That one is gone. Next!'][Math.floor(Math.random() * 3)], true);
    else this.say(`Missed by ${Math.round(Math.min(...this.targets.map((t) => Math.abs(t.x - x))))} m. Wake up!`, true);
  }

  // A rocket on the ground at x: damage by armour (ROCKETS), small explosion.
  rocketHit(x) {
    const R = ROCKETS[this.data.rocket];
    let hit = null;
    for (const t of this.targets) {
      if (!t.alive || Math.abs(t.x - x) > R.blastM + t.w * 0.5) continue;
      hit = t;
      this.emit('roundHit', { x: t.x + (x - t.x) * 0.5, y: t.h * 0.5, hard: t.armour < 0.5 });
      this.cb.damageUnit(t, R.dmg * (t.armour + (1 - t.armour) * R.pen), 'rocket');
    }
    this.emit('explosion', { x, y: 0, big: false, size: R.boom, kind: hit?.kind, rocket: true });
  }

  kill(t) {
    t.alive = false;
    t.hp = 0;
    t.firing = false;
  }

  // A unit destroyed by gunfire (bombs and missiles go through impact()).
  destroyUnit(t, how = 'gun') {
    this.kill(t);
    this.emit('explosion', { x: t.x, y: 0, big: true, kind: t.kind });
    const what = GROUND_UNITS[t.kind].label;
    if (how === 'rocket') this.say(t.objective ? `Rockets on target! ${what} destroyed! Shabash!` : `${what} down with rockets! Good shooting!`, true);
    else this.say(t.objective ? `Guns kill! ${what} destroyed! Shabash!` : `${what} down with the gun! Good shooting!`, true);
  }

  // E after being shot down: the seat fires out along the jet's up axis, chute later.
  // Eject from a jet that still flies (touch EJECT button, owner 2026-11-20): it is
  // abandoned (no engine, no controls) and the seat fires.
  bailOut() {
    const a = this.ac;
    if (!this.armed || a.onGround || a.crashed || this.eject || this.state !== 'flying') return;
    if (!a.shotDown) { a.shotDown = true; a.controls = false; a.engineOn = false; }
    this.ejectPilot();
  }

  ejectPilot() {
    const a = this.ac;
    if (this.eject || !a.shotDown || a.crashed) return;
    const up = { x: -Math.sin(a.pitch), y: Math.cos(a.pitch) };
    const p = a.pointM(this.data.pivot[0] + 60, this.data.pivot[1] - 60); // cockpit area
    this.eject = {
      x: p.x, y: Math.max(p.y, 1), vx: a.vel.x + up.x * EJECT.seatMs, vy: a.vel.y + up.y * EJECT.seatMs,
      t: 0, chute: false, landed: false, landedT: 0, pitch: a.pitch,
      canopy: { x: p.x, y: p.y + 1, vx: a.vel.x + up.x * EJECT.seatMs * 1.3, vy: a.vel.y + up.y * EJECT.seatMs * 1.3, rot: 0 },
    };
    this.emit('eject', { x: p.x, y: p.y });
    this.say('Ejected! Good seat! Hang on, chute is coming!', true);
  }

  stepEject(dt) {
    const e = this.eject;
    if (!e || e.landed) { if (e) e.landedT += dt; return; }
    e.t += dt;
    const c = e.canopy;
    if (c.y > 0) { c.vy -= G * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.rot += dt * 9; }
    if (!e.chute && e.t > EJECT.chuteAfterS) { e.chute = true; this.emit('chute', { x: e.x, y: e.y }); this.say('Good chute! Stay with it, rescue is on the way.', false); }
    if (e.chute) {
      e.vx += -e.vx * Math.min(1, EJECT.chuteSlow * dt);
      e.vy += (-EJECT.chuteSinkMs - e.vy) * Math.min(1, 2.5 * dt);
    } else {
      const s = Math.hypot(e.vx, e.vy);
      e.vx += -EJECT.seatDrag * s * e.vx * dt;
      e.vy += (-G - EJECT.seatDrag * s * e.vy) * dt;
    }
    e.x += e.vx * dt; e.y += e.vy * dt;
    if (e.y <= 0) { e.y = 0; e.vx = 0; e.vy = 0; e.landed = true; this.emit('pilotLanded', { x: e.x }); }
  }

  // Airframe destroyed in the air: no control, it falls until it hits the ground.
  shootDown(cause) {
    const a = this.ac;
    a.shotDown = true;
    a.controls = false;
    a.engineOn = false;
    this.emit('airBurst', { x: a.pos.x, y: a.pos.y, power: 1.2 });
    this.emit('shotDown', { x: a.pos.x, y: a.pos.y });
    this.say(`Shot down by ${cause}! She's gone! EJECT, E! EJECT! NOW!`, true);
  }

  // Where a bomb released now would land, from the hardpoint the next bomb leaves
  // (same as Aircraft.releaseStore). target: the target it would get (guided: within
  // reach; unguided: within the blast). Cached per physics step: HUD and renderer share it.
  bombImpact() {
    if (this.aimCacheT === this.time) return this.aimCache;
    this.aimCacheT = this.time;
    this.aimCache = null;
    const a = this.ac;
    const d = this.data;
    if (this.mode !== 'strike' || a.bombsLeft <= 0 || a.onGround || a.crashed || d.weaponIsMissile) return null;
    if (d.rocket) { this.aimCache = this.rocketImpact(); return this.aimCache; }
    const hp = d.hardpoints[Math.min(a.bombsLeft - 1, d.hardpoints.length - 1)];
    const p = a.pointM(hp[0], hp[1] + 6);
    const e = d.bombEjectMs;
    const v = { x: a.vel.x + Math.sin(a.pitch) * e, y: a.vel.y - Math.cos(a.pitch) * e };
    const hit = predictImpact(p, v, d.bombDrag);
    const target = d.bombGuided ? this.guidedTargetNear(hit.x) : this.targetAt(hit.x);
    this.aimCache = { x: hit.x, t: hit.t, onTarget: !!target, target };
    return this.aimCache;
  }

  // Where the next rocket fired now would land (no scatter), and the target it would hit:
  // { x, t, rangeM, onTarget, target }, or null (it would not come down within maxS).
  rocketImpact() {
    const a = this.ac, R = ROCKETS[this.data.rocket], h = ROCKET_AIM.stepS;
    const s = this.rocketLaunch(a.bombsLeft - 1);
    const w = { pos: s.pos, vel: s.vel, t: 0, motor: false };
    while (w.t < ROCKET_AIM.maxS) {
      const prev = w.pos;
      this.rocketStep(w, R, h);
      w.pos = { x: w.pos.x + w.vel.x * h, y: w.pos.y + w.vel.y * h };
      w.t += h;
      if (w.pos.y <= 0) {
        const fr = prev.y / Math.max(prev.y - w.pos.y, 1e-4);
        const x = prev.x + (w.pos.x - prev.x) * fr;
        const target = this.targets.find((t) => t.alive && Math.abs(x - t.x) <= R.blastM * 0.6 + t.w / 2) || null;
        return { x, t: w.t, rangeM: Math.hypot(x - s.pos.x, s.pos.y), onTarget: !!target, target };
      }
    }
    return null;
  }

  instructor() {
    const a = this.ac;
    const d = this.data;
    if (this.heli) { this.heliInstructor(); return; }
    if (this.taxi.done && a.engineOn && a.rpm > 0.9 && a.throttle < 0.3 && a.onGround && this.state === 'preflight') {
      if (this.time - this.taxi.doneAt > 6) this.say('Throttle UP! Hold the up arrow! Today, please!', false, 'throttle');
    }
    if (a.onGround && this.state === 'preflight' && a.speedKt > d.rotateKt * 0.75) {
      this.say(`Rotate at ${d.rotateKt} kt. Left arrow, gently!`, false, 'rotate');
    }
    if (!a.onGround && a.altFt > 150 && a.gearDown && d.retractableGear && this.state === 'flying' && a.vsFpm > 0 && !this.said.has('gearup2')) {
      this.say('Positive climb. GEAR UP! G!', false, 'gearup');
      if (a.altFt > 900) this.say('Your gear is STILL down! G!', true, 'gearup2');
    }
    if (d.afterburnerN > 0 && !a.onGround && a.altFt > 1500) this.say('Push past the red mark for afterburner. It drinks fuel.', false, 'ab');
    if (a.lowFuel && a.engineOn) this.say('Fuel is LOW. Land it soon, or glide it.', true, 'lowfuel');
    if (this.revealed && this.state === 'flying') {
      const toGo = this.dest.x - a.pos.x;
      if (toGo > 0 && toGo < 3500) {
        this.say(`${this.dest.short} ahead. Gear down, about ${this.approachKt()} kt.`, false, 'approach');
      }
      if (toGo > 0 && toGo < 1800 && a.speedKt > this.approachKt() * 1.35 && a.altFt < 1500) this.say('Too FAST! Throttle back, air brake B!', true, 'fast');
    }
    if (this.df) this.dogfightLines();
    if (a.gearWarning) this.say('GEAR! Are you blind?! GEAR DOWN!', true, 'gearwarn');
    if (!a.onGround && a.pos.y < 40 && a.pos.y > 2 && a.vsFpm < -1500) this.say('PULL UP! PULL UP!', true, `pullup${Math.floor(this.time / 6)}`);
  }

  dogfightLines() {
    const df = this.df;
    const a = this.ac;
    if (!df.fighting || a.shotDown || a.crashed) { df.prevDx = 0; return; }
    const slot = Math.floor(this.time / 7);
    if (df.firing && df.dx < 0) this.say("Guns, guns! He's shooting! Climb, dive, chop the throttle!", true, `guns${slot}`);
    if (df.dx < 0 && df.dx > -350 && Math.abs(df.b.pos.y - a.pos.y) < 60) this.say("He's right on your six! Air brake, B! Make him overshoot!", true, `six${Math.floor(this.time / 12)}`);
    if (df.dx > 0 && df.dx < 250 && df.b.vel.x < a.vel.x - 15) this.say("You'll overshoot! Throttle back! Air brake!", true, `over${slot}`);
    if (df.dx > 0 && df.prevDx < 0 && df.prevDx !== 0) this.say("He overshot! Now he's yours! Nose on him, GUNS!", true, `rev${slot}`);
    if (df.dx < 0 && df.prevDx > 0) this.say("You overshot him! He's behind you now! MOVE!", true, `rev2${slot}`);
    if (this.cb.ammo === 0) this.say('Winchester! No rounds left! Stay alive!', true, 'winchester');
    df.prevDx = df.dx;
  }

  // Fight over (all bandits down or gone, or you're out of rounds): the landing base
  // appears recoveryGapM ahead of you; land there as usual.
  dogfightOver(why) {
    const a = this.ac;
    const d = this.dest;
    const old = d.x;
    d.x = Math.round(a.pos.x + DOGFIGHT.recoveryGapM);
    d.visible = true;
    // Move the scenery stops that belonged to the placeholder.
    for (const st of this.themeStops) if (st.x > old - 3000) st.x += d.x - old;
    this.lastX = d.x + d.runwayM;
    this.revealed = true;
    const df = this.df;
    if (why === 'winchester') this.say(`Winchester! No rounds! Break off, recover at ${d.short}!`, true);
    else this.say(`${df.kills}/${df.total} bandits down. Recover at ${d.short}, ${Math.round(DOGFIGHT.recoveryGapM / 1000)} km. Go!`, true);
    this.emit('revealed');
  }

  // Display over (after the finale's break): the result, no landing.
  finishDisplay() {
    const r = this.baseResult();
    const avg = this.disp.average;
    const g = DISPLAY.grades.find(([min]) => avg >= min);
    r.grade = 'DISPLAY';
    r.title = g[1];
    r.score = avg * DISPLAY.scorePerPoint;
    this.say(avg >= 90 ? 'Shabash, Two! That was Sherdil standard!' : avg >= 75 ? 'Not bad, Two. The crowd liked it.' : 'Sloppy, Two. My grandmother flies tighter. Again!', true);
    this.end(r);
  }

  gradeFor(fpm) {
    const d = this.data;
    const lim = [d.perfectFpm, d.goodFpm, d.firmFpm];
    for (let i = 0; i < lim.length; i++) if (fpm <= lim[i]) return i;
    return 3;
  }

  baseResult() {
    return {
      timeS: this.flightTime,
      fuelUsedKg: this.fuelStart + this.extraFuel - this.ac.fuel,
      fuelCapKg: this.data.fuelKg,
      fpm: this.worstFpm,
      targets: this.mode === 'strike' ? { hit: this.objectives.filter((t) => !t.alive).length, total: this.objectives.length } : null,
      defences: this.mode === 'strike' ? { hit: this.defences.filter((t) => !t.alive).length, total: this.defences.length } : null,
      gun: this.armed && this.data.gun ? { fired: this.cb.stats.roundsFired, total: this.cb.ammoMax } : null,
      damage: this.armed ? Math.round(100 - this.cb.hp) : 0,
      countermeasures: this.armed ? { used: this.cb.stats.cmUsed, evaded: this.cb.stats.evaded } : null,
      weapons: this.mode === 'strike' ? { used: this.data.bombCount - this.ac.bombsLeft, total: this.data.bombCount, name: this.data.weaponName } : null,
      display: this.disp ? { figures: this.disp.scores, count: this.disp.figures.length, average: this.disp.average } : null,
      dogfight: this.df ? {
        kills: this.df.kills, total: this.df.total, opponent: this.df.opp.name, difficulty: this.df.opp.difficulty,
        hits: this.df.hitsOnBandit, over: this.df.phase === 'over',
      } : null,
      scramble: this.scr ? { scrambleS: this.scr.scrambleS, refuelled: this.scr.refuelled } : null,
      rescue: this.rescue ? { rescued: this.rescue.aboard, leftS: this.rescue.leftS, steadyPct: this.rescue.steadyPct, ship: this.dest.ship } : null,
      vip: this.vip ? { comfort: this.vip.pct, parS: this.vip.parS, lost: this.vip.lost, title: vipTitle(this.vip.pct) } : null,
      mode: this.mode,
      heliAttack: this.heliAttack,
      from: this.bases[0].short,
      aircraft: this.data.name,
      dest: this.dest.short,
      reasons: [],
    };
  }

  finishLanding() {
    const r = this.baseResult();
    if (this.landedOn !== this.dest) {
      r.grade = 'WRONG BASE';
      r.title = 'WRONG BASE';
      r.reasons.push(`You landed at ${this.landedOn.short}. The mission was ${this.dest.short}.`);
      this.say(`${this.landedOn.short}?! Wrong base! Read the briefing!`, true);
    } else {
      let g = this.gradeFor(this.worstFpm);
      if (this.noseFirst) { g = Math.min(g + 1, 3); r.reasons.push('Nose wheel touched first (one grade lower).'); }
      if (this.overran) { g = Math.min(g + 1, 3); r.reasons.push('Rolled past the runway end (one grade lower).'); }
      r.grade = GRADES[g];
      r.title = r.vip ? r.vip.title : `${GRADES[g]} LANDING`;
      const lines = ['Shabash! That is how it is done.', 'Good. Not bad at all.', 'Firm. My back hurts. Again.', 'HARD! You nearly broke it!'];
      if (!r.vip) this.say(lines[g], true);
      else {
        // What cost the Air Marshal most (VIP flying), so you know what to fix.
        const [k, lost] = Object.entries(r.vip.lost).sort((p, q) => q[1] - p[1])[0] || [];
        if (lost >= 1) r.reasons.push(`Most comfort lost: ${k === 'touchdown' ? 'the touchdown' : VIP.labels[k].split(' · ')[0].toLowerCase()} (${Math.round(lost)}%).`);
      }
    }
    r.score = this.score(r);
    this.end(r);
  }

  score(r) {
    if (r.grade === 'CRASH') return 0;
    const base = { PERFECT: 1000, GOOD: 800, FIRM: 550, HARD: 300, 'WRONG BASE': 150 }[r.grade] || 0;
    const fuel = Math.round(300 * clamp(1 - r.fuelUsedKg / r.fuelCapKg, 0, 1));
    const tgt = r.targets ? r.targets.hit * 400 : r.dogfight ? r.dogfight.kills * DOGFIGHT_KILL_SCORE[r.dogfight.difficulty] : 0;
    const def = r.defences ? r.defences.hit * 150 : 0;
    // Scramble: quick off the ground (under goodS), and refuelled.
    const S = SCRAMBLE, sc = r.scramble;
    const scr = sc ? Math.round(Math.max(0, S.goodS - (sc.scrambleS ?? S.goodS)) * S.pointsPerSecond) + (sc.refuelled ? 400 : 0) : 0;
    // VIP flying: comfort and time in place of fuel.
    if (r.vip) {
      const V = VIP.score, late = Math.max(0, r.timeS - r.vip.parS);
      return base + Math.round(r.vip.comfort * V.comfortPerPct) + Math.round(Math.max(0, V.timeMax - late * V.latePerS));
    }
    // Sea rescue: the pilot rescued, the pilot's time to spare, how steady you held the winch.
    const cs = r.rescue, CS = SEA_RESCUE.score;
    if (cs) return base + (cs.rescued ? CS.rescued + Math.round((cs.leftS || 0) * CS.perSecondLeft) + Math.round(cs.steadyPct / 100 * CS.steadyMax) : 0);
    return base + fuel + tgt + def + scr;
  }

  crash(reason, fpm = -1) {
    if (this.state === 'done') return;
    const a = this.ac;
    const d = this.data;
    const sink = Math.max(fpm, 0);
    const severity = clamp(sink / (3 * d.hardFpm) + Math.max(a.speedKt / d.stallKt - 1, 0) * 0.5, 0, 1);
    this.emit('crash', { severity, x: a.pos.x, y: a.pos.y, pitch: a.pitch, vx: a.vel.x, vy: a.vel.y });
    a.crash();
    const r = this.baseResult();
    r.grade = 'CRASH';
    r.title = 'CRASH';
    r.reasons.push(reason);
    if (a.shotDown) {
      r.ejected = !!this.eject;
      r.reasons.push(this.eject ? 'Pilot ejected.' : 'Pilot did not eject.');
    }
    if (fpm >= 0) r.fpm = fpm;
    r.score = 0;
    // Owner 2026-12-05: a plain line, no telling off.
    this.say(this.eject ? 'Aircraft lost. You ejected safely.' : `Mission failed. ${reason}`, true);
    this.end(r);
  }

  // Mission failed without a crash (sea rescue: the pilot could not hold on).
  failMission(reason) {
    if (this.state === 'done') return;
    const r = this.baseResult();
    r.grade = 'FAILED';
    r.title = 'MISSION FAILED';
    r.reasons.push(reason);
    r.score = 0;
    this.say(`Mission failed. ${reason}`, true);
    this.end(r);
  }

  // Tutorial lesson complete (no landing needed, except in the landing lesson).
  finishLesson() {
    const r = this.baseResult();
    r.grade = 'LESSON';
    r.title = 'LESSON COMPLETE';
    r.score = 0;
    this.end(r);
  }

  end(r) {
    if (this.tut) {
      // Landing lesson: the landing itself ends it; a good one completes the lesson.
      if (!this.tut.complete && r.grade !== 'CRASH' && r.grade !== 'WRONG BASE' && this.lesson.steps.at(-1).check === 'stopped') this.tut.complete = true;
      r.tutorial = { id: this.lesson.id, name: this.lesson.name, aircraft: this.lesson.aircraft, complete: this.tut.complete, step: Math.min(this.tut.i + 1, this.tut.count), count: this.tut.count };
      r.mode = 'tutorial';
    }
    this.state = 'done';
    this.ac.controls = false;
    this.result = r;
    this.emit('end', { result: r });
  }
}

export { KT, FT };
