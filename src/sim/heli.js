// Helicopter flight model (owner 2026-12-10). No DOM.
// Controls (owner): hold Up = rotor lift (collective up); let go = the lift drops and the
// helicopter sinks, slowly. Right = lean forward and fly on; Left = lean back: slow down,
// then fly slowly backwards. It always faces right (owner 2026-12-10: no turning round).
// No Down key. No hover assist (owner: realistic): it keeps drifting and sinking unless
// you fly it. The lean comes on and goes off slowly and smoothly, never overshooting
// (owner 2026-12-10: the quick, bouncy lean looked cartoonish).
//
// Forces, per unit mass: rotor thrust T = g x lift (lift = liftIdle..liftMax with the
// collective, x rotor rpm squared) along the tilted disc; drag against the motion,
// horizontal sized so maxSpeedKt is the top speed at maxTiltDeg, vertical so a helicopter
// with the collective down sinks at sinkMs at most. The body's pitch shows the disc tilt.
// pos.x / vel.x are world (+x = right, the way the jets fly).
import { Aircraft, G, KT } from './aircraft.js';

const D2R = Math.PI / 180;
const FLAT = { y: 0, vy: 0 };
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const moveToward = (v, to, d) => (Math.abs(to - v) <= d ? to : v + Math.sign(to - v) * d);

export class Heli extends Aircraft {
  reset(x = 60) {
    super.reset(x);
    this.collective = 0;  // 0..1: Up held
    this.cyclic = 0;      // -1 left .. +1 right (the keys)
    this.tilt = 0;        // rotor disc tilt, world frame (rad, + = toward +x)
    this.tiltVel = 0;     // its rate (rad/s)
    this.rotorAngle = 0;  // main rotor (rad)
    this.tailAngle = 0;   // tail rotor (rad)
    this.touchVx = 0;     // horizontal speed at the last touchdown (m/s)
    this.windAx = 0;      // gusts (rescue missions): sideways push (m/s^2), set by the mission
    // What it stands on at x: { y (m), vy (m/s, a heaving ship's deck), water, deck }; set by
    // the mission (sea rescue). null: flat ground at y = 0.
    this.floorAt = null;
    this.floor = FLAT;    // the floor under it now
  }

  get heli() { return true; }
  get speed() { return Math.hypot(this.vel.x, this.vel.y); }
  get gearWarning() { return false; }
  get airbrakeOut() { return false; }
  get afterburner() { return 0; }
  // Rotor lift as a share of the weight (1 = hovers).
  get liftShare() { const d = this.data; return lerp(d.liftIdle, d.liftMax, this.collective) * this.rpm * this.rpm; }

  toggleGear() {}
  autoFlaps() {}
  setAirborne(x, y, speedMs) {
    this.pos = { x, y };
    this.vel = { x: speedMs, y: 0 };
    this.prevVel = { x: speedMs, y: 0 };
    this.onGround = false;
    this.engineOn = true; this.rpm = 1; this.collective = 0.5;
  }

  step(dt, input) {
    super.step(dt, input);
    const d = this.data;
    this.rotorAngle = (this.rotorAngle + this.rpm * d.rotor.revS * Math.PI * 2 * dt) % (Math.PI * 2);
    this.tailAngle = (this.tailAngle + this.rpm * d.tailRotor.revS * Math.PI * 2 * dt) % (Math.PI * 2);
  }

  readControls(dt, input) {
    const d = this.data;
    const up = this.controls && (input.throttle > 0 || (input.throttleSet != null && input.throttleSet > 0.5));
    this.collective = moveToward(this.collective, up ? 1 : 0, dt / d.collectiveS);
    this.cyclic = this.controls ? clamp(-input.pitch, -1, 1) : 0; // Left key = pitch +1 = lean back
    this.throttle = lerp(d.idleThrottle, 1, this.collective); // fuel burn, gauges, sound
    this.braking = false; // the wheel brakes work by themselves (groundBrake)
    this.stick = 0;
  }

  updatePitch(dt) {
    const d = this.data;
    if (this.onGround) {
      // On the wheels (owner 2026-12-12): no free lean, it rocks on them. Right lifts the
      // rear wheels onto the front ones, Left the front onto the rear, further the more the
      // rotor carries; let go and it settles back onto all its wheels.
      const light = clamp((this.liftShare - d.rockFrom) / (1 - d.rockFrom), 0, 1);
      const target = this.cyclic * (this.cyclic > 0 ? d.rockFwdDeg : d.rockBackDeg) * D2R * light;
      const out = target !== 0 && Math.sign(target) === Math.sign(target - this.tilt);
      this.tilt = moveToward(this.tilt, target, (out ? d.rockRateDeg : d.settleRateDeg) * D2R * dt);
      this.tiltVel = 0;
    } else {
      // Lean: forward up to maxTiltDeg, back up to backTiltDeg. The lean rate builds up
      // (tiltAccelDeg), never passes tiltRateDeg, and eases off as the lean arrives
      // (tiltEase), so it never overshoots: on pressing and on letting go alike.
      const target = this.cyclic * (this.cyclic > 0 ? d.maxTiltDeg : d.backTiltDeg) * D2R;
      const k = this.cyclic === 0 ? d.returnSlow : 1; // owner 2026-12-12: settling back to level a little slower
      const want = clamp((target - this.tilt) * d.tiltEase * k, -d.tiltRateDeg * k * D2R, d.tiltRateDeg * k * D2R);
      this.tiltVel = moveToward(this.tiltVel, want, d.tiltAccelDeg * k * D2R * dt);
      this.tilt += this.tiltVel * dt;
    }
    // Nose down leaning forward, up leaning back. In the air it turns about its centre of
    // mass; on the ground about the wheel it rocks on (that wheel stays put, the others lift).
    const prev = this.pitch, next = -this.tilt;
    if (!this.onGround) {
      this.rotateAbout(d.cg, next);
      // Just off the ground it can't lean into it: the lean waits until a wheel is clear.
      const fl = this.floorAt ? this.floorAt(this.pos.x) : FLAT;
      if (this.wheelLowY < fl.y && Math.abs(next) > Math.abs(prev)) { this.rotateAbout(d.cg, prev); this.tilt = -prev; this.tiltVel = 0; }
    } else this.rotateAbout(next < 0 || (next === 0 && prev < 0) ? d.wheels.front : d.wheels.rear, next);
    this.pitchRate = (this.pitch - prev) / Math.max(dt, 1e-6);
    this.elevator = 0;
  }

  // Turn the body to a new pitch about a point on it (texture px), which stays where it is.
  rotateAbout(tp, pitch) {
    const a = this.pointM(tp[0], tp[1]);
    this.pitch = pitch;
    const b = this.pointM(tp[0], tp[1]);
    this.pos.x += a.x - b.x; this.pos.y += a.y - b.y;
  }

  // Height of the lowest wheel (m).
  get wheelLowY() {
    const w = this.data.wheels;
    return Math.min(this.pointM(w.rear[0], w.rear[1]).y, this.pointM(w.front[0], w.front[1]).y);
  }

  checkTailStrike() {}

  integrate(dt) {
    const d = this.data;
    const L = this.liftShare * clamp(1 - (this.pos.y - d.serviceCeilingM) / d.ceilingFadeM, 0, 1) * this.thrustFactor;
    // Drag sized from the data (see the top of the file).
    // Horizontal drag: coastDrag x v (slows it when level, even slow) + kx x v^2, sized
    // together so maxSpeedKt is still the top speed at full lean.
    const vMax = d.maxSpeedKt / KT;
    const kx = Math.max(0, G * Math.tan(d.maxTiltDeg * D2R) - d.coastDrag * vMax) / vMax ** 2;
    const ky = (G * (1 - d.liftIdle)) / d.sinkMs ** 2;
    // Flare (owner 2026-12-10): leaning against the way you're moving brakes harder than
    // just letting go: the rotor's pull backwards x flareGain.
    const flare = this.tilt * this.vel.x < 0 && Math.abs(this.vel.x) > 1 ? d.flareGain : 1;
    // Flying backwards the tail boom and fuselage drag far more (backDragMult): a slow crawl.
    const back = this.vel.x < 0 ? d.backDragMult : 1;
    let ax = G * L * Math.sin(this.tilt) * flare - (kx * this.vel.x * Math.abs(this.vel.x) + d.coastDrag * this.vel.x) * back;
    const ay = G * (L * Math.cos(this.tilt) - 1) - ky * this.vel.y * Math.abs(this.vel.y);
    this.liftRatio = L;

    const fl = this.floorAt ? this.floorAt(this.pos.x) : FLAT;
    this.floor = fl;
    if (this.onGround && this.wheelLowY > fl.y + 0.05) { this.onGround = false; this.landingRoll = false; } // rolled off the deck
    if (this.onGround) {
      if (ay > 0 && this.rpm > 0.5) {
        this.onGround = false;
        this.landingRoll = false;
        this.bounced = false;
        this.vel.y = fl.vy; // it leaves a heaving deck moving with it (no touching down again at once)
        this.events.push({ type: 'liftoff' });
      } else {
        // On the wheels: rolling, braked (the wheel brakes are always on, gently).
        let v = this.vel.x;
        const dv = d.groundBrake * G * dt;
        v = Math.abs(v) <= dv ? 0 : v - Math.sign(v) * dv;
        this.vel.x = v; this.vel.y = 0;
        this.pos.x += v * dt; this.pos.y += fl.y - this.wheelLowY; // on its lowest wheel (a heaving deck carries it)
        return;
      }
    }

    this.vel.x += (ax + this.windAx) * dt;
    this.vel.y += ay * dt;
    this.pos.x += this.vel.x * dt;
    this.pos.y += this.vel.y * dt;

    const low = this.wheelLowY;
    if (low <= fl.y) {
      const vy = this.vel.y - fl.vy; // against a rising deck it lands harder
      this.pos.y += fl.y - low;      // the first wheel to touch; it then settles onto the others
      this.vel.y = 0;
      this.onGround = true;
      this.landingRoll = true;
      this.touchdownPitch = this.pitch;
      this.touchVx = this.vel.x;
      this.tiltVel = 0;
      this.events.push({ type: 'touchdown', vy });
    }
  }

  maybeBounce() { this.pendingBounceVy = null; }

}
