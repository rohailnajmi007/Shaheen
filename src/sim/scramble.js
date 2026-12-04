// Scramble mission (owner 2026-12-04). Numbers: src/data/scramble.js. No DOM.
// Order of play:
//   hut     you sit in the alert hut; after sitS the siren goes: SCRAMBLE!
//   run     left / right walks the pilot (keys that are the stick in flight); at the
//           ladder foot he climbs in (climbS)
//   crew    the ground crewman takes the ladder away; then start up (E) and go: crossing
//           the holding point (just ahead of the jet) gives full power, as usual
//   bandit  the first bandit (Dogfight, total 2)
//   tanker  the second one waits ('hold') while the IL-78 comes: climb to it, plug in
//           (probe into the basket, or the boom into your receptacle), hold steady till full
//   bandit  the second bandit; then the landing base appears (Flight.dogfightOver)
// Scramble time = siren to wheels off the ground.
import { KT } from './aircraft.js';
import { SCRAMBLE } from '../data/scramble.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const D2R = Math.PI / 180;

export class Scramble {
  constructor(flight) {
    const f = flight, a = f.ac, S = SCRAMBLE, home = f.bases[0];
    this.f = f;
    this.home = home;
    this.hutX = home.x + S.hutM;
    // The jet: parked beside the hut, engine off, part fuel; the holding point just ahead
    // of it (crossing it after start-up is the take-off clearance).
    a.pos.x = home.x + S.jetM;
    a.fuel = f.data.fuelKg * S.fuelFrac;
    f.fuelStart = a.fuel;
    f.taxi.fromX = a.pos.x;
    f.taxi.holdX = a.pos.x + 4;
    // Ladder at the cockpit: foot on the ground a little behind it, top at the sill.
    const ck = a.pointM(...f.data.cockpit);
    this.ladder = { footX: ck.x - 1.3, topX: ck.x - 0.2, topY: ck.y - 0.4, x: ck.x - 1.3, on: true, carried: false };
    this.pilot = { x: home.x + S.doorM, y: 0, state: 'sit', climbT: 0, walk: 0, face: 1 };
    this.crew = { x: this.ladder.footX + SCRAMBLE.crewFromM, state: 'wait', face: -1, walk: 0 };
    this.stage = 'hut';
    this.t = 0;
    this.sirenAt = null;
    this.airborneAt = null;
    this.tanker = null;
    this.ref = { state: 'none', bounceT: 0, fuelIn: 0, athr: 0, contacts: 0, breaks: 0 };
    this.refuelled = false;
    this.input = 0;
  }

  get seated() { return this.pilot.state === 'in'; }
  get scrambleS() { return this.airborneAt != null && this.sirenAt != null ? this.airborneAt - this.sirenAt : null; }

  // The keys: before you're in, left / right walk the pilot and the jet gets nothing (brakes
  // on). Plugged into the tanker: the game holds your speed (refuel.assist).
  filterInput(input, dt) {
    const f = this.f, a = f.ac;
    if (!this.seated) {
      this.input = clamp(-input.pitch, -1, 1); // Right = nose down in flight = walk right
      return { pitch: 0, throttle: 0, brake: true, gun: false, throttleSet: null };
    }
    const R = SCRAMBLE.refuel, T = this.tanker;
    if (R.assist && T && this.ref.state === 'contact') {
      const p = this.receiver(), q = this.target();
      const behind = q.x - p.x;                    // m: + = the contact point is ahead of you
      const falling = T.vx - a.vel.x;              // m/s: + = it's pulling away
      this.ref.athr = clamp(this.ref.athr + behind * R.gainPerM * 0.5 * dt, 0, 1);
      const thr = clamp(this.ref.athr + behind * R.gainPerM + falling * R.dampPerMs, 0, a.data.afterburnerThreshold ?? 1);
      const help = clamp((q.y - p.y) * R.pitchPerM - a.vel.y * R.pitchPerMs, -R.pitchMax, R.pitchMax);
      return { ...input, pitch: clamp(input.pitch + help, -1, 1), throttle: 0, throttleSet: thr, brake: input.brake || (behind < -2 && falling < 0) };
    }
    return input;
  }

  step(dt) {
    const f = this.f, a = f.ac;
    this.t += dt;
    this.stepGround(dt);
    if (this.airborneAt == null && f.airborneOnce && !a.onGround) { this.airborneAt = f.time; f.emit('scrambleAirborne', { s: this.scrambleS }); }
    // Between the bandits: hold the second one and call the tanker in.
    const df = f.df;
    if (df && !this.refuelled && !this.tanker && df.phase === 'gap' && df.kills + df.escaped >= 1) {
      df.phase = 'hold';
      this.callTanker();
    }
    if (this.tanker) this.stepTanker(dt);
    if (this.tanker && !this.refuelled && !a.crashed && !a.shotDown) this.stepRefuel(dt);
  }

  // On the ground: the hut, the siren, the run, the ladder, the crewman.
  stepGround(dt) {
    const f = this.f, S = SCRAMBLE, P = this.pilot, L = this.ladder, C = this.crew;
    if (this.stage === 'hut' && this.t >= S.sitS) {
      this.stage = 'run';
      this.sirenAt = f.time;
      P.state = 'stand';
      f.emit('siren', { s: S.sirenS });
    }
    if (P.state === 'stand' || P.state === 'run') {
      const v = this.input * S.runMs;
      P.walk = this.input;
      if (this.input) P.face = Math.sign(this.input);
      P.x = clamp(P.x + v * dt, this.hutX - S.hutW / 2 + 1, L.footX);
      P.state = Math.abs(v) > 0.1 ? 'run' : 'stand';
      if (L.footX - P.x <= S.ladderReachM) { P.state = 'climb'; P.climbT = 0; P.x = L.footX; P.face = 1; f.emit('ladderClimb'); }
    } else if (P.state === 'climb') {
      P.climbT = Math.min(1, P.climbT + dt / S.climbS);
      P.x = L.footX + (L.topX - L.footX) * P.climbT;
      P.y = L.topY * P.climbT;
      if (P.climbT >= 1) {
        P.state = 'in';
        this.stage = 'crew';
        C.state = 'toLadder';
        f.emit('canopyClose');
      }
    }
    // The crewman: to the ladder foot, then away with it to the hut.
    if (C.state === 'toLadder') {
      C.face = Math.sign(L.footX + 0.6 - C.x) || -1;
      C.x += C.face * S.crewWalkMs * dt;
      C.walk = 1;
      if (Math.abs(C.x - (L.footX + 0.6)) < 0.15) { C.state = 'carry'; L.on = false; L.carried = true; f.emit('ladderAway'); }
    } else if (C.state === 'carry') {
      const to = this.ladder.footX - S.carryM;
      C.face = -1;
      C.x = Math.max(to, C.x - S.crewWalkMs * dt);
      L.x = C.x - 0.6;
      C.walk = 1;
      if (C.x <= to) { C.state = 'done'; C.walk = 0; C.face = 1; L.carried = false; L.x = to - 0.8; this.stage = 'go'; }
    } else C.walk = 0;
  }

  // --- the tanker ---
  callTanker() {
    const f = this.f, a = f.ac, T = SCRAMBLE.tanker;
    const vx = T.kt / KT;
    const x = a.pos.x + T.aheadM;
    this.tanker = { x, y: T.altM, vx, prev: { x, y: T.altM }, t: 0, boomExt: 0 };
    this.ref.state = 'join';
    f.say(`Splash one! Tanker is up at ${Math.round(T.altM * 3.281 / 100) * 100} ft, ${(T.aheadM / 1000).toFixed(1)} km ahead. Go get your gas!`, true);
    f.emit('tankerCalled');
  }

  stepTanker(dt) {
    const T = this.tanker;
    T.prev = { x: T.x, y: T.y };
    T.t += dt;
    T.x += T.vx * dt;
  }

  // A point on the tanker's art (texture px) in the world (it flies level).
  tankerPoint([tx, ty], T = this.tanker) {
    const P = SCRAMBLE.tanker.pivot, k = this.f.data.texM;
    return { x: T.x + (tx - P[0]) * k, y: T.y - (ty - P[1]) * k };
  }
  get boom() { return this.f.data.refuel?.kind === 'boom'; }
  // Your probe tip / receptacle in the world.
  receiver() { return this.f.ac.pointM(...this.f.data.refuel.point); }
  // Where you plug in: the basket at the end of the hose, or the boom tip (telescoped out
  // to its middle reach).
  target(T = this.tanker) {
    const K = SCRAMBLE.tanker;
    if (this.boom) {
      const r = this.tankerPoint(K.boomRoot, T), tip = this.tankerPoint(K.boomTip, T);
      const len = Math.hypot(tip.x - r.x, tip.y - r.y) || 1;
      const e = K.extendM * 0.5;
      return { x: tip.x + (tip.x - r.x) / len * e, y: tip.y + (tip.y - r.y) / len * e };
    }
    const pod = this.tankerPoint(K.podTail, T);
    const sw = Math.sin(T.t * Math.PI * 2 / K.swayS) * K.swayM;
    return { x: pod.x - Math.cos(K.hoseDeg * D2R) * K.hoseM, y: pod.y - Math.sin(K.hoseDeg * D2R) * K.hoseM + sw };
  }

  stepRefuel(dt) {
    const f = this.f, a = f.ac, R = SCRAMBLE.refuel, T = this.tanker, ref = this.ref;
    const p = this.receiver(), q = this.target();
    const dx = q.x - p.x, dy = q.y - p.y, dist = Math.hypot(dx, dy);
    const close = a.vel.x - T.vx; // m/s: + = you're closing on it
    this.dist = dist; this.dx = dx; this.dy = dy; this.close = close;
    ref.bounceT = Math.max(0, ref.bounceT - dt);
    const reach = this.boom ? R.boomContactM : R.contactM;
    if (ref.state === 'join') {
      if (dist < reach && ref.bounceT <= 0) {
        if (close > R.maxCloseMs) {
          ref.bounceT = R.bounceS; ref.breaks += 1;
          f.say(this.boom ? 'Too fast! Boom operator pulled it clear. Back off and come in SLOW!' : 'Too fast! The basket bounced off. Back off, come in slow!', true);
          f.emit('refuelBounce');
        } else {
          ref.state = 'contact'; ref.contacts += 1; ref.athr = a.throttle;
          f.say('Contact! Fuel flowing. Hold it steady. Steady!', true, `contact${ref.contacts}`);
          f.emit('refuelContact');
        }
      }
    } else if (ref.state === 'contact') {
      if (dist > R.holdM) {
        ref.state = 'join'; ref.breaks += 1; ref.bounceT = R.bounceS * 0.5;
        f.say('Disconnect! You drifted off. Back in, gently!', true);
        f.emit('refuelDisconnect');
        return;
      }
      const add = Math.min(f.data.fuelKg * R.fillPerS * dt, f.data.fuelKg - a.fuel);
      a.fuel += add; ref.fuelIn += add; f.extraFuel += add;
      if (a.fuel >= f.data.fuelKg - 0.5) this.refuelDone();
    }
  }

  refuelDone() {
    const f = this.f, df = f.df;
    this.ref.state = 'done';
    this.refuelled = true;
    f.say('Tanks full. Disconnect, clear right. Second bandit inbound, go get him!', true);
    f.emit('refuelDone');
    if (df && df.phase === 'hold') { df.phase = 'gap'; df.gapT = SCRAMBLE.nextBanditS; }
  }

  // Fill share for the HUD bar (0..1), while plugged in.
  get fill() { return this.f.ac.fuel / this.f.data.fuelKg; }

  // The big prompt box (HUD .taxicue): { t, s, go } or null (null: Flight's own).
  get cue() {
    const f = this.f, a = f.ac, ref = this.ref;
    if (this.stage === 'hut') return { t: 'ALERT HUT', s: 'STAND BY' };
    if (this.stage === 'run') {
      if (this.pilot.state === 'climb') return { t: 'CLIMBING IN', s: '', go: true };
      return { t: 'SCRAMBLE! SCRAMBLE!', s: 'RUN TO YOUR JET · →' };
    }
    if (this.stage === 'crew') return { t: 'STRAPPING IN', s: 'GROUND CREW: LADDER AWAY' };
    if (this.tanker && !this.refuelled && !a.crashed) {
      const R = SCRAMBLE.refuel;
      if (ref.state === 'contact') return { t: `REFUELLING ${Math.round(this.fill * 100)}%`, s: 'HOLD IT STEADY', go: true };
      if (ref.bounceT > 0) return { t: 'BACK OFF', s: 'COME IN SLOWER' };
      const d = this.dist ?? Infinity;
      if (d > R.guideM) {
        const ahead = this.tanker.x - a.pos.x;
        const alt = Math.round(SCRAMBLE.tanker.altM * 3.281 / 100) * 100;
        return { t: 'JOIN THE TANKER', s: ahead > 0 ? `${(ahead / 1000).toFixed(1)} KM AHEAD · ${alt} FT` : 'BEHIND YOU · SLOW DOWN' };
      }
      // Close in: which way to the basket / boom.
      const v = Math.abs(this.dy) > 1.2 ? (this.dy > 0 ? 'UP' : 'DOWN') : '';
      const h = this.dx > 1 ? (this.close > R.maxCloseMs * 0.8 ? 'SLOW DOWN' : 'FORWARD') : this.dx < -1 ? 'BACK' : '';
      return { t: [v, h].filter(Boolean).join(' · ') || 'HOLD', s: `${this.boom ? 'BOOM' : 'BASKET'} ${Math.round(Math.hypot(this.dx, this.dy))} M · CLOSING ${Math.round(this.close * 1.944)} KT` };
    }
    return null;
  }

  // Phase box text, or null (Flight's own).
  get phase() {
    if (this.stage === 'hut') return 'ALERT';
    if (this.stage === 'run' || this.stage === 'crew') return 'SCRAMBLE';
    if (this.tanker && !this.refuelled) return this.ref.state === 'contact' ? 'REFUELLING' : 'TANKER JOIN-UP';
    return null;
  }
}
