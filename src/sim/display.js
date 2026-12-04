// Aerobatics: Sherdils display (owner 2026-12-04). Numbers and figures: src/data/display.js.
// The lead is a normal Aircraft flown by an autopilot (same flight model as you), so
// whatever he does your jet can do too. No. 3 and No. 4 sit exactly in their slots in
// his frame (drawn only); you (No. 2) fly your own slot. Scored while his smoke is on:
// how close you stay to the slot, and whether your smoke matches his. No DOM.
import { Aircraft, KT } from './aircraft.js';
import { DISPLAY, FIGURES, BREAK_PATHS } from '../data/display.js';

const D2R = Math.PI / 180;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const wrap = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
// Smooth wander in -1..1: two slow sines (period s, phase rad).
const wander = (t, period, ph) => 0.62 * Math.sin((t / period) * Math.PI * 2 + ph) + 0.38 * Math.sin((t / (period * 0.53)) * Math.PI * 2 + ph * 1.7);

// A point in a jet's own frame (m: x along the nose, y up) in the world.
export function framePoint(pos, pitch, [lx, ly]) {
  const c = Math.cos(pitch), s = Math.sin(pitch);
  return { x: pos.x + lx * c - ly * s, y: pos.y + lx * s + ly * c };
}

export class Display {
  constructor(flight) {
    this.f = flight;
    const runway = flight.bases[0];
    this.showX = runway.x + runway.runwayM / 2; // show centre: the middle of the runway
    this.lead = new Aircraft(flight.data);
    this.figures = FIGURES;
    this.fi = -1;            // figure index
    this.scores = [];        // per figure: { name, slot, smoke, pct }
    this.fade = 0;           // 0 clear .. 1 black (renderer)
    this.fadePhase = null;   // 'out' | 'black' | 'in' | null
    this.fadeT = 0;
    this.card = null;        // between figures: { title, sub } (HUD)
    this.repoN = 0;          // bumps on every reposition (renderer clears the smoke)
    this.wing = {};          // No. 3 / No. 4 after the break (free flying)
    this.leadSmoke = false;
    this.broken = false;
    this.over = false;
    this.lostT = 0;
    this.err = 0;            // your distance from the slot now (m)
    // Each jet's own wander (drawn only): random phases; wingmen's lagging pitch.
    this.wob = {};
    for (const id of ['lead', 'three', 'four']) this.wob[id] = { ph: [0, 1, 2].map(() => Math.random() * Math.PI * 2), lagPitch: 0 };
    this.startFigure(0);
  }

  get figure() { return this.figures[this.fi]; }
  get seg() { return this.figure.segs[this.si]; }
  // Live score of the figure in progress (HUD).
  get livePct() { return this.slotT > 0 ? Math.round(this.slotSum / this.slotT * 100) : null; }
  get inSlot() { return this.err <= DISPLAY.tightM * 2; }

  // Put the team on the run-in of figure i, you in your slot.
  startFigure(i) {
    const fig = this.figures[i];
    const f = this.f, a = f.ac, L = this.lead;
    this.fi = i;
    L.setAirborne(this.showX + fig.startM, fig.altM, fig.kt / KT, 0.8);
    L.pitchRate = 0;
    const p = this.slot('two');
    a.setAirborne(p.x, p.y, fig.kt / KT, 0.8);
    a.pitch = L.pitch; a.pitchRate = 0; a.elevator = 0; a.stalled = false; a.gLoad = 1; a.blackout = 0; a.redout = 0;
    a.fuel = Math.max(a.fuel, f.data.fuelKg * 0.6);
    f.prev = f.snap();
    this.prev = this.snapLead();
    f.smokeOn = false;
    this.leadSmoke = false;
    this.wing = {};
    for (const w of Object.values(this.wob)) w.lagPitch = L.pitch;
    this.broken = false;
    this.si = -1;
    this.slotSum = 0; this.slotT = 0;
    this.smokeOk = 0; this.smokeT = 0; this.smokeGrace = 0;
    this.lostT = 0;
    this.cmd = null; this.cmdT = 0; this.tick = null; this.corr = 0;
    this.repoN++;
    this.nextSeg();
  }

  nextSeg() {
    this.si++;
    const s = this.seg;
    if (!s) return;
    const L = this.lead;
    this.segT = 0;
    this.turned = 0;
    this.holdAlt = s.altM === null ? L.pos.y : s.altM ?? this.figure.altM;
    this.holdKt = s.kt ?? this.figure.kt;
    if (s.smoke != null && s.smoke !== this.leadSmoke) {
      this.leadSmoke = s.smoke;
      this.smokeGrace = DISPLAY.smokeGraceS;
      this.f.emit('teamSmoke', { on: s.smoke });
    }
    if (s.thr != null) this.thr = s.thr;
    if (s.k === 'break') this.breakUp();
    if (s.cue) { this.cmd = s.cue; this.cmdT = 0; this.tick = null; this.f.emit('cue', { n: 0 }); }
  }

  // Your slot (or No. 3 / No. 4's) in the lead's frame, now.
  slot(id) { return framePoint(this.lead.pos, this.lead.pitch, DISPLAY.slots[id]); }

  snapLead() { const L = this.lead; return { x: L.pos.x, y: L.pos.y, pitch: L.pitch, vx: L.vel.x, vy: L.vel.y, elevator: L.elevator }; }

  // The team for the renderer: lead and the two AI wingmen, between the last two steps.
  team(alpha) {
    const L = this.lead, p = this.prev || this.snapLead(), c = this.snapLead();
    const l = (k) => p[k] + (c[k] - p[k]) * alpha;
    const pitch = p.pitch + wrap(c.pitch - p.pitch) * alpha;
    const pos = { x: l('x'), y: l('y') };
    const base = { gearPos: 0, onGround: false, afterburner: 0, rpm: 1, propAngle: 0, bombsLeft: 0, engineOn: true, mach: 0, vx: l('vx'), vy: l('vy'), elevator: l('elevator') };
    // Imperfect formation (DISPLAY.wobble): each jet drifts a little on its own; the
    // wingmen hold their slots in the lead's frame as they see it, lagS late.
    const t = this.f.time, Wb = DISPLAY.wobble;
    const jiggle = (id, px, py, p, slot) => {
      const W = Wb[id], ph = this.wob[id].ph;
      const off = [slot[0] + W.posM[0] * wander(t, W.periodS[0], ph[0]), slot[1] + W.posM[1] * wander(t, W.periodS[1], ph[1])];
      const q = framePoint({ x: px, y: py }, p, off);
      return { x: q.x, y: q.y, pitch: p + W.pitchDeg * D2R * wander(t, W.periodS[2], ph[2]) };
    };
    const out = { lead: { ...base, ...jiggle('lead', pos.x, pos.y, pitch, [0, 0]), smoke: this.leadSmoke } };
    for (const id of ['three', 'four']) {
      const w = this.wing[id];
      if (w) {
        const wp = w.prev || w;
        const wpitch = wp.pitch + wrap(w.pitch - wp.pitch) * alpha;
        out[id] = { ...base, x: wp.x + (w.x - wp.x) * alpha, y: wp.y + (w.y - wp.y) * alpha, pitch: wpitch, vx: w.vx, vy: w.vy, smoke: true };
      } else {
        // Slot placed with the pitch this wingman has reacted to so far (lagPitch).
        out[id] = { ...base, ...jiggle(id, pos.x, pos.y, this.wob[id].lagPitch, DISPLAY.slots[id]), smoke: this.leadSmoke };
      }
    }
    return out;
  }

  // BREAK: No. 3 and No. 4 leave their slots and fly their own paths; scoring stops.
  breakUp() {
    this.broken = true;
    const L = this.lead;
    for (const id of ['three', 'four']) {
      const q = this.slot(id);
      const sp = L.speed * BREAK_PATHS[id].speed;
      this.wing[id] = { x: q.x, y: q.y, pitch: L.pitch, vx: Math.cos(L.pitch) * sp, vy: Math.sin(L.pitch) * sp, speed: sp, rate: BREAK_PATHS[id].rate * D2R };
    }
    this.breakT = 0;
    this.endFigureScore();
  }

  // Lead autopilot: stick for the wanted pitch rate (rad/s), throttle by segment.
  autopilot(dt) {
    const L = this.lead, s = this.seg, A = DISPLAY.autopilot, d = L.data;
    let rate = 0;
    const speed = Math.max(L.speed, 1);
    const holdPitch = (p) => clamp((p * D2R - L.pitch) * A.holdGain, -A.maxHoldRateDeg * D2R, A.maxHoldRateDeg * D2R);
    let thr = this.thr ?? 0.8;
    if (!s || s.k === 'level') {
      // Altitude hold: the climb angle that closes the height error, plus his angle of attack.
      const vs = clamp((this.holdAlt - L.pos.y) * A.altGain, -A.maxVsMs, A.maxVsMs);
      const gamma = Math.asin(clamp(vs / speed, -0.5, 0.5));
      const path = Math.atan2(L.vel.y, L.vel.x);
      const want = gamma + wrap(L.pitch - path);
      rate = clamp(wrap(want - L.pitch) * A.pitchGain, -A.maxLevelRateDeg * D2R, A.maxLevelRateDeg * D2R);
      thr = clamp(0.75 + (this.holdKt - L.speedKt) * A.speedGain, A.thrMin, A.thrMax);
    } else if (s.k === 'pull') rate = s.rate * D2R;
    else if (s.k === 'to') {
      const err = wrap(s.pitch * D2R - L.pitch);
      rate = Math.sign(s.rate) * Math.min(Math.abs(s.rate) * D2R, Math.abs(err) * A.holdGain + 0.02);
      if (Math.sign(err) !== Math.sign(s.rate)) rate = 0;
    } else if (s.k === 'hold') rate = holdPitch(s.pitch);
    else if (s.k === 'break') rate = holdPitch(88);
    const authority = clamp(speed / (d.rotateKt / KT), 0.25, 1);
    const stick = rate / (d.pitchRateDeg * D2R * authority);
    return { pitch: clamp(stick, -1, 1), throttle: 0, brake: false, gun: false, throttleSet: thr };
  }

  // Auto-throttle (DISPLAY.autoThrottle): your throttle and air brake hold your place
  // along his line (fore / aft in his frame); the nose is yours. Your own B still brakes.
  autoThrottle(input) {
    const a = this.f.ac, L = this.lead, A = DISPLAY.autoThrottle;
    if (this.broken || this.over || !a.controls) return input;
    const p = this.slot('two');
    const c = Math.cos(L.pitch), s = Math.sin(L.pitch);
    const behind = (p.x - a.pos.x) * c + (p.y - a.pos.y) * s;            // m: + = the slot is ahead of you
    const falling = (L.vel.x - a.vel.x) * c + (L.vel.y - a.vel.y) * s;   // m/s: + = he's pulling away
    const thr = clamp(L.throttle + behind * A.gainPerM + falling * A.dampPerMs, 0, 1);
    const brake = input.brake || (behind < -A.brakeAheadM && falling < 0);
    return { ...input, throttle: 0, throttleSet: thr, brake };
  }

  // Is the current segment done?
  segDone() {
    const s = this.seg, L = this.lead;
    if (!s) return false;
    if (s.k === 'level') return s.untilX != null ? L.pos.x - this.showX >= s.untilX : this.segT >= s.t;
    if (s.k === 'pull') return Math.abs(this.turned) >= s.turn * D2R;
    if (s.k === 'to') return Math.abs(wrap(s.pitch * D2R - L.pitch)) < 0.5 * D2R || Math.sign(wrap(s.pitch * D2R - L.pitch)) !== Math.sign(s.rate);
    if (s.k === 'hold') return this.segT >= s.t;
    if (s.k === 'break') return this.segT >= 0.6;
    return true;
  }

  step(dt) {
    const f = this.f, a = f.ac;
    this.stepFade(dt);
    if (this.over || f.state === 'done') return;
    // Lead.
    this.prev = this.snapLead();
    const before = this.lead.pitch;
    this.lead.step(dt, this.autopilot(dt));
    this.lead.events.length = 0;
    this.turned += wrap(this.lead.pitch - before);
    for (const id of ['three', 'four']) {
      const w = this.wob[id];
      w.lagPitch = wrap(w.lagPitch + wrap(this.lead.pitch - w.lagPitch) * (1 - Math.exp(-dt / DISPLAY.wobble[id].lagS)));
    }
    this.segT += dt;
    if (this.seg && this.segDone()) this.nextSeg();
    // Wingmen after the break.
    for (const w of Object.values(this.wing)) {
      w.prev = { x: w.x, y: w.y, pitch: w.pitch };
      w.pitch = wrap(w.pitch + w.rate * dt);
      w.vx = Math.cos(w.pitch) * w.speed; w.vy = Math.sin(w.pitch) * w.speed;
      w.x += w.vx * dt; w.y += w.vy * dt;
    }
    if (a.crashed || a.shotDown) return;
    // Your slot.
    const p = this.slot('two');
    this.err = Math.hypot(a.pos.x - p.x, a.pos.y - p.y);
    if (!this.broken && !this.fadePhase) this.score(dt);
    this.coach(dt);
    this.countdown(dt);
    this.checkCollision();
    // Figure finished: fade to the next one (or the end of the display).
    if (this.broken) {
      this.breakT += dt;
      if (this.breakT >= DISPLAY.endAfterBreakS && !this.fadePhase) this.finish();
    } else if (!this.seg && !this.fadePhase) {
      this.endFigureScore();
      this.beginFade();
    }
  }

  score(dt) {
    const a = this.f.ac;
    this.smokeGrace = Math.max(0, this.smokeGrace - dt);
    if (this.smokeGrace <= 0) {
      this.smokeT += dt;
      if (!!this.f.smokeOn === this.leadSmoke && a.engineOn) this.smokeOk += dt;
    }
    if (!this.leadSmoke) return; // the crowd only sees you while the smoke is on
    const S = DISPLAY;
    const q = clamp(1 - (this.err - S.tightM) / (S.looseM - S.tightM), 0, 1);
    this.slotSum += q * dt;
    this.slotT += dt;
  }

  endFigureScore() {
    if (this.scores.length > this.fi) return;
    const W = DISPLAY.weights;
    const slot = this.slotT > 0 ? this.slotSum / this.slotT : 0;
    const smoke = this.smokeT > 0 ? this.smokeOk / this.smokeT : 1;
    const pct = Math.round((W.slot * slot + W.smoke * smoke) * 100);
    this.scores.push({ id: this.figure.id, name: this.figure.name, slot: Math.round(slot * 100), smoke: Math.round(smoke * 100), pct });
    this.f.emit('figureDone', { pct });
  }

  // On-screen commands (owner 2026-12-04: big text at the top instead of the lead's radio
  // calls in the corner). Corrections: which way you are off your slot, in his frame,
  // with a little hysteresis so the text doesn't flicker (corr: -1 low, 1 high, 0 none).
  coach(dt) {
    const a = this.f.ac, S = DISPLAY, C = S.cue;
    this.cmdT += dt;
    this.lostT = this.err > S.lostM ? this.lostT + dt : 0;
    const L = this.lead;
    const c = Math.cos(L.pitch), s = Math.sin(L.pitch);
    const dx = a.pos.x - L.pos.x, dy = a.pos.y - L.pos.y;
    const up = -dx * s + dy * c - S.slots.two[1];
    if (Math.abs(up) > C.correctM) this.corr = Math.sign(up);
    else if (Math.abs(up) < C.clearM) this.corr = 0;
  }

  // Seconds until the next segment starts, when that's predictable (distance or time).
  get toNext() {
    const s = this.seg, L = this.lead;
    if (!s) return null;
    if (s.k === 'level' && s.untilX != null) return (s.untilX - (L.pos.x - this.showX)) / Math.max(L.vel.x, 1);
    if ((s.k === 'level' || s.k === 'hold') && s.t != null) return s.t - this.segT;
    return null;
  }

  // The countdown to the next command: a beep on 3, 2, 1 (the command itself beeps too).
  countdown() {
    const next = this.figure.segs[this.si + 1], rem = this.toNext;
    if (!next?.cue || rem == null || rem > DISPLAY.cue.leadS || this.fadePhase) return;
    const n = Math.ceil(rem);
    if (n !== this.tick && n > 0) { this.tick = n; this.f.emit('cue', { n }); }
  }

  // What the HUD writes big across the top: { big, small, tone } or null.
  // Order: the command just given, the countdown to the next, rejoin, smoke, high / low,
  // and what to keep doing through a long manoeuvre.
  get cue() {
    if (this.fadePhase || this.over || this.f.ac.crashed) return null;
    const C = DISPLAY.cue, f = this.f;
    if (this.cmd && this.cmdT < C.nowS) return { big: this.cmd, small: this.broken ? 'YOUR OWN WAY' : 'NOW', tone: 'now' };
    if (this.broken) return null;
    const next = this.figure.segs[this.si + 1], rem = this.toNext;
    if (next?.cue && rem != null && rem <= C.leadS) return { big: next.cue, small: `READY · ${Math.max(1, Math.ceil(rem))}`, tone: 'ready' };
    if (this.lostT > 1.5) return { big: 'REJOIN', small: 'FIND THE LEAD', tone: 'warn' };
    if (this.smokeGrace <= 0 && this.smokeT > 0 && !!f.smokeOn !== this.leadSmoke) return { big: this.leadSmoke ? 'SMOKE ON' : 'SMOKE OFF', small: 'PRESS SPACE', tone: 'warn' };
    if (this.corr) return { big: this.corr > 0 ? 'NOSE DOWN' : 'NOSE UP', small: this.corr > 0 ? 'TOO HIGH' : 'TOO LOW', tone: 'warn' };
    if (this.seg?.keep) return { big: this.seg.keep, small: '', tone: 'keep' };
    return null;
  }

  // Too close to the lead: mid-air. (No. 3 and No. 4 are off to the side in a real
  // diamond, so flying across them in the side view is not a collision.)
  checkCollision() {
    const a = this.f.ac, L = this.lead.pos;
    if (Math.hypot(a.pos.x - L.x, a.pos.y - L.y) < DISPLAY.collideM) this.f.crash('Mid-air collision with the lead.', -1);
  }

  beginFade() { this.fadePhase = 'out'; this.fadeT = 0; }

  stepFade(dt) {
    if (!this.fadePhase) { this.fade = 0; return; }
    const F = DISPLAY.fade;
    this.fadeT += dt;
    if (this.fadePhase === 'out') {
      this.fade = clamp(this.fadeT / F.outS, 0, 1);
      if (this.fadeT >= F.outS) {
        this.fadePhase = 'black'; this.fadeT = 0;
        const last = this.scores[this.scores.length - 1];
        const next = this.figures[this.fi + 1];
        this.card = { title: `${last.name} · ${last.pct}%`, sub: next ? `NEXT: ${next.name}` : '' };
        if (next) this.startFigure(this.fi + 1);
      }
    } else if (this.fadePhase === 'black') {
      this.fade = 1;
      if (this.fadeT >= F.blackS) { this.fadePhase = 'in'; this.fadeT = 0; }
    } else {
      this.fade = 1 - clamp(this.fadeT / F.inS, 0, 1);
      if (this.fadeT >= F.inS) { this.fadePhase = null; this.fade = 0; this.card = null; }
    }
  }

  // Average figure % (0-100).
  get average() { return this.scores.length ? Math.round(this.scores.reduce((s, x) => s + x.pct, 0) / this.figures.length) : 0; }

  finish() {
    this.over = true;
    this.f.finishDisplay();
  }

  // Phase box text.
  get phase() {
    if (this.broken) return 'BOMB BURST · BREAK';
    return `${this.figure.name.toUpperCase()} · ${this.fi + 1}/${this.figures.length}`;
  }
}
