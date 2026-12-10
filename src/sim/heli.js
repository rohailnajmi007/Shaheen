// Helicopter flight model (owner 2026-12-10). No DOM.
// Controls (owner): hold Up = rotor lift (collective up); let go = the lift drops and the
// helicopter sinks, slowly. Left / Right = fly left / right: the rotor disc tilts that way
// and drives it. No Down key. No hover assist (owner: realistic): it keeps drifting and
// sinking unless you fly it. Slow enough, pushing the other way turns it round.
//
// Forces, per unit mass: rotor thrust T = g x lift (lift = liftIdle..liftMax with the
// collective, x rotor rpm squared) along the tilted disc; drag against the motion,
// horizontal sized so maxSpeedKt is the top speed at maxTiltDeg, vertical so a helicopter
// with the collective down sinks at sinkMs at most. The body's pitch shows the disc tilt.
// pos.x / vel.x are world (+x = right, the way the jets fly); facing = +1 right, -1 left.
import { Aircraft, G, KT } from './aircraft.js';

const D2R = Math.PI / 180;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const moveToward = (v, to, d) => (Math.abs(to - v) <= d ? to : v + Math.sign(to - v) * d);

export class Heli extends Aircraft {
  reset(x = 60) {
    super.reset(x);
    this.collective = 0;  // 0..1: Up held
    this.cyclic = 0;      // -1 left .. +1 right (the keys)
    this.tilt = 0;        // rotor disc tilt, world frame (rad, + = toward +x)
    this.tiltVel = 0;     // its rate (rad/s): the disc moves like a damped spring
    this.facing = 1;      // +1 nose right, -1 nose left
    this.turnVis = 1;     // drawn x scale, -1..1: passes through 0 while turning round
    this.rotorAngle = 0;  // main rotor (rad)
    this.tailAngle = 0;   // tail rotor (rad)
    this.touchVx = 0;     // horizontal speed at the last touchdown (m/s)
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
    this.facing = speedMs < 0 ? -1 : 1; this.turnVis = this.facing;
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
    this.cyclic = this.controls ? clamp(-input.pitch, -1, 1) : 0; // Left key = pitch +1 = go left
    this.throttle = lerp(d.idleThrottle, 1, this.collective); // fuel burn, gauges, sound
    this.braking = false; // the wheel brakes work by themselves (groundBrake)
    this.stick = 0;
  }

  updatePitch(dt) {
    const d = this.data;
    // The disc swings to the lean like a damped spring (owner 2026-12-10: letting go must
    // look natural): it eases in, and on letting go swings back past level a little and settles.
    const target = this.onGround ? 0 : this.cyclic * d.maxTiltDeg * D2R;
    const w = Math.PI * 2 * d.tiltHz;
    this.tiltVel += (w * w * (target - this.tilt) - 2 * d.tiltDamp * w * this.tiltVel) * dt;
    this.tilt += this.tiltVel * dt;
    // Turn round: pushing the other way while slow (in the air or on the ground, rotor turning).
    const slow = Math.abs(this.vel.x) * KT < d.turnBelowKt;
    if (this.cyclic && Math.sign(this.cyclic) !== this.facing && slow && this.rpm > 0.5 && this.turnVis === this.facing) {
      this.facing = -this.facing;
      this.events.push({ type: 'heliTurn', facing: this.facing });
    }
    this.turnVis = moveToward(this.turnVis, this.facing, (2 / d.turnS) * dt);
    // Nose down when the disc leans the way it faces (speeding up), up when it leans back.
    const prev = this.pitch;
    this.pitch = -this.tilt * this.facing;
    this.pitchRate = (this.pitch - prev) / Math.max(dt, 1e-6);
    this.elevator = 0;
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
    let ax = G * L * Math.sin(this.tilt) * flare - kx * this.vel.x * Math.abs(this.vel.x) - d.coastDrag * this.vel.x;
    const ay = G * (L * Math.cos(this.tilt) - 1) - ky * this.vel.y * Math.abs(this.vel.y);
    this.liftRatio = L;

    if (this.onGround) {
      if (ay > 0 && this.rpm > 0.5) {
        this.onGround = false;
        this.landingRoll = false;
        this.bounced = false;
        this.events.push({ type: 'liftoff' });
      } else {
        // On the wheels: rolling, braked (the wheel brakes are always on, gently).
        let v = this.vel.x;
        const dv = d.groundBrake * G * dt;
        v = Math.abs(v) <= dv ? 0 : v - Math.sign(v) * dv;
        this.vel.x = v; this.vel.y = 0;
        this.pos.x += v * dt; this.pos.y = 0;
        return;
      }
    }

    this.vel.x += ax * dt;
    this.vel.y += ay * dt;
    this.pos.x += this.vel.x * dt;
    this.pos.y += this.vel.y * dt;

    if (this.pos.y <= 0) {
      const vy = this.vel.y;
      this.pos.y = 0;
      this.vel.y = 0;
      this.onGround = true;
      this.landingRoll = true;
      this.touchdownPitch = this.pitch;
      this.touchVx = this.vel.x;
      this.tilt = 0; this.tiltVel = 0; this.pitch = 0;
      this.events.push({ type: 'touchdown', vy });
    }
  }

  maybeBounce() { this.pendingBounceVy = null; }

  // A point on the sprite (texture px) in the world: mirrored when facing left.
  pointM(tx, ty) {
    const d = this.data;
    const lx = (tx - d.pivot[0]) * d.texM * this.facing;
    const ly = -(ty - d.pivot[1]) * d.texM;
    const p = this.pitch * this.facing;
    const c = Math.cos(p), s = Math.sin(p);
    return { x: this.pos.x + lx * c - ly * s, y: this.pos.y + lx * s + ly * c };
  }
}
