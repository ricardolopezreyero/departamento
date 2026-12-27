// Pair parallel cut lines into wall rectangles. node rects.mjs name den ox oy  -> out/name.walls.json (+ debug svg)
import fs from 'fs';
const [name, den, ox = '0', oy = '0'] = process.argv.slice(2);
const k = 0.0254 / 72 * (+den);
const raw = JSON.parse(fs.readFileSync(`svg/${name}.segs.json`)).filter(s => s[4] >= 0.9);
let minx = 1e9, miny = 1e9;
for (const s of raw) { minx = Math.min(minx, s[0], s[2]); miny = Math.min(miny, s[1], s[3]); }
const r2 = v => Math.round(v * 100) / 100;
const V = new Map(), H = new Map();
const add = (M, key, a, b) => { if (!M.has(key)) M.set(key, []); M.get(key).push([Math.min(a, b), Math.max(a, b)]); };
for (const s of raw) {
  const x1 = (s[0] - minx) * k - ox, y1 = (s[1] - miny) * k - oy, x2 = (s[2] - minx) * k - ox, y2 = (s[3] - miny) * k - oy;
  if (Math.abs(x1 - x2) < 0.004 && Math.abs(y1 - y2) > 0.05) add(V, r2(x1), y1, y2);
  else if (Math.abs(y1 - y2) < 0.004 && Math.abs(x1 - x2) > 0.05) add(H, r2(y1), x1, x2);
}
const merge = a => { a.sort((p, q) => p[0] - q[0]); const o = []; for (const s of a) { const l = o[o.length - 1]; if (l && s[0] <= l[1] + 0.015) l[1] = Math.max(l[1], s[1]); else o.push([...s]); } return o; };
for (const M of [V, H]) for (const [kk, a] of M) M.set(kk, merge(a));
const rects = [];
function pair(M, vertical) {
  const keys = [...M.keys()].sort((a, b) => a - b);
  for (let i = 0; i < keys.length; i++) for (let j = i + 1; j < keys.length; j++) {
    const t = keys[j] - keys[i]; if (t > 0.26) break; if (t < 0.075) continue;
    // skip if there is a line strictly between that also overlaps (avoid double pairing): handled by dedupe later
    for (const a of M.get(keys[i])) for (const b of M.get(keys[j])) {
      const lo = Math.max(a[0], b[0]), hi = Math.min(a[1], b[1]);
      if (hi - lo < 0.25) continue;
      rects.push(vertical ? [keys[i], r2(lo), keys[j], r2(hi)] : [r2(lo), keys[i], r2(hi), keys[j]]);
    }
  }
}
pair(V, true); pair(H, false);
// drop rects fully containing another thinner rect pair chain (a|b|c lines produce a-c as well as a-b, b-c)
const area = r => (r[2] - r[0]) * (r[3] - r[1]);
const inside = (a, b) => a[0] >= b[0] - 0.005 && a[1] >= b[1] - 0.005 && a[2] <= b[2] + 0.005 && a[3] <= b[3] + 0.005;
const keep = rects.filter((r, i) => !rects.some((q, j) => j !== i && inside(r, q) && area(q) > area(r) + 1e-6 && Math.min(q[2]-q[0], q[3]-q[1]) <= 0.26));
fs.mkdirSync('out', { recursive: true });
fs.writeFileSync(`out/${name}.walls.json`, JSON.stringify(keep));
const S = 40; let maxx = 0, maxy = 0; for (const r of keep) { maxx = Math.max(maxx, r[2]); maxy = Math.max(maxy, r[3]); }
let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${(maxx + 2) * S}" height="${(maxy + 2) * S}" viewBox="-1 -1 ${maxx + 2} ${maxy + 2}"><rect x="-1" y="-1" width="100" height="100" fill="white"/>`;
for (const r of keep) svg += `<rect x="${r[0]}" y="${r[1]}" width="${r2(r[2] - r[0])}" height="${r2(r[3] - r[1])}" fill="#333"/>`;
for (let x = 0; x <= maxx; x++) svg += `<text x="${x}" y="-0.3" font-size="0.4" fill="red">${x}</text><line x1="${x}" y1="-0.2" x2="${x}" y2="${maxy+0.5}" stroke="#f002" stroke-width="0.01"/>`;
for (let y = 0; y <= maxy; y++) svg += `<text x="-0.9" y="${y}" font-size="0.4" fill="red">${y}</text><line x1="-0.2" y1="${y}" x2="${maxx+0.5}" y2="${y}" stroke="#f002" stroke-width="0.01"/>`;
fs.writeFileSync(`out/${name}.debug.svg`, svg + '</svg>');
console.log(name, 'rects', keep.length, 'extent', maxx.toFixed(2), maxy.toFixed(2));
