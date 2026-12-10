// Helicopter rotors (owner 2026-12-10: "rotors moving and rotating, realistically").
// The art comes without its rotors (tools/make_heli_sprites.py); they are drawn here in the
// aircraft's texture space (drawAircraft has already moved, mirrored and tilted it).
//  - Main rotor, seen edge-on: each blade is a thin bar from the hub whose length is
//    r x cos(angle); blades on the far side sit a touch higher (the disc seen slightly from
//    above). Stopped, the tips sag (droop); turning, they straighten out.
//  - Tail rotor, seen face-on: spokes round the hub.
//  Spinning up, the blades fade into a blurred disc (BLUR), the way a turning rotor looks.

const BLUR = { from: 0.35, to: 0.85, bladeAlpha: 0.22, mainDisc: 0.17, tailDisc: 0.2, tipRing: 0.4 };
const DISC_TILT = 0.035;  // main rotor: far blades this share of r higher
const HUB = '#26282b';

const cache = new Map();
function rgb(hex) {
  let c = cache.get(hex);
  if (!c) {
    const n = parseInt(hex.slice(1), 16);
    c = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    cache.set(hex, c);
  }
  return c;
}
// Colour under the scene light (light = [r, g, b] multipliers).
const lit = (hex, light, a = 1) => {
  const c = rgb(hex);
  return `rgba(${(c[0] * light[0]) | 0},${(c[1] * light[1]) | 0},${(c[2] * light[2]) | 0},${a})`;
};
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export function drawRotors(ctx, d, s, light) {
  const blur = clamp((s.rpm - BLUR.from) / (BLUR.to - BLUR.from), 0, 1);
  drawTailRotor(ctx, d.tailRotor, s.tailAngle || 0, blur, light);
  drawMainRotor(ctx, d.rotor, s.rotorAngle || 0, blur, s.rpm, light);
}

function drawMainRotor(ctx, R, ang, blur, rpm, light) {
  ctx.save();
  ctx.translate(R.hub[0], R.hub[1]);
  const half = R.chord / 2;
  if (blur > 0) {
    ctx.fillStyle = lit(R.color, light, BLUR.mainDisc * blur);
    ctx.beginPath(); ctx.ellipse(0, 0, R.r, Math.max(half, R.r * DISC_TILT), 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1 - (1 - BLUR.bladeAlpha) * blur;
  const sag = R.droop * (1 - clamp(rpm / 0.6, 0, 1));
  for (let i = 0; i < R.blades; i++) {
    const t = ang + (i * Math.PI * 2) / R.blades;
    const x = R.r * Math.cos(t);
    const y = -Math.sin(t) * R.r * DISC_TILT + sag * (x / R.r) ** 2;
    // A bar from the hub to the tip, thinning a little toward it.
    ctx.fillStyle = lit(R.color, light);
    ctx.beginPath();
    ctx.moveTo(0, -half); ctx.lineTo(x, y - half * 0.7); ctx.lineTo(x, y + half * 0.7); ctx.lineTo(0, half);
    ctx.fill();
    if (R.tip) {
      const k = 0.92;
      ctx.fillStyle = lit(R.tip, light);
      ctx.beginPath();
      ctx.moveTo(x * k, y * k - half * 0.72); ctx.lineTo(x, y - half * 0.7); ctx.lineTo(x, y + half * 0.7); ctx.lineTo(x * k, y * k + half * 0.72);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  // Hub.
  ctx.fillStyle = lit(HUB, light);
  ctx.fillRect(-R.chord * 1.6, -half * 1.5, R.chord * 3.2, R.chord * 1.5);
  ctx.restore();
}

function drawTailRotor(ctx, T, ang, blur, light) {
  ctx.save();
  ctx.translate(T.hub[0], T.hub[1]);
  if (blur > 0) {
    ctx.fillStyle = lit(T.color, light, BLUR.tailDisc * blur);
    ctx.beginPath(); ctx.arc(0, 0, T.r, 0, Math.PI * 2); ctx.fill();
    if (T.tip || T.stripes) {
      ctx.strokeStyle = lit(T.tip || T.stripes, light, BLUR.tipRing * blur);
      ctx.lineWidth = T.r * 0.12;
      ctx.beginPath(); ctx.arc(0, 0, T.r * 0.92, 0, Math.PI * 2); ctx.stroke();
    }
  }
  ctx.globalAlpha = 1 - (1 - BLUR.bladeAlpha) * blur;
  const half = T.chord / 2;
  for (let i = 0; i < T.blades; i++) {
    ctx.save();
    ctx.rotate(ang + (i * Math.PI * 2) / T.blades);
    ctx.fillStyle = lit(T.color, light);
    ctx.fillRect(0, -half, T.r, T.chord);
    if (T.stripes) {
      ctx.fillStyle = lit(T.stripes, light);
      for (let k = 0; k < 4; k++) ctx.fillRect(T.r * (0.3 + k * 0.15), -half, T.r * 0.075, T.chord);
    }
    if (T.tip) { ctx.fillStyle = lit(T.tip, light); ctx.fillRect(T.r * 0.86, -half, T.r * 0.14, T.chord); }
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = lit(HUB, light);
  ctx.beginPath(); ctx.arc(0, 0, T.chord * 0.9, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
