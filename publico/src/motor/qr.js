// ─────────────────────────────────────────────────────────────────────────────
//  QR · el código de ayuda. Es el mismo en los uniformes, en los cuadros y en el modelo 3D: si cambia la liga, cambia en todos.
//  Siempre de 29 × 29 (versión 3) y corrección Q: se sigue leyendo aunque se tape o se manche la cuarta parte.
//  La liga va en mayúsculas porque así cabe en menos cuadritos, y con cuadritos más grandes se lee de más lejos.
// ─────────────────────────────────────────────────────────────────────────────
export const LIGA = 'HTTPS://DEPARTAMENTO.CAPITALTORREON.COM/AYUDA', LADO = 29, ORILLA = 4;       // la orilla blanca es parte del código: sin ella no se lee
const ABC = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:', CABEN = 47, DATOS = 34, EC = 18, BLOQUES = 2;

// Reed-Solomon en GF(256)
const EXP = [], LOG = []; for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x = x << 1 ^ (x & 128 ? 0x11d : 0); }
const por = (a, b) => (a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0);
const GEN = (() => { let g = [1]; for (let i = 0; i < EC; i++) { const n = Array(g.length + 1).fill(0); g.forEach((c, j) => { n[j] ^= c; n[j + 1] ^= por(c, EXP[i]); }); g = n; } return g; })();
const corrige = (d) => { const r = [...d, ...Array(EC).fill(0)]; for (let i = 0; i < d.length; i++) { const k = r[i]; if (k) GEN.forEach((c, j) => { r[i + j] ^= por(c, k); }); } return r.slice(d.length); };

function palabras(texto) {
  if (texto.length > CABEN || [...texto].some((c) => !ABC.includes(c))) throw new Error('Esa liga no cabe en el código');
  let b = '0010' + texto.length.toString(2).padStart(9, '0'); for (let i = 0; i < texto.length; i += 2) b += i + 1 < texto.length ? (ABC.indexOf(texto[i]) * 45 + ABC.indexOf(texto[i + 1])).toString(2).padStart(11, '0') : ABC.indexOf(texto[i]).toString(2).padStart(6, '0');
  b = (b + '0000').slice(0, DATOS * 8); b = b.padEnd(Math.ceil(b.length / 8) * 8, '0'); const d = b.match(/.{8}/g).map((x) => parseInt(x, 2)); for (let i = 0; d.length < DATOS; i++) d.push(i % 2 ? 17 : 236);
  const n = DATOS / BLOQUES, l = Array.from({ length: BLOQUES }, (_, i) => d.slice(i * n, (i + 1) * n)), e = l.map(corrige), sale = [];
  for (const [g, m] of [[l, n], [e, EC]]) for (let i = 0; i < m; i++) for (const x of g) sale.push(x[i]); return sale;
}
const MASCARAS = [(f, c) => (f + c) % 2, (f) => f % 2, (f, c) => c % 3, (f, c) => (f + c) % 3, (f, c) => ((f >> 1) + (c / 3 | 0)) % 2, (f, c) => f * c % 2 + f * c % 3, (f, c) => (f * c % 2 + f * c % 3) % 2, (f, c) => ((f + c) % 2 + f * c % 3) % 2];

function pinta(datos, k) {
  const m = Array.from({ length: LADO }, () => Array(LADO).fill(null)), N = LADO - 1;
  for (const [f0, c0] of [[0, 0], [0, LADO - 7], [LADO - 7, 0]]) for (let i = -1; i < 8; i++) for (let j = -1; j < 8; j++) if (m[f0 + i]?.[c0 + j] !== undefined) { const a = Math.max(Math.abs(i - 3), Math.abs(j - 3)); m[f0 + i][c0 + j] = a !== 2 && a < 4; }
  for (let i = 8; i < LADO - 8; i++) m[6][i] = m[i][6] = i % 2 === 0;
  for (let i = -2; i < 3; i++) for (let j = -2; j < 3; j++) m[22 + i][22 + j] = Math.max(Math.abs(i), Math.abs(j)) !== 1;
  let v = (3 << 3 | k) << 10; for (let i = 14, r = v; i >= 10; i--) if (r >> i & 1) { r ^= 0x537 << (i - 10); v = (3 << 3 | k) << 10 | r & 1023; } v ^= 0x5412;       // qué corrección y qué máscara lleva
  for (let i = 0; i < 15; i++) {
    const b = (v >> i & 1) === 1; m[i < 6 ? i : i < 8 ? i + 1 : LADO - 15 + i][8] = b; m[8][i < 8 ? N - i : i === 8 ? 7 : 14 - i] = b;
  }
  m[LADO - 8][8] = true;
  const bits = datos.flatMap((d) => Array.from({ length: 8 }, (_, i) => d >> (7 - i) & 1)); let n = 0, sube = true;
  for (let c = N; c > 0; c -= 2) { if (c === 6) c--; for (let i = 0; i < LADO; i++) { const f = sube ? N - i : i; for (const x of [c, c - 1]) if (m[f][x] === null) m[f][x] = !!((bits[n++] || 0) ^ (MASCARAS[k](f, x) === 0)); } sube = !sube; }
  return m;
}
// Entre menos manchas y rayas largas, mejor lo lee la cámara
function pena(m) {
  let p = 0, negros = 0; const t = m[0].map((_, c) => m.map((f) => f[c]));
  for (const g of [m, t]) for (const f of g) { const s = f.map(Number).join(''); for (const r of s.match(/0{5,}|1{5,}/g) || []) p += r.length - 2; for (let i = 0; i < LADO - 10; i++) if (/^(10111010000|00001011101)$/.test(s.slice(i, i + 11))) p += 40; }
  for (let f = 0; f < LADO; f++) for (let c = 0; c < LADO; c++) { negros += m[f][c]; if (f && c && m[f][c] === m[f - 1][c] && m[f][c] === m[f][c - 1] && m[f][c] === m[f - 1][c - 1]) p += 3; }
  return p + Math.floor(Math.abs(negros / LADO ** 2 - 0.5) * 20) * 10;
}
let hecho = {};
export const qr = (texto = LIGA) => (hecho[texto] ||= (() => { const d = palabras(texto); return MASCARAS.map((_, k) => pinta(d, k)).map((m) => [pena(m), m]).sort((a, b) => a[0] - b[0])[0][1]; })());
// Los cuadritos negros como un solo trazo de SVG, sin rayitas entre uno y otro
export const trazo = (m = qr()) => m.map((f, y) => f.map((v, x) => (v && !f[x - 1] ? `M${x} ${y}h${(f.indexOf(false, x) < 0 ? LADO : f.indexOf(false, x)) - x}v1H${x}z` : '')).join('')).join('');
export const qrSVG = (cm) => `<svg xmlns="http://www.w3.org/2000/svg" ${cm ? `width="${cm}cm" height="${cm}cm" ` : ''}viewBox="${-ORILLA} ${-ORILLA} ${LADO + 2 * ORILLA} ${LADO + 2 * ORILLA}" shape-rendering="crispEdges"><path fill="#fff" d="M${-ORILLA} ${-ORILLA}h${LADO + 2 * ORILLA}v${LADO + 2 * ORILLA}h-${LADO + 2 * ORILLA}z"/><path d="${trazo()}"/></svg>`;

// ── El cuadro de los pasillos ───────────────────────────────────────────────
// 50 × 70 cm. Lo pintan igual el modelo 3D, la muestra en pantalla y el archivo para imprimir: `ctx` es un lienzo y `W` su ancho en puntos
export const CUADRO = { ancho: 0.50, alto: 0.70, centro: 1.50 };
export function cartel(ctx, W) {
  const u = W / 100, H = W * CUADRO.alto / CUADRO.ancho, letra = (t, y, peso, tam, color = '#0b0c10') => { ctx.fillStyle = color; ctx.font = `${peso} ${tam * u}px "Space Grotesk", Inter, Helvetica, Arial, sans-serif`; ctx.fillText(t, W / 2, y * u); };
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  letra('¿Necesitas', 19, 700, 14); letra('ayuda?', 33, 700, 14);
  // El código termina en punto entero: así cada cuadrito sale igual de ancho y parejo
  const m = qr(), q = Math.floor(68 * u / LADO), x0 = Math.round((W - q * LADO) / 2), y0 = Math.round(43 * u); ctx.fillStyle = '#000000'; m.forEach((f, y) => f.forEach((v, x) => { if (v) ctx.fillRect(x0 + x * q, y0 + y * q, q, q); }));
  ctx.fillStyle = '#f7931a'; ctx.fillRect(0, H - 13 * u, W, 13 * u); letra('Escanea y pide', 122.500, 600, 7.200); letra('Departamento Ideal', 134.800, 600, 5);
}

// ── La espalda del uniforme ─────────────────────────────────────────────────
// 24 × 32 cm, sobre blanco: así el mismo archivo sirve para una prenda de cualquier color
export const ESPALDA = { ancho: 24, alto: 32 };
export function espalda(ctx, W) {
  const u = W / 100, H = W * ESPALDA.alto / ESPALDA.ancho; ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H); ctx.fillStyle = '#0b0c10'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.font = `700 ${15 * u}px "Space Grotesk", Inter, Helvetica, Arial, sans-serif`;
  ctx.fillText('¿Necesitas', W / 2, 19 * u); ctx.fillText('ayuda?', W / 2, 34 * u); const q = Math.floor(80 * u / LADO), x0 = Math.round((W - q * LADO) / 2), y0 = Math.round(44 * u); ctx.fillStyle = '#000000'; qr().forEach((f, y) => f.forEach((v, x) => { if (v) ctx.fillRect(x0 + x * q, y0 + y * q, q, q); }));
}
