// Sea rescue (owner 2026-12-12; numbers: SEA_RESCUE in src/data/rescue.js). No DOM.
// The pilot in a life raft riding the swell, the survival clock, the hoist cable (Space
// lowers / raises it), hooking on and winching up while the helicopter is steady, light
// gusts, and the frigate: its stern deck rises and falls; the rest of it is solid.
import { SEA_RESCUE } from '../data/rescue.js';
import { KT } from './aircraft.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const moveToward = (v, to, d) => (Math.abs(to - v) <= d ? to : v + Math.sign(to - v) * d);
const rand = (a, b) => a + Math.random() * (b - a);
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const TAU = Math.PI * 2;

// The frigate as the destination (in place of a base): x = the deck's stern end.
export function makeShip(x) {
  const K = SEA_RESCUE.ship;
  return { id: 'ship', ship: true, name: K.full, short: K.name, x: x + K.deck[0] * K.texM, runwayM: (K.deck[1] - K.deck[0]) * K.texM, leftX: x, visible: true, theme: 'opensea' };
}

export class SeaRescue {
  constructor(flight) {
    const C = SEA_RESCUE;
    this.f = flight;
    this.seaFromX = flight.bases[0].x + C.seaFromM;
    this.pilotX = flight.bases[0].x + C.pilotM;
    this.ship = flight.dest;   // makeShip (buildWorld)
    this.rope = 0;        // cable out (m)
    this.ropeDir = 0;     // +1 lowering, -1 raising
    this.hooked = false;  // the pilot is on the hook
    this.hookRope = 0;    // cable out when the pilot hooked on
    this.winch = 0;       // 0..1 winched up
    this.aboard = false;
    this.aboardAt = null;
    this.leftS = null;    // the pilot's time to spare when picked up
    this.steadyS = 0; this.unsteadyS = 0; // while winching
    this.gust = 0; this.gustTo = 0; this.gustAt = 0;
    flight.ac.floorAt = (x) => this.floorAt(x);
  }

  // --- the sea and the ship ---
  // Swell height (m) at x now.
  swellAt(x, t = this.f.time) { const S = SEA_RESCUE.swell; return S.ampM * Math.sin(TAU * (t / S.periodS - x / S.lengthM)); }
  get heave() { const H = SEA_RESCUE.ship.heave; return H.ampM * Math.sin(TAU * this.f.time / H.periodS); }
  get heaveVel() { const H = SEA_RESCUE.ship.heave; return H.ampM * TAU / H.periodS * Math.cos(TAU * this.f.time / H.periodS); }
  // Height above the sea (m) of a sprite row, with the heave.
  shipY(row) { const K = SEA_RESCUE.ship; return (K.h - row) * K.texM - K.sinkM + this.heave; }
  get deckY() { return this.shipY(SEA_RESCUE.ship.deck[2]); }
  get deckRising() { return this.heaveVel > 0; }
  onDeck(x) { return x >= this.ship.x && x <= this.ship.x + this.ship.runwayM; }
  // Top of the ship's solid outline at x (m above the sea), or null off the ship.
  shipTop(x) {
    const K = SEA_RESCUE.ship, px = (x - this.ship.leftX) / K.texM;
    if (px < K.deck[0] || px >= K.skyline.length * K.skyBin) return null; // behind the stern: only the ensign
    if (px <= K.deck[1]) return this.deckY; // the stern deck (its rail left out)
    return this.shipY(K.skyline[Math.floor(px / K.skyBin)]);
  }
  // What the helicopter stands on at x: land up to the coast, the deck, else the sea.
  floorAt(x) {
    if (x < this.seaFromX) return { y: 0, vy: 0 };
    if (this.onDeck(x)) return { y: this.deckY, vy: this.heaveVel, deck: true };
    return { y: 0, vy: 0, water: true };
  }
  get raftY() { return this.swellAt(this.pilotX); }

  get hoist() { return this.f.ac.pointM(...this.f.data.hoist); }
  // The hook: below the hoist, trailing behind as you move; never below the sea / the deck.
  get tip() {
    const a = this.f.ac, R = SEA_RESCUE.rope, h = this.hoist;
    const trail = clamp(a.vel.x * R.trail, -R.trailMaxM, R.trailMaxM) * Math.min(1, this.rope / 10);
    const x = h.x - trail, floor = this.floorAt(x).y;
    return { x, y: Math.max(floor, h.y - this.rope), hx: h.x, hy: h.y };
  }
  get steady() {
    const a = this.f.ac, S = SEA_RESCUE.steady;
    return !a.onGround && Math.abs(a.vel.x) * KT < S.kt && Math.abs(a.vsFpm) < S.fpm;
  }
  // Seconds the pilot can still hold on.
  get leftNow() { return Math.max(0, SEA_RESCUE.survivalS - this.f.time); }
  get steadyPct() { const t = this.steadyS + this.unsteadyS; return t > 0 ? Math.round(100 * this.steadyS / t) : 0; }

  // Space: lower the cable, or raise it again (not with the pilot on it).
  toggleRope() {
    if (this.aboard || this.hooked || this.f.ac.onGround) return;
    this.ropeDir = this.ropeDir > 0 || (this.ropeDir === 0 && this.rope > 0) ? -1 : 1;
    this.f.emit('hoist', { down: this.ropeDir > 0 });
  }

  step(dt) {
    const C = SEA_RESCUE, f = this.f, a = f.ac;
    // Light gusts: a sideways push, changing now and then, eased in.
    if (f.time >= this.gustAt) { this.gustTo = rand(-1, 1) * C.gust.maxMs2; this.gustAt = f.time + rand(...C.gust.changeS); }
    this.gust = moveToward(this.gust, this.gustTo, C.gust.rampMs3 * dt);
    a.windAx = this.gust;
    if (f.state === 'done') return;
    if (!this.hooked && !this.aboard && this.leftNow <= 0) { f.failMission('Too late. The pilot could not hold on any longer.'); return; }
    // Flying into the ship: the helicopter's wheels, or the rotor disc, inside its outline.
    if (!a.onGround && !a.crashed) {
      const top = this.shipTop(a.pos.x);
      if (top != null && !this.onDeck(a.pos.x) && a.pos.y < top) { f.crash('Flew into the ship.', -1); return; }
      const hub = a.pointM(...f.data.rotor.hub), r = f.data.rotor.r * f.data.texM;
      for (let k = -1; k <= 1; k += 0.25) {
        const t = this.shipTop(hub.x + k * r);
        if (t != null && hub.y < t + 0.3) { f.crash('The rotor hit the ship.', -1); return; }
      }
    }
    // The cable.
    const h = this.hoist;
    if (this.ropeDir > 0) this.rope = Math.min(C.rope.maxM, this.rope + C.rope.lowerMs * dt);
    else if (this.ropeDir < 0) { this.rope = Math.max(0, this.rope - C.rope.lowerMs * dt); if (!this.rope) this.ropeDir = 0; }
    if (!this.hooked) this.rope = Math.min(this.rope, Math.max(0, h.y - this.floorAt(h.x).y)); // it stops on the water
    const steady = this.steady;
    // Hooking on: the hook low over the raft, the helicopter steady.
    if (!this.hooked && !this.aboard && this.rope > 0) {
      const t = this.tip;
      if (t.y < this.raftY + C.rope.grabM && Math.abs(t.x - this.pilotX) < C.rope.reachM && steady) {
        this.hooked = true; this.hookRope = this.rope; this.ropeDir = 0;
        f.emit('hooked');
      }
    }
    // Winching up while steady.
    if (this.hooked) {
      if (steady) { this.winch = Math.min(1, this.winch + dt / C.winchS); this.steadyS += dt; } else this.unsteadyS += dt;
      this.rope = this.hookRope * (1 - this.winch);
      if (this.winch >= 1) {
        this.hooked = false; this.aboard = true; this.aboardAt = f.time; this.rope = 0;
        this.leftS = this.leftNow;
        f.emit('aboard');
      }
    }
  }

  // Where the pilot is drawn: in the raft, or on the hook.
  get pilotPos() {
    if (this.aboard) return null;
    if (!this.hooked) return { x: this.pilotX, y: this.raftY, hang: false };
    const t = this.tip, H = SEA_RESCUE.look.personM;
    return { x: t.x, y: t.y - H * 0.95, hang: true };
  }

  // On-screen order (HUD prompt) once airborne.
  get cue() {
    const C = SEA_RESCUE, f = this.f, a = f.ac;
    const left = `PILOT HOLDS ON ${mmss(this.leftNow)}`;
    if (this.aboard) {
      if (f.time - this.aboardAt < C.aboardCueS) return { t: 'PILOT ON BOARD', s: `FLY TO ${this.ship.short} · LAND ON THE STERN DECK`, go: true };
      const dx = this.ship.x - a.pos.x;
      if (Math.abs(dx) < 600 && f.state === 'flying') return { t: 'LAND ON THE DECK', s: `DECK ${this.deckRising ? 'RISING ↑' : 'FALLING ↓'} · SLOW, SOFT, CLEAR OF THE HANGAR` };
      return null;
    }
    if (this.hooked) {
      if (this.steady) return { t: `WINCHING UP ${Math.round(this.winch * 100)}%`, s: 'HOLD STEADY', go: true };
      return { t: 'STEADY!', s: 'WINCH STOPPED · SLOW DOWN, HOLD YOUR HEIGHT' };
    }
    const dx = this.pilotX - a.pos.x;
    if (Math.abs(dx) > 400) return { t: 'FLY TO THE PILOT IN THE SEA', s: `${(Math.abs(dx) / 1000).toFixed(1)} KM ${dx > 0 ? 'AHEAD' : 'BEHIND'} · ${left}` };
    if (this.rope <= 0 && this.ropeDir <= 0) return { t: 'HOVER OVER THE RAFT', s: `LOW AND SLOW · THEN SPACE: CABLE DOWN · ${left}` };
    const t = this.tip, off = Math.round(this.pilotX - t.x);
    const low = t.y < this.raftY + C.rope.grabM;
    const where = Math.abs(off) >= C.rope.reachM ? `HOOK ${Math.abs(off)} M ${off > 0 ? 'SHORT' : 'PAST'}`
      : !low ? (this.rope >= C.rope.maxM ? 'FLY LOWER' : 'CABLE GOING DOWN') : 'HOLD STEADY';
    return { t: 'CABLE DOWN', s: `${where} · ${left}` };
  }
}
