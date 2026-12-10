// Combat rescue (CSAR, owner 2026-12-10; numbers: CSAR in src/data/rescue.js). No DOM.
// The downed pilot, the enemy squad walking toward them, the hoist cable (Space lowers /
// raises it), hooking on and winching up while the helicopter is steady, light gusts.
import { CSAR } from '../data/rescue.js';
import { KT } from './aircraft.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const moveToward = (v, to, d) => (Math.abs(to - v) <= d ? to : v + Math.sign(to - v) * d);
const rand = (a, b) => a + Math.random() * (b - a);
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export class Csar {
  constructor(flight) {
    const C = CSAR;
    this.f = flight;
    this.pilotX = flight.bases[0].x + C.pilotM;
    this.enemyX = this.pilotX + C.enemyStartM; // the squad's lead soldier
    this.rope = 0;        // cable out (m)
    this.ropeDir = 0;     // +1 lowering, -1 raising
    this.hooked = false;  // the pilot is on the hook
    this.hookRope = 0;    // cable out when the pilot hooked on
    this.winch = 0;       // 0..1 winched up
    this.aboard = false;
    this.aboardAt = null;
    this.leftS = null;    // seconds to spare (enemy) when the pilot was picked up
    this.steadyS = 0; this.unsteadyS = 0; // while winching
    this.gust = 0; this.gustTo = 0; this.gustAt = 0;
  }

  get hoist() { return this.f.ac.pointM(...this.f.data.hoist); }
  // The hook: below the hoist, trailing behind as you move; never below the ground.
  get tip() {
    const a = this.f.ac, R = CSAR.rope, h = this.hoist;
    const trail = clamp(a.vel.x * R.trail, -R.trailMaxM, R.trailMaxM) * Math.min(1, this.rope / 10);
    return { x: h.x - trail, y: Math.max(0, h.y - this.rope), hx: h.x, hy: h.y };
  }
  get steady() {
    const a = this.f.ac, S = CSAR.steady;
    return !a.onGround && Math.abs(a.vel.x) * KT < S.kt && Math.abs(a.vsFpm) < S.fpm;
  }
  // Seconds before the squad reaches the pilot.
  get enemyS() { return Math.max(0, (this.enemyX - this.pilotX - CSAR.enemyReachM) / CSAR.enemyMs); }
  get steadyPct() { const t = this.steadyS + this.unsteadyS; return t > 0 ? Math.round(100 * this.steadyS / t) : 0; }

  // Space: lower the cable, or raise it again (not with the pilot on it).
  toggleRope() {
    if (this.aboard || this.hooked || this.f.ac.onGround) return;
    this.ropeDir = this.ropeDir > 0 || (this.ropeDir === 0 && this.rope > 0) ? -1 : 1;
    this.f.emit('hoist', { down: this.ropeDir > 0 });
  }

  step(dt) {
    const C = CSAR, f = this.f, a = f.ac;
    // Light gusts: a sideways push, changing now and then, eased in.
    if (f.time >= this.gustAt) { this.gustTo = rand(-1, 1) * C.gust.maxMs2; this.gustAt = f.time + rand(...C.gust.changeS); }
    this.gust = moveToward(this.gust, this.gustTo, C.gust.rampMs3 * dt);
    a.windAx = this.gust;
    if (f.state === 'done') return;
    // The squad walks to the pilot (and stops there once the pilot is gone).
    this.enemyX = Math.max(this.pilotX + C.enemyReachM * 0.5, this.enemyX - C.enemyMs * dt);
    if (!this.hooked && !this.aboard && this.enemyS <= 0) { f.failMission('The enemy reached the pilot first.'); return; }
    // The cable.
    const h = this.hoist;
    if (this.ropeDir > 0) this.rope = Math.min(C.rope.maxM, this.rope + C.rope.lowerMs * dt);
    else if (this.ropeDir < 0) { this.rope = Math.max(0, this.rope - C.rope.lowerMs * dt); if (!this.rope) this.ropeDir = 0; }
    if (!this.hooked) this.rope = Math.min(this.rope, Math.max(0, h.y)); // it stops on the ground
    const steady = this.steady;
    // Hooking on: the hook low, next to the pilot, the helicopter steady.
    if (!this.hooked && !this.aboard && this.rope > 0) {
      const t = this.tip;
      if (t.y < C.rope.grabM && Math.abs(t.x - this.pilotX) < C.rope.reachM && steady) {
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
        this.leftS = this.enemyS;
        f.emit('aboard');
      }
    }
  }

  // Where the pilot is drawn: on the ground, or on the hook.
  get pilotPos() {
    if (this.aboard) return null;
    if (!this.hooked) return { x: this.pilotX, y: 0, hang: false };
    const t = this.tip, H = CSAR.look.personM;
    return { x: t.x, y: Math.max(0, t.y - H * 0.95), hang: true };
  }

  // On-screen order (HUD prompt) once airborne.
  get cue() {
    const C = CSAR, f = this.f, a = f.ac;
    const enemy = `ENEMY THERE IN ${mmss(this.enemyS)}`;
    if (this.aboard) {
      if (f.time - this.aboardAt < C.aboardCueS) return { t: 'PILOT ON BOARD', s: `GET OUT · FLY TO ${f.dest.short} AND LAND`, go: true };
      return null;
    }
    if (this.hooked) {
      if (this.steady) return { t: `WINCHING UP ${Math.round(this.winch * 100)}%`, s: 'HOLD STEADY', go: true };
      return { t: 'STEADY!', s: 'WINCH STOPPED · SLOW DOWN, HOLD YOUR HEIGHT' };
    }
    const dx = this.pilotX - a.pos.x;
    if (Math.abs(dx) > 400) return { t: 'FLY TO THE DOWNED PILOT', s: `${(Math.abs(dx) / 1000).toFixed(1)} KM ${dx > 0 ? 'AHEAD' : 'BEHIND'} · ${enemy}` };
    if (this.rope <= 0 && this.ropeDir <= 0) return { t: 'HOVER OVER THE PILOT', s: `LOW AND SLOW · THEN SPACE: CABLE DOWN · ${enemy}` };
    const t = this.tip, off = Math.round(this.pilotX - t.x);
    const low = t.y < C.rope.grabM;
    const where = Math.abs(off) >= C.rope.reachM ? `HOOK ${Math.abs(off)} M ${off > 0 ? 'SHORT' : 'PAST'}`
      : !low ? (this.rope >= C.rope.maxM ? 'FLY LOWER' : 'CABLE GOING DOWN') : 'HOLD STEADY';
    return { t: 'CABLE DOWN', s: `${where} · ${enemy}` };
  }
}
