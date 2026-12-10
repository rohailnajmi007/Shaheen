// Combat rescue drawing (sim: src/sim/rescue.js; numbers, colours: CSAR in src/data/rescue.js).
// Code-drawn (owner 2026-12-10): the downed pilot waving by the parachute, an orange smoke
// marker, the enemy squad walking in, the hoist cable with its hook (and the pilot on it),
// and a marker to the pilot when off screen.
import { CSAR } from '../data/rescue.js';
import { SCRAMBLE } from '../data/scramble.js';
import { drawPerson, personColours } from './scramble.js';
import { images, shade } from './assets.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const SMOKE = { puffs: 14, riseM: 24, rate: 0.3, driftM: 14, r0: 0.9, r1: 4.5, alpha: 0.5, offsetM: -7 };

// The hoist on screen, where drawAircraft puts the helicopter (same scale and tilt).
function hoistScreen(v, d, st) {
  const body = images[d.sprite];
  const k = Math.max(v.S * d.texM, body ? (0.07 * v.W) / body.width : 0);
  const lx = (d.hoist[0] - d.pivot[0]) * k, ly = (d.hoist[1] - d.pivot[1]) * k;
  const c = Math.cos(-st.pitch), s = Math.sin(-st.pitch);
  return [v.sx(st.x) + lx * c - ly * s, v.sy(st.y) + lx * s + ly * c];
}

export function drawRescue(r, ctx, v, flight, st) {
  const cs = flight.csar, L = CSAR.look, light = r.lightBody, H = L.personM, t = r.time;
  const [pc, pcf] = personColours(SCRAMBLE.look.pilot, light);
  // Smoke marker (rises, leans with the gust) and the parachute, while the pilot is down there.
  const px = cs.pilotX;
  if (v.sx(px - 60) < v.W && v.sx(px + 60) > 0) {
    if (!cs.aboard) {
      const S = SMOKE, [sr, sg, sb] = L.smoke, wind = cs.gust / CSAR.gust.maxMs2;
      for (let i = 0; i < S.puffs; i++) {
        const a = (t * S.rate + i / S.puffs) % 1;
        const x = px + S.offsetM + wind * S.driftM * a + Math.sin(i * 2.1) * 0.6, y = a * S.riseM;
        const rad = (S.r0 + (S.r1 - S.r0) * a) * v.S;
        ctx.fillStyle = `rgba(${(sr * light[0]) | 0},${(sg * light[1]) | 0},${(sb * light[2]) | 0},${S.alpha * (1 - a)})`;
        ctx.beginPath(); ctx.arc(v.sx(x), v.sy(y + rad / v.S * 0.6), rad, 0, Math.PI * 2); ctx.fill();
      }
      // Smoke flare on the ground.
      ctx.fillStyle = shade('#c4561c', light);
      ctx.fillRect(v.sx(px + S.offsetM) - 0.3 * v.S, v.sy(0.5), 0.6 * v.S, 0.5 * v.S);
    }
    // Parachute: a crumpled canopy behind the pilot, white and orange panels.
    const [w, o] = L.chute;
    const x0 = px + 3, x1 = px + 11;
    for (let i = 0; i < 4; i++) {
      const a = x0 + (x1 - x0) * i / 4, b = x0 + (x1 - x0) * (i + 1) / 4, hgt = 1.1 + 0.5 * Math.sin(i * 1.7 + 0.6);
      ctx.fillStyle = shade(i % 2 ? o : w, light);
      ctx.beginPath(); ctx.moveTo(v.sx(a), v.sy(0)); ctx.quadraticCurveTo(v.sx((a + b) / 2), v.sy(hgt * 2), v.sx(b), v.sy(0)); ctx.fill();
    }
  }
  // The enemy squad, walking in with rifles (standing once they stop).
  const [ec, ecf] = personColours(L.enemy, light);
  const walking = cs.enemyX > cs.pilotX + CSAR.enemyReachM * 0.5 + 0.01;
  for (let i = 0; i < CSAR.enemyCount; i++) {
    const x = cs.enemyX + i * CSAR.enemyGapM;
    if (v.sx(x - 5) > v.W || v.sx(x + 5) < 0) continue;
    drawPerson(ctx, v, x, 0, { h: H * 0.97, c: ec, cf: ecf, face: -1, pose: walking ? 'carry' : 'stand', phase: (x / 2.2) * Math.PI, pocket: true });
    ctx.strokeStyle = shade(L.rifle, light); ctx.lineWidth = Math.max(1.2, 0.12 * v.S); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(v.sx(x + 0.05 * H), v.sy(0.6 * H)); ctx.lineTo(v.sx(x - 0.42 * H), v.sy(0.66 * H)); ctx.stroke();
  }
  // The cable from the hoist, the hook, and the pilot on it.
  let hookAt = null;
  if (cs.rope > 0 && flight.data.hoist) {
    const [hx, hy] = hoistScreen(v, flight.data, st);
    const tip = cs.tip, trail = (tip.hx - tip.x) * v.S;
    const tx = hx - trail, ty = Math.min(v.groundY, hy + cs.rope * v.S);
    ctx.strokeStyle = shade(L.cable, light); ctx.lineWidth = Math.max(1, 0.1 * v.S);
    ctx.beginPath(); ctx.moveTo(hx, hy); ctx.quadraticCurveTo(hx - trail * 0.3, (hy + ty) / 2, tx, ty); ctx.stroke();
    ctx.fillStyle = shade(L.hook, light);
    ctx.beginPath(); ctx.arc(tx, ty, Math.max(2, 0.35 * v.S), 0, Math.PI * 2); ctx.fill();
    hookAt = { x: st.x + (tx - v.sx(st.x)) / v.S, y: (v.groundY - ty) / v.S };
  }
  const p = cs.pilotPos;
  if (p) {
    if (p.hang && hookAt) drawPerson(ctx, v, hookAt.x, Math.max(0, hookAt.y - H * 0.95), { h: H, c: pc, cf: pcf, face: 1, pose: 'hang', pocket: true });
    else if (!p.hang) drawPerson(ctx, v, p.x, 0, { h: H, c: pc, cf: pcf, face: -1, pose: 'wave', phase: t * 7, pocket: true });
  }
}

// Off screen (or far): an arrow and the distance to the downed pilot.
export function drawRescueMarker(ctx, v, flight) {
  const cs = flight.csar;
  if (!cs || cs.aboard || flight.ac.crashed || flight.state === 'done') return;
  const u = Math.max(1, v.H / 720), m0 = 30 * u;
  const x = v.sx(cs.pilotX), y = v.sy(CSAR.look.personM);
  const dist = Math.abs(cs.pilotX - flight.ac.pos.x);
  const txt = `DOWNED PILOT ${dist < 1000 ? Math.round(dist) + ' M' : (dist / 1000).toFixed(1) + ' KM'}`;
  ctx.font = `700 ${Math.round(13 * u)}px "Chakra Petch"`;
  ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 4 * u;
  ctx.fillStyle = CSAR.look.markerCol;
  if (x > m0 && x < v.W - m0 && y > m0 && y < v.H - m0) {
    if (dist > 250) { ctx.textAlign = 'center'; ctx.fillText(txt, x, y - 20 * u); }
  } else {
    const right = x >= v.W / 2;
    const ax = right ? v.W - m0 : m0, ay = clamp(y, 140 * u, v.H - 90 * u);
    ctx.save(); ctx.translate(ax, ay); ctx.rotate(Math.atan2(y - ay, x - ax));
    ctx.beginPath(); ctx.moveTo(16 * u, 0); ctx.lineTo(-9 * u, -12 * u); ctx.lineTo(-4 * u, 0); ctx.lineTo(-9 * u, 12 * u); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.textAlign = right ? 'right' : 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(txt, ax + (right ? -30 : 30) * u, ay);
    ctx.textBaseline = 'alphabetic';
  }
  ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';
}
