// Helicopter attack drawing (sim: src/sim/flight.js; numbers, colours: HELI_ATTACK in
// src/data/heliattack.js). The ridges (rock, snow caps) and the Army forward base (a helipad
// with sandbags, tents, a flag and a windsock). Both are drawn once into offscreen canvases
// (per time of day) and only blitted each frame.
import { HELI_ATTACK } from '../data/heliattack.js';
import { makeCanvas, shade, rng } from './assets.js';

const RIDGE_PX_M = 3;   // canvas px per metre for the ridge pictures
const FOB_PX_M = 10;    // and for the forward base
const FOB_W = { before: 26, after: 30, h: 9 }; // m of scenery before / after the pad, height

const cache = { key: null, ridges: [], fob: null };

function buildRidge(r, groundAt, light, seed) {
  const L = HELI_ATTACK.look, k = RIDGE_PX_M;
  const W = Math.ceil(r.w * k), H = Math.ceil(r.h * k) + 2;
  const c = makeCanvas(W, H), x = c.getContext('2d'), rnd = rng(seed);
  const yAt = (px) => H - groundAt(r.x + px / k) * k;
  const outline = () => { x.beginPath(); x.moveTo(0, H); for (let p = 0; p <= W; p += 2) x.lineTo(p, yAt(p)); x.lineTo(W, H); x.closePath(); };
  // Rock: lighter toward the top.
  const g = x.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, shade(L.rock, light)); g.addColorStop(1, shade(L.rockDark, light));
  outline(); x.fillStyle = g; x.fill();
  x.save(); outline(); x.clip();
  // Shadowed right-hand flanks and slanting strata.
  x.fillStyle = shade(L.rockDark, light);
  for (let i = 0; i < 9; i++) {
    const px = rnd() * W, top = yAt(px), w = (8 + rnd() * 18) * k;
    x.globalAlpha = 0.35;
    x.beginPath(); x.moveTo(px, top); x.lineTo(px + w, top + w * 1.4); x.lineTo(px + w * 0.4, H); x.lineTo(px - w * 0.2, H); x.closePath(); x.fill();
  }
  x.globalAlpha = 0.25; x.strokeStyle = shade(L.rockDark, light); x.lineWidth = Math.max(1, 0.4 * k);
  for (let i = 0; i < 14; i++) {
    const px = rnd() * W, py = yAt(px) + (4 + rnd() * r.h * 0.8) * k, len = (6 + rnd() * 16) * k;
    x.beginPath(); x.moveTo(px, py); x.lineTo(px + len, py + len * 0.25); x.stroke();
  }
  // Snow cap: above snowFrom of the height, with a ragged lower edge.
  x.globalAlpha = 1;
  const sg = x.createLinearGradient(0, 0, W, 0); // lit from the left, shaded on the right
  sg.addColorStop(0, shade(L.snow, light)); sg.addColorStop(1, shade(L.snowShade, light));
  x.fillStyle = sg;
  const snowY = H - r.h * L.snowFrom * k;
  x.beginPath(); x.moveTo(0, 0);
  // Soft wavy edge: snow lies lower in the gullies (a few sines, no saw teeth).
  for (let p = 0; p <= W; p += 2) { const m = p / k; x.lineTo(p, snowY + (Math.sin(m * 0.09 + seed) * 2.2 + Math.sin(m * 0.23 + seed * 2) * 1.2 + Math.sin(m * 0.61 + seed * 3) * 0.5) * k); }
  x.lineTo(W, 0); x.closePath(); x.fill();
  x.restore();
  return c;
}

function buildFob(light) {
  const L = HELI_ATTACK.look, F = HELI_ATTACK.fob, k = FOB_PX_M;
  const W = (FOB_W.before + F.padM + FOB_W.after) * k, H = FOB_W.h * k;
  const c = makeCanvas(W, H), x = c.getContext('2d'), g = H, p0 = FOB_W.before * k, p1 = p0 + F.padM * k;
  const m = (v) => v * k;
  // Tents behind the pad (left and right of it).
  const tent = (cx, w, h) => {
    x.fillStyle = shade(L.tent, light);
    x.beginPath(); x.moveTo(cx - m(w / 2), g); x.lineTo(cx - m(w * 0.32), g - m(h)); x.lineTo(cx + m(w * 0.32), g - m(h)); x.lineTo(cx + m(w / 2), g); x.closePath(); x.fill();
    x.fillStyle = 'rgba(0,0,0,0.3)'; x.fillRect(cx - m(0.7), g - m(h * 0.6), m(1.4), m(h * 0.6));
  };
  tent(m(8), 7, 2.8); tent(m(17), 6, 2.5); tent(p1 + m(12), 8, 3); tent(p1 + m(22), 6, 2.4);
  // Sandbag walls each side of the pad.
  x.fillStyle = shade(L.sandbag, light);
  for (const [a, b] of [[p0 - m(5), p0 - m(1)], [p1 + m(1), p1 + m(5)]]) {
    for (let row = 0; row < 3; row++) for (let bx = a + (row % 2) * m(0.4); bx < b; bx += m(0.8)) {
      x.beginPath(); x.ellipse(bx + m(0.4), g - m(0.25 + row * 0.42), m(0.42), m(0.24), 0, 0, Math.PI * 2); x.fill();
    }
  }
  // The pad: a concrete slab with white edge marks.
  x.fillStyle = shade(L.pad, light); x.fillRect(p0, g - m(0.5), p1 - p0, m(0.5));
  x.fillStyle = shade(L.padMark, light);
  for (let px = p0 + m(1); px < p1 - m(1); px += m(4)) x.fillRect(px, g - m(0.5), m(2), m(0.14));
  x.fillRect(p0, g - m(0.5), m(0.5), m(0.5)); x.fillRect(p1 - m(0.5), g - m(0.5), m(0.5), m(0.5));
  // Flagpole and the national flag (dark green with a white band at the hoist).
  const fx = p1 + m(3);
  x.fillStyle = shade(L.flagPole, light); x.fillRect(fx, g - m(7.5), m(0.15), m(7.5));
  x.fillStyle = shade('#f4f4f0', light); x.fillRect(fx + m(0.15), g - m(7.4), m(0.6), m(1.6));
  x.fillStyle = shade('#11603a', light); x.fillRect(fx + m(0.75), g - m(7.4), m(1.8), m(1.6));
  x.fillStyle = shade('#f4f4f0', light); x.beginPath(); x.arc(fx + m(1.65), g - m(6.6), m(0.45), 0, Math.PI * 2); x.fill();
  x.fillStyle = shade('#11603a', light); x.beginPath(); x.arc(fx + m(1.8), g - m(6.68), m(0.38), 0, Math.PI * 2); x.fill();
  // Windsock on a mast before the pad.
  const wx = p0 - m(8);
  x.fillStyle = shade(L.flagPole, light); x.fillRect(wx, g - m(5), m(0.12), m(5));
  for (let i = 0; i < 4; i++) {
    x.fillStyle = shade(i % 2 ? '#f2f2ee' : '#e5672a', light);
    x.beginPath(); x.moveTo(wx + m(0.12 + i * 0.6), g - m(4.9 - i * 0.05)); x.lineTo(wx + m(0.72 + i * 0.6), g - m(4.85 - (i + 1) * 0.05));
    x.lineTo(wx + m(0.72 + i * 0.6), g - m(4.35 + (i + 1) * 0.08)); x.lineTo(wx + m(0.12 + i * 0.6), g - m(4.3 + i * 0.08)); x.closePath(); x.fill();
  }
  return c;
}

function ensure(r, flight) {
  const light = r.timeData.light, key = `${light.join(',')}|${flight.ridges.length}`;
  if (cache.key === key && cache.flight === flight) return;
  cache.key = key; cache.flight = flight;
  const ga = (xx) => flight.groundAt(xx);
  cache.ridges = flight.ridges.map((rd, i) => ({ rd, canvas: buildRidge(rd, ga, light, 7 + i * 13) }));
  cache.fob = buildFob(light);
}

// After the ground and bases, before the targets and the helicopter.
export function drawHeliAttack(r, ctx, v, flight) {
  ensure(r, flight);
  const S = v.S;
  for (const { rd, canvas } of cache.ridges) {
    const x = v.sx(rd.x), w = rd.w * S;
    if (x > v.W || x + w < 0) continue;
    const h = canvas.height / RIDGE_PX_M * S;
    ctx.drawImage(canvas, x, v.groundY - h, w, h);
  }
  const d = flight.dest, F = cache.fob;
  const x = v.sx(d.x - FOB_W.before), w = F.width / FOB_PX_M * S, h = F.height / FOB_PX_M * S;
  if (x < v.W && x + w > 0) ctx.drawImage(F, x, v.groundY - h, w, h);
}
