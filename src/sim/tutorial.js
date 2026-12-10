// Tutorial lesson (src/data/tutorial.js): one step at a time. Flight shows the step's
// order on screen (cue) and lets the instructor say its line once. No DOM.
import { TUTORIAL } from '../data/tutorial.js';

export class Tutorial {
  constructor(flight, lesson) {
    this.f = flight;
    this.lesson = lesson;
    this.i = 0;           // current step
    this.t = 0;           // time in this step
    this.okT = 0;         // "GOOD!" timer (shown before the next step's order)
    this.holdT = 0;       // level-flight hold
    this.doneAt = null;   // lesson complete (time)
    this.complete = false;
    this.startStore = null;
  }

  get cur() { return this.lesson.steps[this.i] || null; }
  get count() { return this.lesson.steps.length; }

  // Air start (lessons that skip the take-off): called by Flight once the world is built.
  airStart() {
    const L = this.lesson.air, f = this.f, a = f.ac;
    if (!L) return;
    let x;
    if (L.beforeM != null) x = f.dest.x - L.beforeM;
    else if (f.mode === 'strike') x = f.objectives[0].x + L.aheadM;
    else if (f.df) x = f.df.fightX + L.aheadM;
    else x = L.aheadM;
    a.setAirborne(x, L.altFt / 3.281, L.kt / 1.944, 0.75);
    if (f.mode === 'strike') a.bombsLeft = f.data.bombCount;
    f.taxi.done = true; f.taxi.doneAt = -99;
    f.state = 'flying';
    f.airborneOnce = true;
  }

  check(s, dt) {
    const f = this.f, a = f.ac;
    switch (s.check) {
      case 'engine': return a.engineOn;
      case 'cleared': return f.taxi.done;
      case 'airborne': return f.airborneOnce && !a.onGround && a.altFt > 30;
      case 'gearUp': return !a.gearDown;
      case 'gearDown': return a.gearDown;
      case 'altAbove': return a.altFt >= s.ft;
      case 'altBelow': return a.altFt <= s.ft;
      case 'level': this.holdT = Math.abs(a.vsFpm) < s.maxFpm ? this.holdT + dt : 0; return this.holdT >= s.holdS;
      case 'throttleBack': return a.throttle <= s.max;
      case 'slowBelow': return a.speedKt <= s.kt;
      case 'near': return f.dest.x - a.pos.x < s.m && a.altFt < s.ft;
      case 'landed': return f.state === 'rollout' || (f.state === 'done' && f.result?.grade !== 'CRASH');
      case 'stopped': return (f.state === 'rollout' && a.speedKt < 3) || (f.state === 'done' && f.result?.grade !== 'CRASH');
      case 'wait': return this.t >= s.s;
      case 'locked': return (f.data.weaponIsMissile ? f.missileState() === 'locked' : !!f.bombImpact()?.onTarget) || this.fired();
      case 'fired': return this.fired();
      case 'targets': return f.objectives.every((t) => !t.alive);
      case 'flares': return f.cb.stats.cmUsed > 0;
      case 'bandit': return !!f.df?.b && Math.hypot(f.df.b.pos.x - a.pos.x, f.df.b.pos.y - a.pos.y) < 2500;
      case 'aamLocked': return !!f.df?.locked || this.aamFired();
      case 'aamFired': return this.aamFired();
      case 'kill': return (f.df?.kills || 0) >= 1;
      case 'rotor': return a.rpm >= 0.97;
      case 'hover': this.holdT = !a.onGround && Math.abs(a.vsFpm) < s.maxFpm && a.speedKt < s.kt ? this.holdT + dt : 0; return this.holdT >= s.holdS;
      case 'fastAbove': return a.speedKt >= s.kt;
      case 'facing': return a.facing === s.dir;
      default: return true;
    }
  }
  fired() { return this.f.ac.bombsLeft < this.f.data.bombCount; }
  aamFired() { const df = this.f.df; return !!df && df.missiles < (df.aamType ? this.f.data.aam.count : 0); }

  step(dt) {
    const f = this.f;
    if (this.complete || f.ac.crashed) return;
    this.t += dt;
    if (this.lesson.intro && f.time < this.lesson.intro.introS) { this.t = 0; return; } // the welcome first
    if (f.mode === 'strike') this.keepStrikeGoing();
    if (this.okT > 0) { this.okT -= dt; if (this.okT <= 0) this.announce(); return; }
    const s = this.cur;
    if (!s) return;
    // The lesson's goal reached early (a kill before the lock step, say): done.
    const last = this.lesson.steps[this.count - 1];
    const goal = s !== last && last.check !== 'wait' && this.check(last, 0);
    if (goal || this.check(s, dt)) {
      if (goal) this.i = this.count - 1;
      this.i += 1; this.t = 0; this.holdT = 0;
      f.emit('tutStep', { n: this.i });
      if (this.i >= this.count) { this.complete = true; this.doneAt = f.time; f.emit('tutDone'); }
      else this.okT = TUTORIAL.goodS;
    }
  }

  // Air to ground lesson: never stuck. Out of weapons with targets left: rearmed. Flown
  // past them: brought round for another run (from the lesson's start distance).
  keepStrikeGoing() {
    const f = this.f, a = f.ac, L = this.lesson.air;
    const live = f.objectives.filter((t) => t.alive);
    if (!live.length || f.weapons.length) return;
    if (a.bombsLeft <= 0) { a.bombsLeft = f.data.bombCount; this.flashCue('REARMED', 'GO AGAIN'); }
    const lastX = Math.max(...live.map((t) => t.x)), firstX = Math.min(...live.map((t) => t.x));
    if (L && a.pos.x > lastX + TUTORIAL.strikePastM) {
      a.setAirborne(firstX + L.aheadM, L.altFt / 3.281, L.kt / 1.944, 0.75);
      this.flashCue('ROUND AGAIN', 'HAVE ANOTHER GO');
      f.emit('tutReposition');
    }
  }

  // The tutorial talks only through its orders (owner 2026-12-04): nothing to announce.
  announce() {}
  flashCue(t, s) { this.flash = { t, s, until: this.f.time + TUTORIAL.flashS }; }

  // The key line, with the jet's rotate speed or where the bandit is filled in.
  how(s) {
    const f = this.f, a = f.ac;
    if (s.how === '{bandit}') {
      const b = f.df?.b;
      if (!b) return 'HE\'S COMING · FLY LEVEL';
      const dx = b.pos.x - a.pos.x, d = Math.hypot(dx, b.pos.y - a.pos.y);
      const km = d < 1000 ? `${Math.round(d)} M` : `${(d / 1000).toFixed(1)} KM`;
      return dx > 0 ? `AHEAD OF YOU · ${km}` : `BEHIND YOU · ${km} · SLOW DOWN, LET HIM PASS`;
    }
    return s.how.replace('{rotate}', Math.round(f.data.rotateKt));
  }

  // The order on screen (HUD prompt): { t, s, go }.
  get cue() {
    if (this.complete) return { t: 'LESSON COMPLETE', s: this.lesson.name.toUpperCase(), go: true };
    const I = this.lesson.intro;
    if (I && this.f.time < I.introS) return { t: I.t, s: I.s, go: true };
    if (this.flash && this.f.time < this.flash.until) return { t: this.flash.t, s: this.flash.s };
    if (this.okT > 0) return { t: 'GOOD!', s: '', go: true };
    const s = this.cur;
    return s ? { t: s.do, s: this.how(s) } : null;
  }
  get phase() { return `STEP ${Math.min(this.i + 1, this.count)} / ${this.count}`; }
}
