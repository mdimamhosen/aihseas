// Where every particle stands in each chapter. The first P particles are the "pen": the red line that runs through the whole story.
const R = Math.random, gauss = () => Math.sqrt(-2 * Math.log(R() + 1e-9)) * Math.cos(6.2832 * R());
export const riverX = z => Math.sin(z * .33) * 2.3 + Math.sin(z * .15 + 1) * 1.8;
const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, z) => { const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };
export const landY = (x, z) => { const d = Math.abs(x - riverX(z)), bank = Math.min(1, Math.max(0, (d - .55) / 2.2)); return -2.15 + bank * bank * (3 - 2 * bank) * (.28 + noise(x * .45, z * .45) * .95 + noise(x * 1.3, z * 1.3) * .22); };
export const pathX = z => 1.3 * Math.sin((5 - z) * .28);

function wordPoints(lines, width) { // draw text, keep the filled pixels
  const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }), fs = 200; c.width = 1800; c.height = 230 * lines.length;
  g.font = `800 ultra-expanded ${fs}px Anybody`; g.textBaseline = 'middle'; g.textAlign = lines.length > 1 ? 'left' : 'center';
  const w = Math.max(...lines.map(l => g.measureText(l).width)), k = Math.min(1, 1760 / w); g.font = `800 ultra-expanded ${fs * k}px Anybody`;
  lines.forEach((l, i) => g.fillText(l, lines.length > 1 ? 20 : 900, (i + .5) * 190 * k + 10)); const d = g.getImageData(0, 0, c.width, c.height).data, hit = []; let x0 = 1e9, x1 = 0, y0 = 1e9, y1 = 0;
  for (let y = 0; y < c.height; y += 2) for (let x = 0; x < c.width; x += 2) if (d[(y * c.width + x) * 4 + 3] > 130) { hit.push(x, y); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const s = width / (x1 - x0), n = hit.length / 2; return () => { const i = (R() * n | 0) * 2; return [(hit[i] + R() * 2 - (x0 + x1) / 2) * s, ((y0 + y1) / 2 - hit[i + 1] - R() * 2) * s, gauss() * .035]; }; }

/* A real laser scan: rays leave one sensor and stop at the first thing they hit, so objects cast empty shadows as they do in LiDAR data. */
function lidar() { const box = [], add = (x, z, w, d, h) => box.push([x - w / 2, -2, z - d / 2, x + w / 2, -2 + h, z + d / 2, Math.abs(x) < 7 ? 1 : 0]);
  for (const side of [-1, 1]) for (let z = 4, i = 0; z > -46; i++) { const d = 3 + hash(i, side) * 4; add(side * (7.6 + hash(i, side * 3)), z - d / 2, 4, d - .5, 3 + hash(i, side * 7) * 5); z -= d; }
  for (const [x, z] of [[-1.9, -3.5], [2.2, -11], [-1.9, -19.5], [4.3, -2], [-4.4, -10], [4.4, -18], [4.4, -27], [-4.4, -27]]) { add(x, z, 1.6, 3.4, .75); add(x, z + .2, 1.35, 1.8, 1.35); }
  for (const [x, z] of [[2, -6.5], [2.45, -6.2], [-2.4, -13.5], [1.7, -22], [-3.2, .2]]) { add(x, z, .42, .34, 1.25); add(x, z, .24, .24, 1.65); }
  for (const z of [-1, -9, -17, -25, -33]) for (const s of [-1, 1]) add(s * 5.35, z, .16, .16, 4.4);
  const o = [0, -.1, 5], beams = 92; return () => { const wantThing = R() < .42; for (let tries = 0; tries < 60; tries++) { const el = (-25 + Math.floor(Math.pow(R(), .8) * beams) / beams * 55) * Math.PI / 180, az = (R() - .5) * 2.3, dir = [Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)];
      let thing = 0, t = dir[1] < 0 ? (-2 - o[1]) / dir[1] : 1e9; for (const b of box) { let a = 0, e = 1e9; for (let k = 0; k < 3; k++) { let p = (b[k] - o[k]) / dir[k], q = (b[k + 3] - o[k]) / dir[k]; if (p > q) [p, q] = [q, p]; a = Math.max(a, p); e = Math.min(e, q); } if (a < e && a > .3 && a < t) { t = a; thing = b[6]; } }
      if (wantThing && !thing && tries < 59) continue;
      if (t < 48) { t += gauss() * .012; return [o[0] + dir[0] * t, o[1] + dir[1] * t, o[2] + dir[2] * t, thing]; } } return [R() * 8 - 4, -2, -R() * 20]; }; }

const beat = x => { x -= Math.floor(x); const g = (c, w, a) => a * Math.exp(-(((x - c) / w) ** 2)); return g(.2, .035, .13) + g(.28, .012, -.16) + g(.31, .015, 1) + g(.345, .014, -.3) + g(.55, .055, .26); };
/* Spread dots evenly along the curve, not along x, so the steep heartbeat peaks stay solid. */
function along(f, amp) { const n = 6000, sum = new Float32Array(n + 1); for (let i = 1; i <= n; i++) sum[i] = sum[i - 1] + Math.hypot(20 / n, amp * (beat((i / n * 20 - 10) * f) - beat(((i - 1) / n * 20 - 10) * f))); return u => { const v = u * sum[n]; let a = 0, b = n; while (b - a > 1) { const m = (a + b) >> 1; sum[m] < v ? a = m : b = m; } return (a + (v - sum[a]) / (sum[b] - sum[a] || 1)) / n * 20 - 10; }; }

export function makeShapes(N, P, small) {
  const word = small ? wordPoints(['AI-', 'HSEAS'], 4.5) : wordPoints(['AI-HSEAS'], 10.6), scan = lidar(), c0 = along(.15, .62), c1 = along(.2, 2.15), c1b = along(.2, 1.1), c5 = along(.15, .75), out = Array.from({ length: 6 }, () => new Float32Array(N * 3)), kind = new Float32Array(N), seed = new Float32Array(N);
  for (let n = 0; n < N; n++) { const pen = n < P, u = pen ? (n + R()) / P : R(), x = u * 2 - 1; seed[n] = pen ? (n % 4 + R()) / 4 : R(); kind[n] = pen ? 1 : 0; let p;
    out[0].set(pen ? [c0(u), -.42, .05] : (p = word(), [p[0], p[1] + 1.5, n < P + (N - P) * .3 ? -.12 - R() * .6 : Math.abs(p[2]) * .5]), n * 3);  // name, with the pen line under it
    out[1].set(pen ? [c1(u), 0, 0] : [c1b(u), 0, (Math.floor(R() * 34) - 16.5) / 16.5 * 4.6], n * 3);  // heartbeat ribbon: many leads, one in red
    { const age = pen ? 0 : Math.floor(R() * 60) / 60; out[2].set([x * 5.6, age, pen ? 4.04 : 4 - age * 10.5], n * 3); }  // voice: x = pitch, z = time, y = age (height is live)
    if (pen) { const z = 8 - u * 34; out[3].set([0, -2.06, z], n * 3); } else if (R() < .84) { const z = 8 - Math.pow(R(), 1.35) * 30, X = (R() * 2 - 1) * (5 + (8 - z) * .62); out[3].set([X, landY(X, z) + .02, z], n * 3); } else { kind[n] = 2; out[3].set([(R() - .5) * 18, R() * 6.5 - 1.8, 6 - R() * 17], n * 3); } // land + dust (kind 2)
    if (pen) { const z = 5.5 - u * 34; out[4].set([pathX(z), -1.94, z], n * 3); } else { const h = scan(); out[4].set(h.slice(0, 3), n * 3); if (h[3] && !kind[n]) kind[n] = .25; }
    out[5].set([c5(R()), gauss() * .006, gauss() * .02], n * 3); }
  return { out, kind, seed };
}
