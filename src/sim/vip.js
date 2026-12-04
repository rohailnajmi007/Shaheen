// VIP flying (src/data/vip.js): the Air Marshal's comfort. Starts at 100 %; each step the
// roughness (felt G, fore-aft push, climb / sink rate, attitude, jerky pitch, stall)
// drains it; a touchdown costs by its grade. Never refills. No DOM.
import { VIP } from '../data/vip.js';
import { G } from './aircraft.js';

const R2D = 180 / Math.PI;
const over = (v, free, step) => (v > free ? (v - free) / step : 0);

export class Vip {
  constructor(flight) {
    this.f = flight;
    this.comfort = 100;
    this.rough = 0;          // this step's roughness (0 = smooth)
    this.why = null;         // worst kind right now (VIP.labels key)
    this.shownWhy = null;    // what the card shows (held showS after it stops)
    this.whyT = 0;
    this.settle = 0;         // after a touchdown: G not counted for a moment
    this.said = new Set();
    this.lost = {};          // comfort lost per kind (result screen)
    this.prevVel = null;
  }

  // Felt push along the cabin (G): + = pressed back into the seat.
  surgeG(dt) {
    const a = this.f.ac;
    const v = { x: a.vel.x, y: a.vel.y };
    const pv = this.prevVel || v;
    this.prevVel = v;
    const ax = (v.x - pv.x) / dt, ay = (v.y - pv.y) / dt;
    const along = ax * Math.cos(a.pitch) + ay * Math.sin(a.pitch);
    // Gravity along the floor: nose up you lean back, as with a push forward.
    return (along + G * Math.sin(a.pitch)) / G;
  }

  step(dt) {
    const f = this.f, a = f.ac, C = VIP.comfort;
    if (a.crashed || f.state === 'done') return;
    const surge = this.surgeG(dt);
    this.settle = Math.max(0, this.settle - dt);
    const parts = {};
    if (a.engineOn || !a.onGround) {
      if (this.settle <= 0) parts.g = over(Math.abs(a.gLoad - 1), C.gFree, C.gStep);
      parts.surge = this.settle <= 0 ? over(Math.abs(surge), C.surgeFree, C.surgeStep) : 0;
    }
    if (!a.onGround) {
      const vs = a.vsFpm;
      parts.climb = over(vs, C.climbFpm, C.fpmStep);
      const sinkFree = a.altFt < C.lowFt ? C.lowDescentFpm : C.descentFpm;
      parts.descent = over(-vs, sinkFree, C.fpmStep);
      const p = a.pitch * R2D;
      if (Math.abs(p) > 90) parts.inverted = C.inverted;
      else {
        parts.pitchUp = over(p, C.pitchUpDeg, C.pitchStepDeg);
        parts.pitchDown = over(-p, -C.pitchDownDeg, C.pitchStepDeg);
      }
      parts.rate = over(Math.abs(a.pitchRate) * R2D, C.rateFreeDeg, C.rateStepDeg);
      if (a.stalled) parts.stall = C.stall;
      if (a.speedKt > f.data.maxSpeedKt * 1.02) parts.overspeed = C.overspeed;
    }
    let sum = 0, worst = null, wv = 0;
    for (const [k, v] of Object.entries(parts)) { sum += v; if (v > wv) { wv = v; worst = k; } }
    this.rough = Math.min(sum, C.maxRough);
    this.why = this.rough > 0.02 ? worst : null;
    if (this.why) { this.shownWhy = this.why; this.whyT = C.showS; }
    else if ((this.whyT -= dt) <= 0) this.shownWhy = null;
    if (this.rough > 0) {
      const loss = Math.min(this.comfort, C.drainPerS * this.rough * dt);
      this.comfort -= loss;
      this.lost[worst] = (this.lost[worst] || 0) + loss;
      if (this.rough > 0.25) this.remark(worst);
    }
    this.markRemarks();
  }

  // Touchdown: grade 0-3 (PERFECT .. HARD); bounced: it hopped back up.
  touchdown(grade, bounced) {
    const C = VIP.comfort;
    const loss = Math.min(this.comfort, C.touchdown[grade] + (bounced ? C.bounce : 0));
    this.comfort -= loss;
    if (loss > 0) this.lost.touchdown = (this.lost.touchdown || 0) + loss;
    this.settle = C.settleS;
    this.prevVel = null;
    if (!this.said.has('landed')) { this.said.add('landed'); this.say(VIP.says.landed[grade]); }
  }

  // The jet hopped back up after touching down.
  bounced() {
    const loss = Math.min(this.comfort, VIP.comfort.bounce);
    this.comfort -= loss;
    this.lost.touchdown = (this.lost.touchdown || 0) + loss;
  }

  remark(kind) {
    if (this.said.has(kind) || !VIP.says[kind]) return;
    this.said.add(kind);
    this.say(VIP.says[kind]);
  }
  markRemarks() {
    for (const [pct, line] of VIP.says.marks) {
      const k = `m${pct}`;
      if (this.comfort < pct && !this.said.has(k)) { this.said.add(k); this.say(line); }
    }
  }
  say(line) { this.f.say(`${VIP.passenger}: ${line}`, true); }

  get pct() { return Math.max(0, Math.round(this.comfort)); }
  get label() { return this.shownWhy ? VIP.labels[this.shownWhy] : null; }
}

