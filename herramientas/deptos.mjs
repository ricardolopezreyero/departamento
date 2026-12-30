// ─────────────────────────────────────────────────────────────────────────────
//  DEPTOS · el plano amueblado de cada letra (A, B, C y D), recortado de la lámina A-06, que sale del modelo
//  npm run deptos      (Google Chrome y cwebp). Salen en publico/ingreso-deptos/: los ve quien ya tiene cuenta, al escoger su departamento.
//  Los once pisos son iguales: cuatro planos alcanzan para los 44 departamentos.
// ─────────────────────────────────────────────────────────────────────────────
import { execFileSync as corre } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { hojas } from './laminas/catalogo.mjs';
import { E } from '../publico/src/datos/edificio.js';
const T = mkdtempSync(join(tmpdir(), 'deptos-')), SAL = new URL('../publico/ingreso-deptos/', import.meta.url).pathname, CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const svg = hojas.find((h) => h.d.id === 'piso-tipo').svg(), [x0, y0] = /<clipPath id="c0"><rect x="([\d.]+)" y="([\d.]+)"/.exec(svg).slice(1).map((v) => +v + 0.3), K = 8, EDI = -1;      // la lámina va a 1:125 y su marco empieza en −1.0, −1.0
const { cx, cy } = E.planta, A = [-0.45, -0.30, 8.62, 11.26], X = ([a, b, c, d]) => [2 * cx - c, b, 2 * cx - a, d], Y = ([a, b, c, d]) => [a, 2 * cy - d, c, 2 * cy - b], W = 1300, H = Math.round(W * (A[3] - A[1]) / (A[2] - A[0]));
for (const [letra, [a, b, c, d]] of Object.entries({ a: A, b: X(A), c: Y(A), d: X(Y(A)) })) {
  const v = `${x0 + (a - EDI) * K} ${y0 + (b - EDI) * K} ${(c - a) * K} ${(d - b) * K}`, html = join(T, letra + '.html'), png = join(T, letra + '.png');
  writeFileSync(html, `<!DOCTYPE html><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&display=block" rel="stylesheet"><style>body{margin:0}svg{display:block}</style>${svg.replace(/viewBox="[^"]+" width="[^"]+" height="[^"]+"/, `viewBox="${v}" width="${W}" height="${H}"`)}`);
  corre(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--virtual-time-budget=9000', `--window-size=${W},${H}`, `--user-data-dir=${join(T, 'perfil')}`, `--screenshot=${png}`, 'file://' + html], { stdio: 'ignore' });
  corre('cwebp', ['-quiet', '-q', '84', png, '-o', join(SAL, letra + '.webp')]);
}
console.log('4 planos en publico/ingreso-deptos');
