// Sea rescue drawing (sim: src/sim/rescue.js; numbers, colours: SEA_RESCUE in src/data/rescue.js).
// Code-drawn (owner): the pilot waving from a life raft riding the swell, the parachute
// floating by it, an orange smoke marker, the hoist cable with its hook (and the pilot on
// it). The frigate is the owner's art (frigate_body), rising and falling on the swell.
// Markers to the pilot, then to the ship, when off screen.
import { SEA_RESCUE } from '../data/rescue.js';
import { SCRAMBLE } from '../data/scramble.js';
import { drawPerson, personColours } from './scramble.js';
import { images, shade, tinted } from './assets.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const SMOKE = { puffs: 14, riseM: 18, rate: 0.3, driftM: 10, r0: 0.6, r1: 3.2, alpha: 0.5, offsetM: 4 };
const WATERLINE = { col: [64, 128, 156], alpha: 0.88, foam: 'rgba(240,248,252,0.7)' };

// The hoist on screen, where drawAircraft puts the helicopter (same scale and tilt).
function hoistScreen(v, d, st) {
  const body = images[d.sprite];
  const k = Math.max(v.S * d.texM, body ? (0.07 * v.W) / body.width : 0);
  const lx = (d.hoist[0] - d.pivot[0]) * k, ly = (d.hoist[1] - d.pivot[1]) * k;
  const c = Math.cos(-st.pitch), s = Math.sin(-st.pitch);
  return [v.sx(st.x) + lx * c - ly * s, v.sy(st.y) + lx * s + ly * c];
}

// The frigate: drawn after the ground, before the helicopter. Its hull below the sea is
// covered again by a band of water, so it rises and falls in the sea.
export function drawShip(r, ctx, v, flight) {
  const rs = flight.rescue, K = SEA_RESCUE.ship, img = images[K.sprite];
  if (!img) return;
  const k = v.S * K.texM, w = img.width * k, h = img.height * k;
  const x = v.sx(rs.ship.leftX), bottom = v.sy(rs.heave - K.sinkM);
  if (x > v.W || x + w < 0) return;
  ctx.drawImage(tinted(img, r.timeData.light, 'frigate') || img, x, bottom - h, w, h);
  const L = r.timeData.light, W = WATERLINE, g = v.groundY;
  ctx.fillStyle = `rgba(${W.col[0] * L[0] | 0},${W.col[1] * L[1] | 0},${W.col[2] * L[2] | 0},${W.alpha})`;
  if (bottom > g) ctx.fillRect(x - 2, g, w + 4, bottom - g + 1);
  ctx.fillStyle = W.foam;
  ctx.fillRect(x - 4, g - Math.max(1, 0.15 * v.S), w + 8, Math.max(1.5, 0.35 * v.S));
}

export function drawRescue(r, ctx, v, flight, st) {
  const rs = flight.rescue, L = SEA_RESCUE.look, light = r.lightBody, H = L.personM, t = r.time;
  const [pc, pcf] = personColours(SCRAMBLE.look.pilot, light);
  const px = rs.pilotX, ry = rs.raftY;
  if (v.sx(px - 60) < v.W && v.sx(px + 60) > 0) {
    // Smoke from a canister floating by the raft (rises, leans with the gust).
    if (!rs.aboard) {
      const S = SMOKE, [sr, sg, sb] = L.smoke, wind = rs.gust / SEA_RESCUE.gust.maxMs2;
      const sx0 = px + S.offsetM, sy0 = rs.swellAt(sx0);
      for (let i = 0; i < S.puffs; i++) {
        const a = (t * S.rate + i / S.puffs) % 1;
        const x = sx0 + wind * S.driftM * a + Math.sin(i * 2.1) * 0.6, y = sy0 + a * S.riseM;
        const rad = (S.r0 + (S.r1 - S.r0) * a) * v.S;
        ctx.fillStyle = `rgba(${(sr * light[0]) | 0},${(sg * light[1]) | 0},${(sb * light[2]) | 0},${S.alpha * (1 - a)})`;
        ctx.beginPath(); ctx.arc(v.sx(x), v.sy(y + rad / v.S * 0.6), rad, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = shade('#c4561c', light);
      ctx.fillRect(v.sx(sx0) - 0.3 * v.S, v.sy(sy0 + 0.4), 0.6 * v.S, 0.5 * v.S);
    }
    // The parachute floating behind the raft: low white and orange humps on the swell.
    const [cw, co] = L.chute;
    for (let i = 0; i < 4; i++) {
      const pw = L.raft.lenM * 0.45, a = px - L.raft.lenM * 2.8 + i * pw, b = a + pw, hy = rs.swellAt((a + b) / 2), hump = (0.15 + 0.1 * Math.sin(i * 1.7 + 0.6)) * L.raft.lenM / 3;
      ctx.fillStyle = shade(i % 2 ? co : cw, light);
      ctx.beginPath(); ctx.moveTo(v.sx(a), v.sy(rs.swellAt(a) - 0.1)); ctx.quadraticCurveTo(v.sx((a + b) / 2), v.sy(hy + hump * 2), v.sx(b), v.sy(rs.swellAt(b) - 0.1)); ctx.fill();
    }
    // The pilot sitting in the raft, waving (only above the water shows).
    const R = L.raft;
    if (!rs.hooked && !rs.aboard) {
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, v.W, v.sy(ry + 0.1)); ctx.clip();
      drawPerson(ctx, v, px, ry - 0.3 * H, { h: H, c: pc, cf: pcf, face: -1, pose: 'wave', phase: t * 7, pocket: true });
      ctx.restore();
    }
    // The raft: an orange tube riding the swell, tilted with its slope, a little hood at the back.
    const slope = (rs.swellAt(px + 1) - rs.swellAt(px - 1)) / 2;
    ctx.save();
    ctx.translate(v.sx(px), v.sy(ry));
    ctx.rotate(-Math.atan(slope));
    const len = R.lenM * v.S, tube = R.tubeM * v.S;
    ctx.fillStyle = shade(R.canopy, light);
    ctx.beginPath(); ctx.moveTo(-len / 2 + tube * 0.4, -tube * 0.7); ctx.quadraticCurveTo(-len / 2 + tube * 0.2, -tube * 2.2, -len / 2 + tube * 1.6, -tube * 0.7); ctx.fill();
    ctx.fillStyle = shade(R.tube, light);
    ctx.beginPath(); ctx.roundRect(-len / 2, -tube, len, tube * 1.15, tube / 2); ctx.fill();
    ctx.fillStyle = shade(R.tubeDark, light);
    ctx.fillRect(-len / 2 + tube * 0.4, -tube * 0.25, len - tube * 0.8, tube * 0.35);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(-len / 2 + tube * 0.5, -tube * 0.9, len - tube, Math.max(1, tube * 0.12));
    ctx.restore();
  }
  // The cable from the hoist, the hook, and the pilot on it.
  let hookAt = null;
  if (rs.rope > 0 && flight.data.hoist) {
    const [hx, hy] = hoistScreen(v, flight.data, st);
    const tip = rs.tip, trail = (tip.hx - tip.x) * v.S;
    const tx = hx - trail, ty = Math.min(v.sy(tip.y), hy + rs.rope * v.S);
    ctx.strokeStyle = shade(L.cable, light); ctx.lineWidth = Math.max(1, 0.1 * v.S);
    ctx.beginPath(); ctx.moveTo(hx, hy); ctx.quadraticCurveTo(hx - trail * 0.3, (hy + ty) / 2, tx, ty); ctx.stroke();
    ctx.fillStyle = shade(L.hook, light);
    ctx.beginPath(); ctx.arc(tx, ty, Math.max(2, 0.35 * v.S), 0, Math.PI * 2); ctx.fill();
    hookAt = { x: st.x + (tx - v.sx(st.x)) / v.S, y: (v.groundY - ty) / v.S };
  }
  const p = rs.pilotPos;
  if (p && p.hang && hookAt) drawPerson(ctx, v, hookAt.x, hookAt.y - H * 0.95, { h: H, c: pc, cf: pcf, face: 1, pose: 'hang', pocket: true });
}

// Off screen (or far): an arrow and the distance to the pilot, then to the ship.
export function drawRescueMarker(ctx, v, flight) {
  const rs = flight.rescue, L = SEA_RESCUE.look;
  if (!rs || flight.ac.crashed || flight.state === 'done') return;
  const toShip = rs.aboard;
  const wx = toShip ? rs.ship.x + rs.ship.runwayM / 2 : rs.pilotX;
  const u = Math.max(1, v.H / 720), m0 = 30 * u;
  const x = v.sx(wx), y = v.sy(toShip ? rs.deckY + 4 : L.personM);
  const dist = Math.abs(wx - flight.ac.pos.x);
  const txt = `${toShip ? rs.ship.short : 'PILOT IN THE SEA'} ${dist < 1000 ? Math.round(dist) + ' M' : (dist / 1000).toFixed(1) + ' KM'}`;
  ctx.font = `700 ${Math.round(13 * u)}px "Chakra Petch"`;
  ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 4 * u;
  ctx.fillStyle = toShip ? L.shipMarkerCol : L.markerCol;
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
