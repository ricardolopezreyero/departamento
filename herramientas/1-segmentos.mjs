// Extract axis-aligned line segments from a pdftocairo SVG. Usage: node segs.mjs file.svg scale(m per pt)
import fs from 'fs';
const file = process.argv[2];
const svg = fs.readFileSync(file, 'utf8');
const body = svg.slice(svg.indexOf('</defs>') + 7);
const re = /<path ([^>]*)\/>/g;
let m; const segs = []; const widths = {};
function attr(s, n) { const r = new RegExp('(?:^|\\s)' + n + '="([^"]*)"').exec(s); return r ? r[1] : null; }
while ((m = re.exec(body))) {
  const a = m[1]; const d = attr(a, 'd'); if (!d) continue;
  const sw = parseFloat(attr(a, 'stroke-width') || '0');
  const stroke = attr(a, 'stroke'); const fill = attr(a, 'fill');
  let T = [1, 0, 0, 1, 0, 0]; const t = attr(a, 'transform');
  if (t) { const mm = /matrix\(([^)]*)\)/.exec(t); if (mm) T = mm[1].split(/[ ,]+/).map(Number); }
  const ap = (x, y) => [T[0] * x + T[2] * y + T[4], T[1] * x + T[3] * y + T[5]];
  const scale = Math.hypot(T[0], T[1]);
  const toks = d.match(/[MLHVCZz]|-?[\d.]+(?:e-?\d+)?/g); if (!toks) continue;
  let i = 0, cx = 0, cy = 0, sx = 0, sy = 0, cmd = null;
  const push = (x1, y1, x2, y2) => { const p = ap(x1, y1), q = ap(x2, y2); segs.push([p[0], p[1], q[0], q[1], +(sw * scale).toFixed(3), stroke && stroke !== 'none' ? 1 : 0, fill && fill !== 'none' ? 1 : 0]); };
  while (i < toks.length) {
    const tk = toks[i];
    if (/[MLHVCZz]/.test(tk)) { cmd = tk; i++; if (cmd === 'Z' || cmd === 'z') { if (cx !== sx || cy !== sy) push(cx, cy, sx, sy); cx = sx; cy = sy; } continue; }
    if (cmd === 'M') { cx = +toks[i]; cy = +toks[i + 1]; sx = cx; sy = cy; i += 2; cmd = 'L'; }
    else if (cmd === 'L') { const x = +toks[i], y = +toks[i + 1]; push(cx, cy, x, y); cx = x; cy = y; i += 2; }
    else if (cmd === 'H') { const x = +toks[i]; push(cx, cy, x, cy); cx = x; i++; }
    else if (cmd === 'V') { const y = +toks[i]; push(cx, cy, cx, y); cy = y; i++; }
    else if (cmd === 'C') { cx = +toks[i + 4]; cy = +toks[i + 5]; i += 6; }
    else i++;
  }
}
fs.writeFileSync(file.replace('.svg', '.segs.json'), JSON.stringify(segs));
for (const s of segs) widths[s[4]] = (widths[s[4]] || 0) + 1;
console.log(file, segs.length, 'segs; widths:', JSON.stringify(widths));
