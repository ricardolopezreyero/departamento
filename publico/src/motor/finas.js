// ─────────────────────────────────────────────────────────────────────────────
//  FINAS · los muebles que de cerca merecen su propio dibujo
//  Lo que no está aquí se dibuja igual que en piezas.js, pero con la pluma fina:
//  cantos matados, telas con volumen y hojas. Misma forma de llamarse: (p, L, D, m, ctx).
//  u corre a lo largo del muro, v hacia el cuarto, z hacia arriba.
// ─────────────────────────────────────────────────────────────────────────────
import { HALO, escena } from './lote.js';
import { GYM_FINO } from './gimnasio.js';
const { cos, sin, PI, min, max, round } = Math, TAU = PI * 2;
const techo = ctx => (ctx && ctx.techo) || 3.0;

// ── Cosas chicas: lo que hace que un cuarto se vea vivido ────────────────────
export const jala = (c, u, v, z0, z1) => {                                     // jaladera de barra: dos postes y un redondo
  c.curva('marco', [[u, v + 0.030, z0], [u, v + 0.030, (z0 + z1) / 2], [u, v + 0.030, z1]], 0.0055, 8, 0.5, 2);
  for (const z of [z0 + 0.02, z1 - 0.02]) c.rodillo('marco', u, v - 0.001, z, [[0.004, 0], [0.004, 0.030]], 'v', 8);
  for (const z of [z0, z1]) c.esf('marco', u, v + 0.030, z, 0.0055, undefined, 1);
};
export const jalaH = (c, u, v, z, ancho) => {
  c.rodillo('marco', u - ancho / 2, v + 0.026, z, [[1e-4, 0], [0.0055, 0], [0.0055, ancho], [1e-4, ancho]], 'u', 8);
  for (const s of [-1, 1]) c.rodillo('marco', u + s * (ancho / 2 - 0.02), v - 0.001, z, [[0.004, 0], [0.004, 0.026]], 'v', 8);
};
export function libro(p, mat, u1, v1, u2, v2, z0, z1, k = 0) {                 // parado en su repisa, con el lomo hacia el cuarto
  if (mat === 'nogal' || mat === 'roble') mat = k % 2 ? 'telaAzul' : 'telaTerra';
  const w = u2 - u1; if (w > 0.055) { libro(p, mat, u1, v1, u1 + w * 0.46, v2, z0, z1, k); libro(p, ['tela', 'telaGris', 'telaVerde', 'blanco'][Math.abs(k) % 4], u1 + w * 0.48, v1, u2, v2 - 0.012, z0, z1 - 0.018, k + 1); return; }
  const e = 0.0025;
  p.c('papel', u1 + e, v1 + 0.004, u2 - e, v2 - 0.006, z0 + 0.003, z1 - 0.004);
  p.c(mat, u1, v1, u1 + e, v2 - 0.004, z0, z1, [0, 0, 0]); p.c(mat, u2 - e, v1, u2, v2 - 0.004, z0, z1, [0, 0, 0]);
  p.loft(mat, [[z0, u1 + w / 2, v2 - 0.006, w / 2, 0.006], [z1, u1 + w / 2, v2 - 0.006, w / 2, 0.006]], { seg: 10 });
  p.c(mat === 'oro' || mat === 'blanco' || mat === 'tela' ? 'negro' : 'papel', u1 + w * 0.32, v2 - 0.0004, u1 + w * 0.68, v2 + 0.0003, z1 - (z1 - z0) * 0.42, z1 - (z1 - z0) * 0.14, [0, 0, 0]);
}
export function libroAcostado(p, mat, u, v, z, [w, d, h], giro = 0) {
  p.girada('papel', u, v, z + h / 2, [w - 0.008, d - 0.008, h - 0.005], [giro]); p.girada(mat, u, v, z + 0.0015, [w, d, 0.003], [giro]); p.girada(mat, u, v, z + h - 0.0015, [w, d, 0.003], [giro]);
  p.girada(mat, u - cos(giro) * (w / 2 - 0.002), v + sin(giro) * (w / 2 - 0.002), z + h / 2, [0.004, d, h], [giro]);
}
export function taza(p, u, v, z, mat = 'ceramica', r = 0.040, h = 0.085, a = 0.6) {
  p.torno(mat, u, v, [[1e-4, z], [r * 0.72, z], [r * 0.80, z + 0.006], [r * 0.97, z + h * 0.45], [r, z + h], [r - 0.003, z + h + 0.001], [r - 0.006, z + h - 0.003], [r * 0.80, z + h * 0.4], [r * 0.6, z + 0.012], [1e-4, z + 0.010]], 26);
  p.torno('nogal', u, v, [[1e-4, z + h * 0.80], [r * 0.90, z + h * 0.80]], 20);                                     // el café
  const c = cos(a), s = sin(a), R = h * 0.30; p.curva(mat, [[0, 0.30], [0.75, 0.40], [1, 0], [0.75, -0.40], [0, -0.30]].map(([d, q]) => [u + c * (r * 0.95 + d * R * 0.95), v + s * (r * 0.95 + d * R * 0.95), z + h * 0.52 + q * h]), 0.0042, 8);
}
export const plato = (p, u, v, z, r = 0.12, mat = 'ceramica') => p.torno(mat, u, v, [[1e-4, z], [r * 0.6, z], [r, z + 0.014], [r, z + 0.017], [r * 0.62, z + 0.005], [1e-4, z + 0.004]], 34);
export function botella(p, mat, u, v, z, r, h, tapa = 'marco', bomba = false) {
  p.torno(mat, u, v, [[1e-4, z], [r * 0.94, z], [r, z + 0.006], [r, z + h * 0.80], [r * 0.90, z + h * 0.88], [r * 0.42, z + h * 0.93], [r * 0.40, z + h], [1e-4, z + h]], 20);
  p.torno('papel', u, v, [[r * 1.006, z + h * 0.24], [r * 1.006, z + h * 0.62]], 20);                               // etiqueta
  p.torno(tapa, u, v, [[r * 0.46, z + h * 0.97], [r * 0.46, z + h * 1.09], [1e-4, z + h * 1.09]], 14);
  if (bomba) { p.curva(tapa, [[u, v, z + h * 1.08], [u, v, z + h * 1.26], [u, v + 0.012, z + h * 1.29], [u, v + 0.042, z + h * 1.26]], 0.0038, 7); }
}
export function florero(p, u, v, z, h = 0.20, mat = 'cantera', k = 0, ramo = 1) {
  const r = h * 0.30; p.torno(mat, u, v, [[1e-4, z], [r * 0.62, z], [r * 0.92, z + h * 0.16], [r, z + h * 0.36], [r * 0.80, z + h * 0.66], [r * 0.40, z + h * 0.88], [r * 0.46, z + h], [r * 0.38, z + h], [r * 0.32, z + h * 0.88], [1e-4, z + h * 0.7]], 30);
  if (!ramo) return; const q = p.capa('vegetacion'), n = 9, l = [];
  for (let i = 0; i < n; i++) { const a = i * 2.4 + k, d = 0.20 + (i % 3) * 0.16, R = h * 1.25 * ramo; q.curva('tronco', [[u, v, z + h * 0.8], [u + cos(a) * d * R * 0.25, v + sin(a) * d * R * 0.25, z + h * 1.2], [u + cos(a) * d * R * 0.7, v + sin(a) * d * R * 0.7, z + h + R * 0.5]], 0.0022, 5); l.push({ c: [u + cos(a) * d * R * 0.42, v + sin(a) * d * R * 0.42, z + h * 1.05], n: [cos(a) * d, sin(a) * d, 0.75], luz: [cos(a) * 0.5, sin(a) * 0.5, 0.8], t: R * (0.9 + (i % 4) * 0.09), g: a, doble: true }); }
  q.ramos(['fronda2', 'fronda1', 'frondaSeca'][k % 3], l, k % 2 ? 0 : 2);
}
export function control(p, u, v, z, giro = 0) {
  p.girada('negro', u, v, z + 0.008, [0.038, 0.155, 0.014], [giro]); const at = (a, b) => [u + a * cos(giro) + b * sin(giro), v - a * sin(giro) + b * cos(giro)];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const [x, y] = at((j - 1) * 0.010, 0.012 + i * 0.014); p.cil(i === 0 && j === 0 ? 'fuego' : 'telaGris', x, y, 0.0033, z + 0.0148, z + 0.0165); }
  const [x, y] = at(0, -0.035); p.torno('inox', x, y, [[1e-4, z + 0.0162], [0.013, z + 0.0162], [0.013, z + 0.0145]], 20);
}
export const toalla = (p, mat, u1, u2, v, z0, z1, dentro = 0.02) => {          // colgada de una barra: cae por los dos lados, con su dobladillo
  p.pano(mat, [[v - 0.012, z0 + 0.10], [v - 0.012, z1 - 0.012], [v, z1], [v + 0.012, z1 - 0.012], [v + 0.013, (z0 + z1) / 2], [v + 0.014, z0]], u1, u2, { onda: 0.004, n: 12, g: 0.007 });
  p.rodillo('inox', u1 - dentro, v, z1 - 0.010, [[1e-4, 0], [0.007, 0], [0.007, u2 - u1 + 2 * dentro], [1e-4, u2 - u1 + 2 * dentro]], 'u', 12);
};
// Lámpara: pantalla de tela abierta arriba y abajo, con el foco adentro
export function pantalla(p, u, v, z0, z1, r0, r1) {
  p.capa('luces').torno('luz', u, v, [[r0, z0], [r1, z1], [r1 - 0.003, z1], [r0 - 0.003, z0]], 36);
  for (const [r, z] of [[r0, z0], [r1, z1]]) p.toro('tela', u, v, z, r - 0.001, 0.0026);
  p.capa('luces').esf('luz', u, v, (z0 + z1) / 2 - 0.02, 0.028, undefined, 2);
  for (const a of [0, 2.09, 4.19]) p.curva('marco', [[u, v, z1 - 0.03], [u + cos(a) * r1 * 0.5, v + sin(a) * r1 * 0.5, z1 - 0.012], [u + cos(a) * (r1 - 0.003), v + sin(a) * (r1 - 0.003), z1 - 0.004]], 0.0018, 5);
}
export function colganteFino(p, u, v, zTecho, zLuz, r, mat) {
  p.cil('marco', u, v, 0.055, zTecho - 0.022, zTecho); p.curva('negro', [[u, v, zLuz + 0.17], [u, v, (zLuz + zTecho) / 2], [u, v, zTecho - 0.02]], 0.0030, 7);
  const h = 0.17, perfil = [[r, 0], [r * 0.99, 0.010], [r * 0.90, h * 0.32], [r * 0.66, h * 0.66], [r * 0.36, h * 0.88], [r * 0.17, h * 0.95], [r * 0.15, h * 1.12], [1e-4, h * 1.14]];
  p.torno(mat, u, v, perfil.map(([a, z]) => [a, zLuz + z]), 40);
  p.torno('oro', u, v, [...perfil].slice(0, 6).reverse().map(([a, z]) => [max(a - 0.004, 1e-4), zLuz + z - 0.001]), 40);     // por dentro, dorada
  p.capa('luces').esf('luz', u, v, zLuz + 0.055, 0.034, undefined, 2); p.cil('marco', u, v, 0.016, zLuz + 0.085, zLuz + 0.15);
}

// ── Asientos ─────────────────────────────────────────────────────────────────
export function sillaFina(p, u, v, mat, giro) {
  const a = [PI, 0, PI / 2, -PI / 2][giro], C = cos(a), S = sin(a), at = (x, y) => [u + x * C + y * S, v - x * S + y * C];      // y = hacia el frente de la silla
  const s = 0.22;
  for (const [x, y] of [[-1, 1], [1, 1]]) p.viga('nogal', [...at(x * 0.200, y * 0.190), 0], [...at(x * 0.185, y * 0.170), 0.43], 0.026, 0.026);
  for (const x of [-1, 1]) { p.viga('nogal', [...at(x * 0.195, -0.225), 0], [...at(x * 0.185, -0.185), 0.45], 0.026, 0.028); p.viga('nogal', [...at(x * 0.185, -0.185), 0.44], [...at(x * 0.180, -0.245), 0.86], 0.024, 0.026); }
  for (const y of [-0.17, 0.17]) p.viga('nogal', [...at(-0.18, y), 0.405], [...at(0.18, y), 0.405], 0.020, 0.045);
  for (const x of [-0.18, 0.18]) p.viga('nogal', [...at(x, -0.17), 0.405], [...at(x, 0.17), 0.405], 0.020, 0.045);
  p.acojinada(mat, ...at(0, 0.005), 0.455, [2 * s, 2 * s - 0.01, 0.062], [a], { radio: 0.42, panza: 0.10 });
  p.acojinada(mat, ...at(0, -0.215), 0.715, [0.385, 0.050, 0.30], [a, -0.14], { radio: 0.46, panza: 0.12 });
}
export function bancoFino(p, u, v) {
  p.torno('marco', u, v, [[1e-4, 0], [0.185, 0], [0.188, 0.006], [0.180, 0.012], [0.06, 0.022], [0.030, 0.050], [0.026, 0.09]], 44);
  p.torno('marco', u, v, [[0.026, 0.08], [0.026, 0.34], [0.019, 0.345], [0.019, 0.61], [0.075, 0.625], [0.075, 0.632]], 20);
  p.toro('marco', u, v, 0.235, 0.135, 0.0085); for (const a of [0.4, 2.5, 4.6]) p.rodilloA('marco', [u, v, 0.235], [u + cos(a) * 0.135, v + sin(a) * 0.135, 0.235], 0.006);
  p.curva('marco', [[u + 0.03, v, 0.612], [u + 0.09, v, 0.608], [u + 0.13, v, 0.598]], 0.0045, 7);                             // palanca de altura
  p.torno('nogal', u, v, [[1e-4, 0.630], [0.165, 0.630], [0.172, 0.636], [0.172, 0.646], [1e-4, 0.646]], 44);
  p.torno('telaTerra', u, v, [[0.150, 0.645], [0.172, 0.652], [0.180, 0.668], [0.176, 0.690], [0.158, 0.703], [0.10, 0.703], [0.03, 0.698], [1e-4, 0.690]], 48);
  p.torno('telaTerra', u, v, [[0.012, 0.689], [0.012, 0.695], [1e-4, 0.698]], 14); p.toro('nogal', u, v, 0.665, 0.1800, 0.0026);   // botón al centro y costura
}

// ── Árboles y matas ──────────────────────────────────────────────────────────
export function arbolFino(p, u, v, z, alto, copa, k, MASAS) {
  const q = p.capa('vegetacion'), h = alto * 0.72, r = 0.045 + copa * 0.045;
  q.torno('tronco', u, v, [[r * 1.9, z - 0.02], [r * 1.35, z + 0.05], [r * 1.05, z + 0.18], [r * 0.92, z + h * 0.45], [r * 0.72, z + h * 0.8], [r * 0.45, z + h]], 14);
  MASAS.forEach(([du, dv, dz, f], i) => {
    const X = u + du * copa, Y = v + dv * copa, Z = z + alto * dz, a = i * 1.7 + k;
    q.curva('tronco', [[u, v, z + h * (0.62 + (i % 3) * 0.10)], [u + (X - u) * 0.45 + cos(a) * 0.05, v + (Y - v) * 0.45 + sin(a) * 0.05, z + h * 0.80 + (Z - z - h) * 0.25], [X, Y, Z - copa * f * 0.25]], r * 0.34, 6);
    q.masa(['hoja', 'hoja2', 'hoja', 'hoja3', 'hoja2', 'hoja2', 'hoja3'][(i + k) % 7], X, Y, Z, copa * f, [1, 0.86, 1], { dibujo: 0, tam: min(0.62, 0.34 + copa * f * 0.18), cuantos: round(min(210, 46 + 62 * (copa * f) ** 1.6)), k: i + k, nucleo: 0.50 });
  });
}
export function mataFina(q, u, v, z, r, k = 0) {
  if (k % 4 === 3) {                                                            // cada cuatro, una de tiras: rompe la forma de bola
    const l = []; for (let i = 0; i < 13; i++) { const a = i * 2.4 + k, s = 0.10 + (i % 4) * 0.13; l.push({ c: [u + cos(a) * r * 0.16, v + sin(a) * r * 0.16, z], n: [cos(a) * s, sin(a) * s, 1], luz: [cos(a) * 0.4, sin(a) * 0.4, 0.9], t: r * 2.0, g: a, doble: false }); }
    return q.ramos(k % 8 === 3 ? 'frondaSeca' : 'fronda3', l, 3);
  }
  q.masa(k % 3 === 0 ? 'hoja2' : k % 3 === 1 ? 'hoja' : 'hoja3', u, v, z + r * 0.55, r, [1, 0.8, 1], { dibujo: k % 3 === 1 ? 0 : 2, tam: r * 0.95, cuantos: 34, k, nucleo: 0.62 });
}
// Hierba y piedras de una cama de tierra: nadie deja la tierra pelona
export function tierraViva(p, u1, v1, u2, v2, z, k = 0) {
  const q = p.capa('vegetacion'), A = (u2 - u1) * (v2 - v1), n = min(90, round(A * 26)), l = []; let s = 7 + k; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) l.push({ c: [u1 + R() * (u2 - u1), v1 + R() * (v2 - v1), z], n: [R() - 0.5, R() - 0.5, 1.3], luz: [0, 0, 1], t: 0.12 + R() * 0.12, g: R() * TAU, doble: true });
  if (n) q.ramos('fronda1', l, i2(k));
  for (let i = 0; i < min(40, A * 14); i++) q.esf('cantera', u1 + 0.02 + R() * (u2 - u1 - 0.04), v1 + 0.02 + R() * (v2 - v1 - 0.04), z + 0.004, 0.012 + R() * 0.018, [1, 0.6, 0.8 + R() * 0.4], 1);
}
const i2 = k => (k % 2 ? 2 : 3);

// ── Contactos y apagadores ───────────────────────────────────────────────────
// Se dibuja por las dos caras del muro: la de adentro no se ve, y así no hay que decir de qué lado está el cuarto
export function placaFina(l, x, y, z, t, enX) {
  for (const s of [-1, 1]) {
    // u a lo largo del muro, v hacia el cuarto
    const p = l.plumaEn(x, y, z, enX ? (s > 0 ? PI / 2 : -PI / 2) : (s > 0 ? 0 : PI), 'equipos'), a = t === 'f' ? 0.058 : 0.038, h = 0.059, f = 0.0075;
    const base = t === 'f' ? 'negro' : 'ceramica';
    p.c(base, -a, 0, a, f, -h, h); p.c('telaGris', -a - 0.0012, 0, a + 0.0012, 0.0012, -h - 0.0012, h + 0.0012, [0, 0, 0]);                     // y la sombra de la junta con el muro
    const hoyo = (u, w, z0, alto) => p.c('negro', u - w / 2, f - 0.001, u + w / 2, f + 0.0009, z0 - alto / 2, z0 + alto / 2, [0, 0, 0]);
    const toma = zc => { p.c('blanco', -0.0175, f - 0.001, 0.0175, f + 0.0016, zc - 0.0145, zc + 0.0145);
      for (const [u, k] of [[-0.0065, 0.0095], [0.0065, 0.0075]]) p.c('negro', u - 0.0011, f + 0.001, u + 0.0011, f + 0.0022, zc + 0.003 - k / 2 + 0.001, zc + 0.003 + k / 2 + 0.001, [0, 0, 0]);
      p.rodillo('negro', 0, f + 0.001, zc - 0.0075, [[1e-4, 0.0012], [0.0024, 0.0012], [0.0024, 0]].reverse(), 'v', 12); };
    if (t === 'a') {                                                                                                                            // dos teclas; la primera, encendida
      for (const [i, u] of [[0, -0.017], [1, 0.017]]) { p.c('negro', u - 0.0155, f - 0.001, u + 0.0155, f + 0.0006, -0.036, 0.036, [0, 0, 0]); p.girada('ceramica', u, f + 0.0025, 0, [0.0285, 0.007, 0.069], [0, i ? 0.075 : -0.075], 0.002); }
      p.capa('luces').c('luzVerde', -0.0185, f + 0.004, -0.0155, f + 0.0072, -0.030, -0.028, [0, 0, 0]);
    } else if (t === 'f') { p.rodillo('goma', 0, f - 0.001, 0, [[0.030, 0], [0.030, 0.003], [0.026, 0.004], [0.026, 0.001], [1e-4, 0.001]], 'v', 32); for (const b of [0.4, 2.5, 4.7]) p.girada('blanco', cos(b) * 0.013, f + 0.0009, sin(b) * 0.013, [0.0032, 0.0018, 0.011], [0, 0, -b]); }
    else if (t === 'd') { for (const u of [-0.013, 0.013]) { p.c('blanco', u - 0.010, f - 0.001, u + 0.010, f + 0.0014, -0.012, 0.012); hoyo(u, 0.0118, 0.000, 0.0100); p.c('oro', u - 0.004, f + 0.0008, u + 0.004, f + 0.0012, 0.0022, 0.0030, [0, 0, 0]); } }
    else { toma(0.0215); toma(-0.0215); if (t === 'u') for (const u of [-0.0265, 0.0265]) { p.girada('blanco', u, f, 0, [0.0066, 0.0022, 0.0122], [0, 0, 0], 0.001); p.c('negro', u - 0.0016, f + 0.0009, u + 0.0016, f + 0.0015, -0.0044, 0.0044, [0, 0, 0]); p.c('inox', u - 0.0004, f + 0.0014, u + 0.0004, f + 0.0017, -0.0032, 0.0032, [0, 0, 0]); }   // los dos cargadores, uno a cada lado
      if (t === 'g') { for (const [zc, c] of [[0.0032, 'fuego'], [-0.0032, 'negro']]) p.c(c, -0.0085, f - 0.001, 0.0085, f + 0.0026, zc - 0.0022, zc + 0.0022); p.capa('luces').c('luzVerde', 0.0115, f, 0.0135, f + 0.0018, -0.001, 0.001, [0, 0, 0]); } }
    for (const zz of [-0.050, 0.050]) if (t !== 'a') p.rodillo('inox', 0, f - 0.001, zz, [[0.0026, 0], [0.0026, 0.0014], [1e-4, 0.0018]], 'v', 10);
  }
}

// ── Gimnasio ─────────────────────────────────────────────────────────────────
// v = 0 es la torre de placas (contra el muro o la columna) y la persona queda hacia el pasillo
const PT = 'pintado', TZ = 'tapiz';
function pila(p, u, v, alto = 1.62, placas = 13) {                               // torre: marco, dos guías cromadas, placas con su pasador
  for (const s of [-1, 1]) { p.viga(PT, [u + s * 0.205, v, 0], [u + s * 0.205, v, alto + 0.12], 0.05, 0.05); p.cil('cromo', u + s * 0.095, v, 0.011, 0.10, alto + 0.06); }
  p.viga(PT, [u - 0.23, v, alto + 0.10], [u + 0.23, v, alto + 0.10], 0.05, 0.07); p.viga(PT, [u - 0.23, v, 0.06], [u + 0.23, v, 0.06], 0.07, 0.07);
  for (let i = 0; i < placas; i++) { const z = 0.13 + i * 0.047; p.c('negro', u - 0.150, v - 0.055, u + 0.150, v + 0.055, z, z + 0.043); p.c('papel', u - 0.022, v + 0.0550, u + 0.022, v + 0.0556, z + 0.012, z + 0.031, [0, 0, 0]); p.rodillo('cromo', u + 0.045, v + 0.050, z + 0.0215, [[0.0055, 0], [0.0055, 0.0055], [1e-4, 0.0056]], 'v', 10); }
  const zp = 0.13 + 6 * 0.047 + 0.0215; p.rodillo('acento', u + 0.045, v + 0.052, zp, [[0.005, 0], [0.005, 0.03], [0.013, 0.032], [0.013, 0.052], [1e-4, 0.054]], 'v', 14);
  p.cil('cromo', u, v, 0.013, 0.13 + placas * 0.047, alto - 0.10); cable(p, [[u, v, alto - 0.12], [u, v, alto + 0.04]]);
  for (const s of [-1, 1]) p.c('goma', u + s * 0.205 - 0.035, v - 0.05, u + s * 0.205 + 0.035, v + 0.05, 0, 0.012);
}
const cable = (p, pts) => { for (let i = 1; i < pts.length; i++) p.rodilloA('negro', pts[i - 1], pts[i], 0.0032, 6); };
const polea = (p, u, v, z, r = 0.055, eje = 'u') => { p.rodillo('goma', eje === 'u' ? u - 0.012 : u, eje === 'u' ? v : v - 0.012, z, [[1e-4, 0], [r, 0], [r, 0.004], [r - 0.010, 0.009], [r - 0.010, 0.015], [r, 0.020], [r, 0.024], [1e-4, 0.024]], eje, 30); p.rodillo('cromo', eje === 'u' ? u - 0.018 : u, eje === 'u' ? v : v - 0.018, z, [[1e-4, 0], [0.011, 0], [0.011, 0.036], [1e-4, 0.036]], eje, 12); };
const mango = (p, a, b, r = 0.016) => { p.rodilloA('goma', a, b, r, 16); for (const q of [a, b]) p.esf('cromo', ...q, r * 1.02, undefined, 2); };
const patin = (p, u, v, w) => { p.viga(PT, [u - w / 2, v, 0.035], [u + w / 2, v, 0.035], 0.07, 0.055); for (const s of [-1, 1]) p.c('goma', u + s * w / 2 - 0.03, v - 0.042, u + s * w / 2 + 0.03, v + 0.042, 0, 0.012); };
const asiento = (p, u, v, z, w = 0.36, d = 0.36) => { p.acojinada(TZ, u, v, z, [w, d, 0.065], [0], { radio: 0.42, panza: 0.06 }); p.c(PT, u - w * 0.36, v - d * 0.36, u + w * 0.36, v + d * 0.36, z - 0.045, z - 0.030); p.viga(PT, [u, v, 0.06], [u, v, z - 0.04], 0.055, 0.055); p.rodillo('acento', u + 0.026, v, z * 0.55, [[0.006, 0], [0.006, 0.02], [0.016, 0.024], [0.016, 0.045], [1e-4, 0.047]], 'u', 14); };
const respaldo = (p, u, v, z, h, inc = 0.12, w = 0.30) => { p.acojinada(TZ, u, v, z + h / 2, [w, 0.070, h], [0, inc], { radio: 0.42, panza: 0.08 }); p.viga(PT, [u, v + 0.05, z - 0.05], [u, v + 0.05 + sin(inc) * h * 0.9, z + h * 0.86], 0.05, 0.03); };
const MAQUINAS = [
  function poleaAlta(p, c, D) {
    pila(p, c, 0.12); p.viga(PT, [c, 0.12, 0.035], [c, D - 0.10, 0.035], 0.07, 0.055); patin(p, c, D - 0.12, 0.62);
    p.viga(PT, [c, 0.12, 1.74], [c, 0.12, 2.12], 0.06, 0.06); p.viga(PT, [c, 0.08, 2.12], [c, 0.80, 2.18], 0.055, 0.07); polea(p, c, 0.16, 2.06); polea(p, c, 0.76, 2.10);
    cable(p, [[c, 0.12, 1.70], [c, 0.105, 2.06]]); cable(p, [[c, 0.16, 2.115], [c, 0.76, 2.155]]); cable(p, [[c, 0.815, 2.10], [c, 0.815, 1.86]]);
    p.curva('cromo', [[c - 0.44, 0.815, 1.70], [c - 0.36, 0.815, 1.785], [c - 0.14, 0.815, 1.82], [c, 0.815, 1.825], [c + 0.14, 0.815, 1.82], [c + 0.36, 0.815, 1.785], [c + 0.44, 0.815, 1.70]], 0.0135, 12);
    for (const s of [-1, 1]) mango(p, [c + s * 0.44, 0.815, 1.70], [c + s * 0.365, 0.815, 1.781], 0.017); p.cil('cromo', c, 0.815, 0.010, 1.83, 1.87);
    asiento(p, c, 1.10, 0.50); p.viga(PT, [c, 0.86, 0.05], [c, 0.86, 0.68], 0.055, 0.055);
    p.rodillo('cromo', c - 0.26, 0.86, 0.66, [[1e-4, 0], [0.012, 0], [0.012, 0.52], [1e-4, 0.52]], 'u'); for (const s of [-1, 1]) rolo(p, c + s * 0.155, 0.86, 0.66);
  },
  function prensa(p, c, D) {
    pila(p, c, 0.10, 1.30, 15); for (const s of [-1, 1]) { p.viga(PT, [c + s * 0.17, 0.14, 0.16], [c + s * 0.17, D - 0.06, 0.20], 0.05, 0.06); p.rodilloA('cromo', [c + s * 0.17, 0.60, 0.215], [c + s * 0.17, D - 0.12, 0.235], 0.014); }
    patin(p, c, 0.52, 0.66); patin(p, c, D - 0.10, 0.66);
    p.girada('negro', c, 0.42, 0.72, [0.56, 0.030, 0.62], [0, 0.16], 0.006); for (let i = 0; i < 7; i++) p.girada('goma', c, 0.440 - (i - 3) * 0.0128, 0.72 + (i - 3) * 0.078, [0.50, 0.010, 0.020], [0, 0.16]);          // plataforma con estrías
    for (const s of [-1, 1]) p.viga(PT, [c + s * 0.20, 0.32, 0.18], [c + s * 0.20, 0.38, 0.80], 0.05, 0.05);
    p.c(PT, c - 0.21, 0.96, c + 0.21, 1.40, 0.24, 0.28); p.acojinada(TZ, c, 1.06, 0.345, [0.44, 0.40, 0.09], [0, 0.10], { radio: 0.42 }); p.acojinada(TZ, c, 1.355, 0.66, [0.42, 0.085, 0.66], [0, 0.42], { radio: 0.42 });
    p.acojinada(TZ, c, 1.46, 1.03, [0.26, 0.075, 0.17], [0, 0.42], { radio: 0.45 }); p.viga(PT, [c, 1.34, 0.26], [c, 1.50, 0.86], 0.06, 0.05);
    for (const s of [-1, 1]) { p.curva('cromo', [[c + s * 0.21, 1.16, 0.27], [c + s * 0.29, 1.16, 0.30], [c + s * 0.30, 1.15, 0.44]], 0.012, 10); mango(p, [c + s * 0.30, 1.15, 0.44], [c + s * 0.30, 1.13, 0.55]); }
    cable(p, [[c, 0.10, 1.34], [c, 0.24, 1.30], [c, 0.30, 0.40], [c, 0.95, 0.27]]);
  },
  function pecho(p, c, D) {
    pila(p, c, 0.12); p.viga(PT, [c, 0.12, 0.035], [c, D - 0.10, 0.035], 0.07, 0.055); patin(p, c, D - 0.12, 0.60);
    asiento(p, c, 0.98, 0.48, 0.38, 0.40); respaldo(p, c, 0.80, 0.56, 0.68, -0.10, 0.30); p.viga(PT, [c, 0.72, 0.05], [c, 0.66, 1.50], 0.06, 0.06);
    p.rodillo('cromo', c - 0.36, 0.62, 1.50, [[1e-4, 0], [0.020, 0], [0.020, 0.72], [1e-4, 0.72]], 'u');
    for (const s of [-1, 1]) { p.curva(PT, [[c + s * 0.35, 0.62, 1.50], [c + s * 0.42, 0.74, 1.34], [c + s * 0.42, 0.98, 1.08], [c + s * 0.40, 1.10, 0.92]], 0.024, 12); p.rodillo('goma', s > 0 ? c + 0.33 : c - 0.38, 0.62, 1.50, [[1e-4, 0], [0.040, 0], [0.040, 0.05], [1e-4, 0.05]], 'u', 22); mango(p, [c + s * 0.40, 1.10, 0.93], [c + s * 0.26, 1.12, 0.93]); mango(p, [c + s * 0.41, 1.05, 1.02], [c + s * 0.41, 1.13, 0.86], 0.015); }
    cable(p, [[c, 0.12, 1.70], [c, 0.30, 1.66], [c, 0.60, 1.52]]); polea(p, c, 0.30, 1.62, 0.045); p.viga(PT, [c, 0.12, 1.72], [c, 0.66, 1.52], 0.05, 0.05);
  },
  function remo(p, c, D) {
    pila(p, c, 0.12); p.viga(PT, [c, 0.12, 0.035], [c, D - 0.10, 0.035], 0.07, 0.055); patin(p, c, D - 0.12, 0.60);
    asiento(p, c, 1.16, 0.46, 0.36, 0.34); p.acojinada(TZ, c, 0.80, 0.98, [0.26, 0.085, 0.42], [0, 0.04], { radio: 0.42 }); p.viga(PT, [c, 0.72, 0.05], [c, 0.72, 1.12], 0.06, 0.06); p.viga(PT, [c, 0.72, 0.98], [c, 0.78, 0.98], 0.05, 0.10);
    for (const s of [-1, 1]) {
      p.curva(PT, [[c + s * 0.10, 0.66, 1.42], [c + s * 0.30, 0.70, 1.36], [c + s * 0.35, 0.80, 1.14], [c + s * 0.33, 0.88, 1.00]], 0.022, 12); mango(p, [c + s * 0.33, 0.88, 1.02], [c + s * 0.32, 0.92, 0.88]); mango(p, [c + s * 0.34, 0.86, 1.06], [c + s * 0.20, 0.90, 1.08], 0.015);
      p.girada('negro', c + s * 0.17, 0.62, 0.20, [0.15, 0.022, 0.30], [0, -0.45]); for (let i = 0; i < 4; i++) p.girada('goma', c + s * 0.17, 0.638 - (i - 1.5) * -0.026, 0.205 + (i - 1.5) * 0.058, [0.13, 0.008, 0.014], [0, -0.45]);
    }
    p.viga(PT, [c, 0.72, 1.10], [c, 0.66, 1.44], 0.06, 0.06); p.viga(PT, [c, 0.12, 1.72], [c, 0.66, 1.44], 0.05, 0.05); polea(p, c, 0.40, 1.52, 0.045); cable(p, [[c, 0.12, 1.70], [c, 0.40, 1.56], [c, 0.64, 1.42]]);
  },
  function extension(p, c, D) {
    pila(p, c, 0.12, 1.30, 11); p.viga(PT, [c, 0.12, 0.035], [c, D - 0.30, 0.035], 0.07, 0.055); patin(p, c, D - 0.32, 0.62);
    p.acojinada(TZ, c, 0.86, 0.56, [0.42, 0.52, 0.085], [0, -0.06], { radio: 0.42 }); p.viga(PT, [c, 0.86, 0.05], [c, 0.86, 0.52], 0.07, 0.07); respaldo(p, c, 0.52, 0.60, 0.66, -0.26, 0.36);
    for (const s of [-1, 1]) { p.curva('cromo', [[c + s * 0.20, 0.72, 0.50], [c + s * 0.27, 0.72, 0.52], [c + s * 0.28, 0.72, 0.64]], 0.012, 10); mango(p, [c + s * 0.28, 0.72, 0.62], [c + s * 0.28, 0.75, 0.74]); }
    p.rodillo('cromo', c - 0.29, 1.13, 0.50, [[1e-4, 0], [0.020, 0], [0.020, 0.58], [1e-4, 0.58]], 'u'); p.rodillo(PT, c + 0.235, 1.13, 0.50, [[1e-4, 0], [0.075, 0], [0.080, 0.006], [0.080, 0.020], [1e-4, 0.024]], 'u', 36);
    p.viga(PT, [c + 0.225, 1.13, 0.50], [c + 0.225, 1.26, 0.22], 0.04, 0.05); p.rodillo('cromo', c - 0.23, 1.26, 0.20, [[1e-4, 0], [0.012, 0], [0.012, 0.47], [1e-4, 0.47]], 'u'); for (const s of [-1, 1]) rolo(p, c + s * 0.115, 1.26, 0.20, 0.062, 0.20);
  },
  function poleasCruzadas(p, c, D) {
    pila(p, c, 0.14, 1.90, 14);
    for (const s of [-1, 1]) {
      const u = c + s * 0.38; p.viga(PT, [u, 0.20, 0], [u, 0.20, 2.12], 0.065, 0.065); for (let i = 0; i < 16; i++) p.rodillo('cromo', u, 0.2325, 0.36 + i * 0.10, [[0.008, 0], [0.008, 0.0012], [1e-4, 0.0012]], 'v', 10);
      const z = s > 0 ? 1.62 : 0.62; p.c('negro', u - 0.05, 0.155, u + 0.05, 0.255, z - 0.07, z + 0.07); p.rodillo('acento', s > 0 ? u + 0.05 : u - 0.09, 0.205, z, [[1e-4, 0], [0.014, 0], [0.014, 0.04], [1e-4, 0.04]], 'u', 14); polea(p, u, 0.31, z, 0.045); p.viga('negro', [u, 0.24, z], [u, 0.31, z], 0.02, 0.03);
      const w = z - (s > 0 ? 0.24 : -0.02); cable(p, [[u, 0.355, z], [u, 0.40, w + 0.09]]); p.curva('negro', [[u - 0.055, 0.40, w], [u - 0.03, 0.40, w + 0.06], [u, 0.40, w + 0.09], [u + 0.03, 0.40, w + 0.06], [u + 0.055, 0.40, w]], 0.005, 8); mango(p, [u - 0.058, 0.40, w], [u + 0.058, 0.40, w], 0.014);
      patin(p, u, 0.62, 0.10); p.viga(PT, [u, 0.20, 0.035], [u, 0.66, 0.035], 0.065, 0.055);
    }
    p.viga(PT, [c - 0.41, 0.20, 2.10], [c + 0.41, 0.20, 2.10], 0.065, 0.07); mango(p, [c - 0.32, 0.50, 2.12], [c - 0.14, 0.50, 2.14], 0.016); mango(p, [c + 0.32, 0.50, 2.12], [c + 0.14, 0.50, 2.14], 0.016);                                   // barra para dominadas
    for (const s of [-1, 1]) p.viga(PT, [c + s * 0.33, 0.20, 2.11], [c + s * 0.33, 0.51, 2.12], 0.04, 0.04);
  },
];
const rolo = (p, u, v, z, r = 0.055, w = 0.19) => p.rodillo(TZ, u - w / 2, v, z, [[0.012, 0], [r * 0.8, 0], [r, 0.012], [r * 1.02, w / 2], [r, w - 0.012], [r * 0.8, w], [0.012, w]], 'u', 28);
function mancuerna(p, u, v, z, r, w = 0.24) {                                   // hexagonal, recubierta de hule, con mango moleteado
  const e = w * 0.27, hex = (v0, d) => [[v0, r * 0.86], [v0 + d * 0.16, r], [v0 + d * 0.84, r], [v0 + d, r * 0.86]].map(([b, q]) => [b, u, z, q, q]);
  p.loft('goma', hex(v - w / 2, e), { eje: 'v', seg: 6, plano: true }); p.loft('goma', hex(v + w / 2 - e, e), { eje: 'v', seg: 6, plano: true });
  p.rodillo('cromo', u, v - w / 2 + e, z, [[0.013, 0], [0.0155, w * 0.12], [0.0165, w * 0.23], [0.0155, w * 0.34], [0.013, w * 0.46]], 'v', 14);
  p.rodillo('papel', u, v + w / 2 - 0.0006, z, [[r * 0.40, 0], [r * 0.40, 0.0012], [r * 0.30, 0.0012], [r * 0.30, 0]], 'v', 22);
}

// La misma pieza de siempre, pero sin lo que aquí se va a dibujar mejor
const salvo = (p, fuera) => { const q = Object.create(p); for (const k of ['c', 'cil', 'esf', 'disco']) q[k] = (...a) => { if (!fuera(k, ...a)) p[k](...a); }; return q; };
const cerca = (a, b) => Math.abs(a - b) < 0.002;
// Tarja de acero: fondo con caída, paredes, rebosadero y contracanasta
function tina(p, u1, v1, u2, v2, z0, z1) {
  const g = 0.006; p.c('inox', u1, v1, u2, v2, z0 - g, z0); for (const r of [[u1 - g, v1 - g, u1, v2 + g], [u2, v1 - g, u2 + g, v2 + g], [u1, v1 - g, u2, v1], [u1, v2, u2, v2 + g]]) p.c('inox', ...r, z0 - g, z1, [0, 0, 0]);
  const u = (u1 + u2) / 2, v = (v1 + v2) / 2; p.torno('cromo', u, v, [[1e-4, z0 + 0.0005], [0.030, z0 + 0.0005], [0.040, z0 + 0.002], [0.044, z0]], 30); for (let i = 0; i < 8; i++) p.cil('negro', u + cos(i * PI / 4) * 0.018, v + sin(i * PI / 4) * 0.018, 0.0035, z0 + 0.0008, z0 + 0.0014);
}
// Llave de cuello alto con palanca a un lado
function llave(p, u, v, z, alto, vuelo, mat = 'marco', r = 0.0115) {
  p.torno(mat, u, v, [[1e-4, z], [0.026, z], [0.026, z + 0.006], [0.018, z + 0.010], [0.016, z + 0.07], [r, z + 0.078]], 26);
  p.curva(mat, [[u, v, z + 0.07], [u, v, z + alto * 0.72], [u, v + vuelo * 0.14, z + alto * 0.94], [u, v + vuelo * 0.5, z + alto], [u, v + vuelo * 0.88, z + alto * 0.92], [u, v + vuelo, z + alto * 0.72]], r, 16);
  p.torno(mat, u, v + vuelo, [[1e-4, z + alto * 0.56], [0.012, z + alto * 0.56], [0.015, z + alto * 0.58], [0.014, z + alto * 0.73], [r, z + alto * 0.74]], 22); p.torno('negro', u, v + vuelo, [[1e-4, z + alto * 0.558], [0.010, z + alto * 0.558]], 18);
  p.rodillo(mat, u + 0.012, v, z + 0.042, [[0.010, 0], [0.010, 0.016], [1e-4, 0.017]], 'u', 16); p.curva(mat, [[u + 0.024, v, z + 0.042], [u + 0.034, v, z + 0.075], [u + 0.046, v, z + 0.105]], 0.0045, 9);
}
const jabonera = (p, u, v, z, mat = 'ceramica') => botella(p, mat, u, v, z, 0.030, 0.135, 'marco', true);

// Prenda en su gancho, colgada de canto: hombros a lo largo de v, con caída, mangas y cuello
export function prenda(p, mat, u, v1, v2, z0, z1, k = 0) {
  const v = (v1 + v2) / 2, a = (v2 - v1) / 2, h = z1 - z0, g = 0.021 + (k % 3) * 0.002, s = (k % 2 ? 1 : -1) * 0.004, manga = h > 0.45 && k % 4 !== 1;
  p.loft(mat, [[z0, u + s, v, g, a * 0.76], [z0 + 0.012, u + s, v, g + 0.003, a * 0.77], [z0 + h * 0.45, u - s, v, g, a * 0.72], [z1 - 0.11, u, v, g, a * 0.76], [z1 - 0.045, u, v, g * 0.86, a * 0.70], [z1 - 0.012, u, v, g * 0.66, a * 0.32], [z1 + 0.012, u, v, g * 0.72, a * 0.24], [z1 + 0.014, u, v, g * 0.40, a * 0.18]], { seg: 22, e: 2.6 });
  for (const q of [-1, 1]) { const b = manga ? max(z0 + 0.05, z1 - 0.56) : z1 - 0.20; p.loft(mat, [[b, u - s, v + q * a * 0.93, g * 0.62, 0.034], [b + 0.03, u - s, v + q * a * 0.93, g * 0.70, 0.036], [(b + z1) / 2, u, v + q * a * 0.88, g * 0.72, 0.043], [z1 - 0.075, u, v + q * a * 0.70, g * 0.75, 0.050], [z1 - 0.030, u, v + q * a * 0.48, g * 0.45, 0.034]], { seg: 14 }); }
  p.curva('cromo', [[u, v, z1 + 0.005], [u, v, z1 + 0.045], [u, v + 0.016, z1 + 0.066], [u, v + 0.004, z1 + 0.086], [u, v - 0.014, z1 + 0.074]], 0.0018, 6);
}

// ── Piezas ───────────────────────────────────────────────────────────────────
// B = la versión de siempre (piezas.js), que con esta pluma ya sale con cantos y volumen
export const FINAS = {
  ...GYM_FINO,
  // ── Sala ──
  sofa(p, L, D, m) {
    const t = m.tela || 'telaGris', n = max(1, round((L - 0.32) / 0.8)), b = 0.17, w = (L - 2 * b) / n;
    for (const u of [0.09, L - 0.09]) for (const v of [0.08, D - 0.08]) p.torno('nogal', u, v, [[1e-4, 0], [0.014, 0], [0.022, 0.10], [1e-4, 0.10]], 16);
    p.c('nogal', 0.03, 0.03, L - 0.03, D - 0.03, 0.095, 0.125);
    p.cojin(t, 0.012, 0.012, L - 0.012, D - 0.015, 0.12, 0.325, { radio: 0.20, panza: 0.01, tope: 24 });
    for (const u of [0, L - b]) p.cojin(t, u, 0.0, u + b, D, 0.115, 0.635, { radio: 0.40, panza: 0.05 });
    p.cojin(t, b - 0.02, 0, L - b + 0.02, 0.19, 0.30, 0.80, { radio: 0.40, panza: 0.03, tope: 24 });
    for (let i = 0; i < n; i++) {
      const a = b + i * w;
      p.cojin('tela', a + 0.004, 0.17, a + w - 0.004, D + 0.012, 0.315, 0.485, { radio: 0.36, panza: 0.09, arruga: 0.0035, paso: 0.055 });
      p.recargado('tela', a + w / 2, 0.285, 0.468, w - 0.02, 0.40, 0.17, 0.20);
      p.curva('telaGris', [[a + 0.05, D + 0.0085, 0.402], [a + w / 2, D + 0.0175, 0.402], [a + w - 0.05, D + 0.0085, 0.402]], 0.0032, 6);                          // vivo del asiento
    }
    p.recargado('telaTerra', b + 0.23, 0.40, 0.475, 0.46, 0.44, 0.16, 0.34, 0.20); p.recargado('telaVerde', L - b - 0.24, 0.40, 0.475, 0.46, 0.44, 0.16, 0.34, -0.24);
    p.recargado('tela', L - b - 0.50, 0.46, 0.475, 0.44, 0.30, 0.13, 0.42, -0.10); if (n > 2) p.recargado('telaAzul', L / 2 + 0.05, 0.40, 0.475, 0.42, 0.40, 0.15, 0.32, 0.06);
    // la manta: sube por el brazo, cae por fuera y termina en flecos
    const q = p.girar(L - b / 2, 0.42, PI / 2); q.pano('telaVerde', [[-0.115, 0.46], [-0.108, 0.60], [-0.075, 0.645], [0, 0.652], [0.075, 0.645], [0.100, 0.60], [0.104, 0.40], [0.106, 0.22]], -0.20, 0.20, { onda: 0.006, n: 22, g: 0.007, flecos: 0.055 });
  },
  sillon(p, L, D) {
    for (const u of [0.035, L - 0.035]) {                                          // brazo de madera de una sola curva, y sus patas inclinadas
      p.viga('nogal', [u, 0.09, 0.0], [u, 0.15, 0.60], 0.034, 0.038); p.viga('nogal', [u, D - 0.06, 0.0], [u, D - 0.10, 0.59], 0.034, 0.038);
      p.loft('nogal', [[0.02, u, 0.612, 0.026, 0.012], [0.10, u, 0.610, 0.032, 0.015], [D * 0.55, u, 0.602, 0.036, 0.015], [D - 0.04, u, 0.612, 0.038, 0.014], [D + 0.01, u, 0.615, 0.026, 0.010]], { eje: 'v', seg: 20, e: 3 });
      p.viga('nogal', [u, 0.12, 0.27], [u, D - 0.09, 0.30], 0.028, 0.045);
    }
    p.viga('nogal', [0.03, D - 0.10, 0.30], [L - 0.03, D - 0.10, 0.30], 0.028, 0.05); p.viga('nogal', [0.03, 0.13, 0.27], [L - 0.03, 0.13, 0.27], 0.028, 0.05);
    p.cojin('telaVerde', 0.065, 0.12, L - 0.065, D - 0.01, 0.31, 0.47, { radio: 0.38, panza: 0.08, arruga: 0.003, paso: 0.055 });
    p.recargado('telaVerde', L / 2, 0.20, 0.43, L - 0.14, 0.44, 0.15, 0.24); p.recargado('tela', L / 2 + 0.02, 0.33, 0.455, 0.42, 0.30, 0.13, 0.36, 0.08);
  },
  mesaCentro(p, L, D) {
    p.loft('roble', [[0.360, L / 2, D / 2, L / 2 - 0.012, D / 2 - 0.012], [0.368, L / 2, D / 2, L / 2, D / 2], [0.392, L / 2, D / 2, L / 2, D / 2], [0.400, L / 2, D / 2, L / 2 - 0.008, D / 2 - 0.008]], { seg: 56, e: 7, veta: true });
    for (const [u, v] of [[0.09, 0.09], [L - 0.09, 0.09], [0.09, D - 0.09], [L - 0.09, D - 0.09]]) p.torno('marco', u, v, [[1e-4, 0], [0.011, 0], [0.018, 0.36], [1e-4, 0.361]], 16);
    p.loft('roble', [[0.120, L / 2, D / 2, L / 2 - 0.08, D / 2 - 0.08], [0.138, L / 2, D / 2, L / 2 - 0.08, D / 2 - 0.08]], { seg: 48, e: 7, veta: true });
    libroAcostado(p, 'telaAzul', L * 0.36, D * 0.70, 0.40, [0.30, 0.22, 0.028], 0.12); libroAcostado(p, 'tela', L * 0.37, D * 0.70, 0.428, [0.25, 0.19, 0.022], -0.10); libroAcostado(p, 'telaTerra', L * 0.52, D * 0.42, 0.138, [0.28, 0.21, 0.03], 0.3);
    p.torno('nogal', L * 0.70, D * 0.32, [[1e-4, 0.400], [0.128, 0.400], [0.134, 0.408], [0.134, 0.418], [0.128, 0.418], [0.126, 0.409], [1e-4, 0.408]], 44);
    florero(p, L * 0.70 + 0.03, D * 0.32 - 0.04, 0.409, 0.17, 'cantera', 4, 1.1); taza(p, L * 0.70 - 0.055, D * 0.32 + 0.045, 0.409, 'ceramica', 0.036, 0.075, 2.2);
    taza(p, L * 0.20, D * 0.28, 0.401, 'telaTerra', 0.038, 0.080, -1); control(p, L * 0.40, D * 0.24, 0.400, 0.5);
    for (const [i, u] of [[0, 0.60], [1, 0.80]]) p.torno('basalto', L * u, D * (0.80 - i * 0.02), [[1e-4, 0.400], [0.046, 0.400], [0.046, 0.407], [1e-4, 0.407]], 28);       // portavasos
  },
  tapete(p, L, D, m, ctx, B) {
    if (m.color) {                                                                 // colchoneta del gimnasio: con su textura y una orilla enrollada
      p.c(m.color, 0, 0, L, D, 0.012, 0.022); const largoU = L > D, w = largoU ? D : L;
      if (largoU) p.rodillo(m.color, 0.035, 0.0, 0.040, [[1e-4, 0], [0.026, 0], [0.026, w], [1e-4, w]], 'v', 22); return;
    }
    p.cojin('lanaTela', 0, 0, L, D, 0.010, 0.030, { radio: 0.45, panza: 0, arruga: 0.0008, tope: 14 });
    if (!m.liso) { const o = 'lanaGris'; for (const r of [[0.14, 0.14, L - 0.14, 0.175], [0.14, D - 0.175, L - 0.14, D - 0.14], [0.14, 0.175, 0.175, D - 0.175], [L - 0.175, 0.175, L - 0.14, D - 0.175], [0.20, 0.20, L - 0.20, 0.206], [0.20, D - 0.206, L - 0.20, D - 0.20]]) p.c(o, ...r, 0.022, 0.0318, [0, 0, 0]); }
    const corto = L < D; for (let i = 0, n = round((corto ? L : D) / 0.022); i < n; i++) { const t = (i + 0.5) * (corto ? L : D) / n, d = 0.045 + ((i * 7) % 5) * 0.004, s = ((i * 13) % 7 - 3) * 0.002;           // flecos
      for (const [a, k] of [[0, -1], [corto ? D : L, 1]]) corto ? p.rodilloA('lanaTela', [t, a - k * 0.004, 0.020], [t + s, a + k * d, 0.014], 0.0032, 5) : p.rodilloA('lanaTela', [a - k * 0.004, t, 0.020], [a + k * d, t + s, 0.014], 0.0032, 5); }
  },
  muebleTele(p, L, D, m, ctx, B) {
    B(p, L, D, m, ctx);
    const [ta, tb] = m.torres || [0, 0], b0 = ta, b1 = L - tb, c = (b0 + b1) / 2, zc = 0.62, zn = 1.80, G = 0.018, tw = min(b1 - b0 - 0.12, m.ancho || 1.30), th = tw * 0.5625, tz = (zc + zn) / 2 + 0.04 - th / 2, vf = G + 0.0495;
    // pantalla: bisel metálico, labio de abajo con su foco de espera y la sombra que la despega del muro
    for (const [a, b, z0, z1] of [[-0.004, tw + 0.004, -0.004, 0.006], [-0.004, tw + 0.004, th - 0.004, th + 0.004], [-0.004, 0.005, 0.006, th - 0.004], [tw - 0.005, tw + 0.004, 0.006, th - 0.004]]) p.c('pintado', c - tw / 2 + a, G + 0.014, c - tw / 2 + b, vf + 0.002, tz + z0, tz + z1);
    p.c('pintado', c - 0.05, G + 0.02, c + 0.05, vf + 0.001, tz - 0.012, tz - 0.004); p.capa('luces').c('luzVerde', c - 0.002, vf + 0.001, c + 0.002, vf + 0.0018, tz - 0.0095, tz - 0.0065, [0, 0, 0]);
    // barra de sonido: malla de tela, tapas y luces
    const s = tw * 0.32; p.loft('telaNegra', [[c - s, 0.145, zc + 0.037, 0.043, 0.030], [c + s, 0.145, zc + 0.037, 0.043, 0.030]], { eje: 'u', seg: 26, e: 3.4 }); for (const k of [-1, 1]) p.loft('pintado', [[c + k * s - 0.004, 0.145, zc + 0.037, 0.045, 0.0315], [c + k * s + 0.004, 0.145, zc + 0.037, 0.045, 0.0315]], { eje: 'u', seg: 26, e: 3.4 });
    p.capa('luces').c('luz', c - 0.012, 0.1875, c + 0.012, 0.1888, zc + 0.030, zc + 0.032, [0, 0, 0]);
    if (b1 - b0 > 1.2) {                                                           // en la sala: consola, controles, una planta y dos libros
      p.c('ceramica', b1 - 0.30, 0.10, b1 - 0.12, 0.34, zc, zc + 0.045); p.c('negro', b1 - 0.30, 0.10, b1 - 0.12, 0.3405, zc + 0.018, zc + 0.024, [0, 0, 0]); control(p, b1 - 0.36, 0.27, zc, 0.35); control(p, b1 - 0.42, 0.30, zc, -0.2);
      libroAcostado(p, 'telaTerra', b0 + 0.24, 0.29, zc, [0.22, 0.16, 0.026], 0.15); libroAcostado(p, 'telaAzul', b0 + 0.24, 0.29, zc + 0.026, [0.19, 0.14, 0.020], -0.1);
      p.torno('cantera', b0 + 0.24, 0.29, [[1e-4, zc + 0.047], [0.030, zc + 0.047], [0.040, zc + 0.085], [0.036, zc + 0.085], [1e-4, zc + 0.075]], 24); mataFina(p.capa('vegetacion'), b0 + 0.24, 0.29, zc + 0.078, 0.055, 0);
    }
    // el nicho lleva listones: relieve de verdad detrás de la pantalla
    for (let u = b0 + 0.012; u < b1 - 0.02; u += 0.034) if (u < c - tw / 2 - 0.02 || u > c + tw / 2 + 0.02) p.c(m.mat || 'nogal', u, G + 0.011, u + 0.022, G + 0.026, zc, zn); else { p.c(m.mat || 'nogal', u, G + 0.011, u + 0.022, G + 0.022, zc, tz - 0.012); p.c(m.mat || 'nogal', u, G + 0.011, u + 0.022, G + 0.022, tz + th + 0.006, zn); }
  },
  planta(p, L, D, m) {
    const alto = m.alto || 1.45, r = min(L, D) / 2, u = L / 2, v = D / 2, q = p.capa('vegetacion'), l = [];
    p.torno(m.maceta || 'cantera', u, v, [[1e-4, 0.02], [r * 0.66, 0.02], [r * 0.70, 0.03], [r * 0.90, 0.39], [r * 0.96, 0.395], [r * 0.96, 0.42], [r * 0.87, 0.42], [r * 0.84, 0.38], [1e-4, 0.38]], 40);
    p.torno('nogal', u, v, [[1e-4, 0], [r * 0.60, 0], [r * 0.60, 0.022]], 30); p.torno('tierra', u, v, [[r * 0.86, 0.392], [r * 0.4, 0.400], [1e-4, 0.404]], 24);
    for (let i = 0; i < 22; i++) { const a = i * 2.4, d = r * 0.8 * Math.sqrt(i / 22); p.esf('cantera', u + cos(a) * d, v + sin(a) * d, 0.402, 0.010 + (i % 4) * 0.003, [1.2, 0.7, 1], 1); }
    for (let t = 0; t < 4; t++) {                                                  // cuatro tallos: cada uno con sus hojas, más grandes abajo
      const a = t * 1.7 + 0.4, h = alto * [1, 0.84, 0.70, 0.56][t], e = r * [0.25, 0.65, 0.95, 1.0][t], pt = s => [u + cos(a) * e * s ** 1.6, v + sin(a) * e * s ** 1.6, 0.38 + (h - 0.38) * s];
      q.curva('tronco', [pt(0), pt(0.3), pt(0.65), pt(1)], 0.0085 - t * 0.001, 8);
      for (let i = 0; i < 6; i++) { const s = 0.34 + i * 0.13, b = a + i * 2.4 + t, k = i === 5; l.push({ c: pt(min(s, 1)), n: k ? [cos(a) * 0.2, sin(a) * 0.2, 1] : [cos(b), sin(b), 0.55 + i * 0.12], luz: [cos(b) * 0.55, sin(b) * 0.55, 0.75], t: (0.40 - i * 0.022) * (m.alto || 1.45) / 1.45, g: b, doble: k }); }
    }
    q.ramos('fronda1', l.filter((_, i) => i % 3), 1); q.ramos('fronda2', l.filter((_, i) => i % 3 === 0), 1);
  },
  lamparaPie(p, L, D) {
    const u = L / 2, v = D / 2; p.torno('marco', u, v, [[1e-4, 0], [0.145, 0], [0.148, 0.007], [0.140, 0.014], [0.03, 0.022], [0.012, 0.040], [0.0095, 0.09], [0.0095, 1.45], [1e-4, 1.46]], 44);
    pantalla(p, u, v, 1.42, 1.72, 0.19, 0.13); p.curva('negro', [[u + 0.10, v, 0.012], [u + 0.17, v + 0.04, 0.006], [u + 0.18, v + 0.18, 0.006]], 0.0032, 6);
    p.curva('oro', [[u + 0.045, v + 0.03, 1.46], [u + 0.045, v + 0.03, 1.40], [u + 0.045, v + 0.03, 1.33]], 0.0012, 5); p.esf('oro', u + 0.045, v + 0.03, 1.325, 0.007, undefined, 2);      // cadenita
    p.charco('haloCalido', u, v, 0.03, 1.35);
  },
  repisa(p, L, D, m, ctx, B) { B(p, L, D, m, ctx); p.torno('cantera', L - 0.16, D / 2, [[1e-4, 1.0], [0.05, 1.0], [0.066, 1.024], [0.062, 1.024], [0.046, 1.006], [1e-4, 1.006]], 34); for (const a of [0.4, 1.3]) { p.toro('oro', L - 0.16 + cos(a) * 0.02, D / 2 + sin(a) * 0.02, 1.012, 0.010, 0.0014); p.girada('cromo', L - 0.16 - cos(a) * 0.012, D / 2 - sin(a) * 0.012, 1.012, [0.007, 0.040, 0.002], [a]); } libroAcostado(p, 'papel', 0.18, D / 2, 1.0, [0.21, 0.11, 0.008], 0.08); florero(p, 0.38, D / 2 - 0.01, 1.0, 0.13, 'telaTerra', 2, 1.2); },
  cortina(p, L, D, m) {
    const alto = m.alto || 2.82, n = m.pliegues || 6, w = n * 0.062, t = m.tela || 'tela';
    p.rodillo('marco', -0.02, 0.05, alto + 0.03, [[1e-4, 0], [0.013, 0], [0.013, L + 0.04], [1e-4, L + 0.04]], 'u', 16); for (const u of [-0.02, L + 0.02]) p.esf('marco', u, 0.05, alto + 0.03, 0.021, undefined, 2);
    for (const lado of m.doble ? [0, 1] : [0]) { const a = lado ? L - 0.02 - w : 0.02; p.cae(t, a, a + w, 0.05, 0.012, alto + 0.01, n, 0.030); for (let i = 0; i <= n; i++) p.toro('marco', a + i * w / n, 0.05, alto + 0.030, 0.017, 0.0016, 'u'); }
  },
  cuadro(p, L, D, m, ctx, B) {
    B(p, L, D, m, ctx); const z0 = m.z0 || 1.25, z1 = m.z1 || 1.95, f = m.marco || 'negro', e = 0.016;                                                       // moldura con relieve y su filo dorado
    for (const [a, b, c, d] of [[0, z0, L, z0 + e], [0, z1 - e, L, z1], [0, z0 + e, e, z1 - e], [L - e, z0 + e, L, z1 - e]]) p.c(f, a, 0.004, c, 0.042, b, d);
    for (const [a, b, c, d] of [[e, z0 + e, L - e, z0 + e + 0.003], [e, z1 - e - 0.003, L - e, z1 - e], [e, z0 + e, e + 0.003, z1 - e], [L - e - 0.003, z0 + e, L - e, z1 - e]]) p.c('oro', a, 0.030, c, 0.036, b, d, [0, 0, 0]);
  },

  // ── Recámara ──
  cama(p, L, D, m) {
    for (let i = 0, n = max(4, round((L + 0.2) / 0.17)), w = (L + 0.16) / n; i < n; i++) p.cojin('tela', -0.08 + i * w + 0.002, 0.030, -0.08 + (i + 1) * w - 0.002, 0.105, 0.46, 1.13, { radio: 0.42, panza: 0.10, paso: 0.09 });      // cabecera acanalada
    p.c('nogal', -0.10, 0, L + 0.10, 0.045, 0, 1.18); p.c('negro', 0.06, 0.14, L - 0.06, D - 0.04, 0, 0.05); p.c('nogal', 0.02, 0.10, L - 0.02, D, 0.05, 0.28);
    for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const v0 = 0.45 + i * (D - 0.50) / 2, v1 = v0 + (D - 0.50) / 2 - 0.02, u = s < 0 ? 0.02 : L - 0.02, q = p.girar(u, (v0 + v1) / 2, s < 0 ? -PI / 2 : PI / 2); q.c('nogal', -(v1 - v0) / 2, -0.001, (v1 - v0) / 2, 0.012, 0.065, 0.268); jalaH(q, 0, 0.012, 0.215, 0.18); }
    p.c('nogal', 0.06, D - 0.001, L - 0.06, D + 0.012, 0.065, 0.268); jalaH(p, L / 2, D + 0.012, 0.215, 0.20);
    p.cojin('blanco', 0.035, 0.115, L - 0.035, D - 0.02, 0.275, 0.505, { radio: 0.24, panza: 0.02, tope: 22, arruga: 0.001 }); for (const z of [0.315, 0.465]) for (const u of [0.036, L - 0.036]) p.rodilloA('tela', [u, 0.17, z], [u, D - 0.08, z], 0.0035, 6);
    const op = { radio: 0.34, panza: 0.03, arruga: 0.0055, paso: 0.085, tope: 26 };
    p.cojin('blanco', 0.0, 0.50, L, D * 0.52, 0.36, 0.560, op); p.cojin('tela', -0.022, D * 0.44, L + 0.022, D + 0.018, 0.265, 0.590, op);
    p.pano(m.manta || 'telaTerra', [[D - 0.60, 0.606], [D - 0.50, 0.613], [D - 0.36, 0.614], [D - 0.20, 0.608], [D - 0.14, 0.596]], -0.034, L + 0.034, { onda: 0.0035, n: 26, g: 0.010 });
    for (const s of [-1, 1]) { const q = p.girar(s < 0 ? -0.034 : L + 0.034, D - 0.37, s < 0 ? -PI / 2 : PI / 2); q.pano(m.manta || 'telaTerra', [[-0.012, 0.612], [0.006, 0.575], [0.012, 0.44], [0.014, 0.34]], -0.23, 0.23, { onda: 0.007, n: 20, g: 0.009, flecos: 0.04 }); }
    const n = L > 1.2 ? 2 : 1, w = (L - 0.10) / n;
    for (let i = 0; i < n; i++) { const c = 0.05 + (i + 0.5) * w; p.recargado('blanco', c, 0.21, 0.505, w - 0.05, 0.44, 0.17, 0.62, 0.03 * (i ? 1 : -1)); p.recargado('blanco', c + 0.015, 0.33, 0.515, w - 0.09, 0.40, 0.16, 0.66); p.recargado(i % 2 ? 'telaAzul' : 'telaVerde', c, 0.46, 0.55, 0.44, 0.40, 0.15, 0.50, i ? -0.14 : 0.12); }
    p.capa('luces').c('luz', 0.0, 0.05, L, 0.065, 1.165, 1.18); p.banio('haloCalido', [-0.25, 0.004], [L + 0.25, 0.004], 1.18, 2.55); p.charco('haloCalido', L / 2, D / 2 + 0.1, 0.025, L / 2 + 0.45, D / 2 + 0.4);
    for (const u of [0.06, L - 0.06]) { p.c('marco', u - 0.03, 0.045, u + 0.03, 0.12, 1.035, 1.10); p.curva('marco', [[u, 0.12, 1.07], [u, 0.17, 1.09], [u, 0.21, 1.06]], 0.0045, 8); p.torno('marco', u, 0.21, [[0.024, 1.012], [0.015, 1.050], [1e-4, 1.056]], 20); p.capa('luces').torno('luz', u, 0.21, [[1e-4, 1.013], [0.021, 1.013], [0.018, 1.022]], 16); }
  },
  buro(p, L, D) {
    p.loft('nogal', [[0.12, L / 2, D / 2, L / 2, D / 2], [0.50, L / 2, D / 2, L / 2, D / 2]], { seg: 44, e: 12, veta: true }); p.c('roble', -0.008, 0, L + 0.008, D + 0.010, 0.50, 0.522);
    for (const z of [0.128, 0.318]) { p.c('nogal', 0.012, D - 0.002, L - 0.012, D + 0.012, z, z + 0.176); jalaH(p, L / 2, D + 0.012, z + 0.140, 0.15); }
    for (const u of [0.06, L - 0.06]) for (const v of [0.06, D - 0.06]) p.torno('marco', u, v, [[1e-4, 0], [0.009, 0], [0.014, 0.125]], 14);
    const u = L / 2, v = D * 0.40; p.torno('ceramica', u, v, [[1e-4, 0.522], [0.058, 0.522], [0.070, 0.545], [0.072, 0.60], [0.050, 0.665], [0.020, 0.700], [0.012, 0.715], [0.012, 0.79]], 38); pantalla(p, u, v, 0.77, 0.98, 0.130, 0.090); p.charco('haloCalido', u, v, 0.53, 0.42); p.charco('haloCalido', L / 2, D + 0.25, 0.03, 0.85);
    libroAcostado(p, 'telaAzul', 0.13, D * 0.80, 0.522, [0.17, 0.12, 0.022], 0.2); p.torno('vidrio', L - 0.09, D * 0.80, [[1e-4, 0.523], [0.030, 0.523], [0.036, 0.63], [0.034, 0.63], [0.029, 0.531], [1e-4, 0.531]], 26);
    p.c('negro', L - 0.24, D * 0.70, L - 0.165, D * 0.70 + 0.155, 0.5225, 0.531); p.c('pantalla', L - 0.236, D * 0.70 + 0.004, L - 0.169, D * 0.70 + 0.151, 0.531, 0.5316, [0, 0, 0]);          // el teléfono
  },
  escritorio(p, L, D, m, ctx, B) {
    B(p, L, D, m, ctx); const z = 0.772; for (let f = 0; f < 4; f++) for (let i = 0; i < 13; i++) p.c('ceramica', L / 2 - 0.192 + i * 0.0296, 0.327 + f * 0.0315, L / 2 - 0.192 + i * 0.0296 + 0.026, 0.327 + f * 0.0315 + 0.0275, z, z + 0.004, [0, 0, 0]);
    p.loft('ceramica', [[0.76, L / 2 + 0.29, 0.39, 0.030, 0.052], [0.782, L / 2 + 0.29, 0.39, 0.028, 0.050], [0.792, L / 2 + 0.29, 0.39, 0.016, 0.034]], { seg: 28 }); taza(p, L / 2 - 0.34, 0.33, 0.76, 'telaVerde', 0.038, 0.085, 2.6);
    const lx = L / 2 + (m.monitores ? 1.06 : 0.44); p.torno('inox', lx, 0.20, [[1e-4, 0.76], [0.034, 0.76], [0.034, 0.86], [0.031, 0.86], [0.030, 0.77]], 24); for (let i = 0; i < 5; i++) { const a = i * 1.26; p.rodilloA(['roble', 'fuego', 'telaAzul', 'negro', 'oro'][i], [lx + cos(a) * 0.012, 0.20 + sin(a) * 0.012, 0.77], [lx + cos(a) * 0.036, 0.20 + sin(a) * 0.036, 0.93], 0.0034, 7); }
  },

  // ── Baño ──
  wc(p, L, D, m) {
    const c = L / 2, s = !!(m && m.suspendido), a = 'ceramica', vb = D - 0.235, r = 0.178;
    if (s) p.loft(a, [[0.10, c, vb - 0.03, 0.085, 0.15], [0.115, c, vb - 0.025, 0.115, 0.185], [0.20, c, vb - 0.012, 0.150, 0.212], [0.32, c, vb, r - 0.008, 0.230], [0.385, c, vb, r, 0.235], [0.400, c, vb, r - 0.006, 0.229]], { seg: 44, e: 2.3 });
    else { p.loft(a, [[0.0, c, vb - 0.06, 0.110, 0.20], [0.06, c, vb - 0.05, 0.105, 0.19], [0.20, c, vb - 0.03, 0.125, 0.205], [0.33, c, vb, r - 0.008, 0.232], [0.385, c, vb, r, 0.238], [0.400, c, vb, r - 0.006, 0.232]], { seg: 44, e: 2.3 }); }
    if (s) p.loft(a, [[0, c, 0.255, r * 0.96, 0.150], [vb - 0.10, c, 0.262, r * 0.98, 0.138], [vb, c, 0.29, r * 0.9, 0.10]], { eje: 'v', seg: 36, e: 4 });                   // cuerpo que entra al muro
    else { p.loft(a, [[0.37, c, 0.092, 0.188, 0.085], [0.39, c, 0.092, 0.194, 0.090], [0.76, c, 0.090, 0.198, 0.088], [0.775, c, 0.090, 0.194, 0.085]], { seg: 44, e: 8 }); p.loft(a, [[0.778, c, 0.090, 0.202, 0.090], [0.805, c, 0.090, 0.202, 0.090], [0.815, c, 0.090, 0.190, 0.080]], { seg: 44, e: 8 }); p.torno('cromo', c, 0.09, [[1e-4, 0.815], [0.024, 0.815], [0.024, 0.821], [1e-4, 0.822]], 26); }
    p.loft(a, [[0.402, c, vb - 0.005, r + 0.002, 0.226], [0.414, c, vb - 0.005, r + 0.002, 0.226]], { seg: 44, e: 2.3 }); p.loft(a, [[0.417, c, vb - 0.006, r + 0.004, 0.229], [0.432, c, vb - 0.006, r + 0.003, 0.228], [0.438, c, vb - 0.006, r - 0.012, 0.212]], { seg: 44, e: 2.3 });   // asiento y tapa, con su junta
    for (const k of [-1, 1]) p.rodillo('cromo', c + k * 0.075 - 0.018, vb - 0.215, 0.425, [[1e-4, 0], [0.010, 0], [0.010, 0.036], [1e-4, 0.036]], 'u', 14);
    if (s) { p.c('inox', c - 0.12, 0, c + 0.12, 0.010, 0.98, 1.13); for (const [k, w] of [[-0.042, 0.060], [0.066, 0.036]]) { p.c('cromo', c + k - w, 0.009, c + k + w, 0.0145, 1.005, 1.105); } }
    const u = c + 0.30; p.c('marco', u - 0.02, 0, u + 0.02, 0.008, 0.66, 0.72); p.curva('marco', [[u, 0.004, 0.69], [u, 0.055, 0.69], [u - 0.01, 0.062, 0.69], [u - 0.075, 0.062, 0.69]], 0.0055, 8);                                                                                        // el papel, con su hoja colgando
    p.rodillo('papel', u - 0.130, 0.062, 0.680, [[0.020, 0], [0.052, 0], [0.052, 0.10], [0.020, 0.10], [0.020, 0]], 'u', 34); p.pano('papel', [[0.1135, 0.69], [0.1142, 0.66], [0.1140, 0.60]], u - 0.130, u - 0.030, { onda: 0.0008, n: 6, g: 0.001 });
  },

  lavabo(p, L, D, m, ctx, B) {
    const c = L / 2, v = D * 0.55;
    B(salvo(p, (k, mat, a, b, x, y, z) => k === 'cil' || (k === 'c' && (mat === 'marco' && cerca(a, c - 0.012) || mat === 'tela' || (mat === 'negro' && cerca(z, 0.55)) || (mat === 'nogal' && cerca(z, 0.30))))), L, D, m, ctx);
    p.c('nogal', 0.02, 0.02, L - 0.02, D - 0.05, 0.30, 0.80); for (const [a, b] of [[0.302, 0.546], [0.552, 0.798]]) { p.c('nogal', 0.021, D - 0.05, L - 0.021, D - 0.028, a, b); jalaH(p, c, D - 0.028, b - 0.045, min(0.22, L * 0.4)); }
    p.torno('ceramica', c, v, [[1e-4, 0.846], [0.03, 0.846], [0.145, 0.880], [0.176, 0.945], [0.182, 0.962], [0.187, 0.965], [0.192, 0.960], [0.188, 0.935], [0.165, 0.872], [0.120, 0.842], [1e-4, 0.841]], 56);                         // ovalín: por dentro tiene fondo
    p.torno('cromo', c, v, [[1e-4, 0.853], [0.018, 0.852], [0.023, 0.849]], 26); llave(p, c, 0.075, 0.84, 0.29, 0.155);
    jabonera(p, L - 0.075, 0.16, 0.84); p.torno('cantera', 0.075, 0.15, [[1e-4, 0.841], [0.033, 0.841], [0.036, 0.935], [0.032, 0.935], [0.030, 0.852], [1e-4, 0.852]], 26);
    for (const [i, mat] of ['telaAzul', 'telaVerde'].entries()) { const a = 0.6 + i * 2.6; p.rodilloA('blanco', [0.075 + cos(a) * 0.012, 0.15 + sin(a) * 0.012, 0.855], [0.075 + cos(a) * 0.038, 0.15 + sin(a) * 0.038, 1.01], 0.0042, 8); p.girada(mat, 0.075 + cos(a) * 0.040, 0.15 + sin(a) * 0.040, 1.022, [0.011, 0.016, 0.026], [a]); }
    for (const s of [0.10, 0.02]) p.rodillo('marco', L - 0.02 - s, D - 0.030, 0.775, [[0.005, 0], [0.005, 0.045]], 'v', 10); toalla(p, 'tela', L - 0.135, L - 0.025, D + 0.014, 0.42, 0.786, 0.008);
  },
  regadera(p, L, D, m, ctx, B) {
    const c = L / 2; B(salvo(p, (k, mat, a, b, x, y, z) => k === 'cil' || (k === 'c' && ((mat === 'marco' && (cerca(a, c - 0.012) || cerca(a, c - 0.05))) || mat === 'blanco' || mat === 'telaVerde'))), L, D, m, ctx);
    const w = 0.012; p.curva('marco', [[c, w, 2.12], [c, 0.10, 2.20], [c, 0.24, 2.22], [c, 0.31, 2.20], [c, 0.32, 2.165]], 0.0105, 14); p.rodillo('marco', c, w, 2.12, [[0.030, 0], [0.030, 0.008], [1e-4, 0.010]], 'v', 26);                                 // brazo y chapetón
    p.torno('marco', c, 0.32, [[1e-4, 2.166], [0.020, 2.166], [0.030, 2.150], [0.124, 2.143], [0.126, 2.138], [0.122, 2.134], [1e-4, 2.134]], 52); for (let r = 1; r < 6; r++) for (let i = 0; i < r * 6; i++) p.torno('goma', c + cos(i * TAU / (r * 6)) * r * 0.021, 0.32 + sin(i * TAU / (r * 6)) * r * 0.021, [[1e-4, 2.1305], [0.0022, 2.1312], [0.0030, 2.1342]], 6);
    p.c('marco', c - 0.055, w, c + 0.055, 0.020, 0.98, 1.22); for (const z of [1.045, 1.155]) { p.rodillo('marco', c, 0.018, z, [[0.022, 0], [0.024, 0.004], [0.024, 0.034], [0.020, 0.038], [1e-4, 0.038]], 'v', 28); p.c('inox', c - 0.0012, 0.0555, c + 0.0012, 0.0568, z + 0.004, z + 0.021, [0, 0, 0]); }
    const u = min(c + 0.22, L - 0.10); p.rodilloA('marco', [u, 0.050, 0.98], [u, 0.050, 1.68], 0.009, 14); for (const z of [1.0, 1.66]) p.rodillo('marco', u, w, z, [[0.013, 0], [0.013, 0.040]], 'v', 16);                                                                                   // barra con teléfono y manguera
    p.c('negro', u - 0.017, 0.040, u + 0.017, 0.074, 1.50, 1.545); p.curva('marco', [[u, 0.078, 1.44], [u, 0.082, 1.52], [u, 0.100, 1.60], [u, 0.125, 1.64]], 0.0105, 12); p.loft('marco', [[0.112, u, 1.655, 0.030, 0.034], [0.128, u, 1.650, 0.050, 0.055], [0.140, u, 1.645, 0.050, 0.055]], { eje: 'v', seg: 30 });
    p.curva('inox', [[u, 0.078, 1.44], [u + 0.015, 0.085, 1.15], [u - 0.02, 0.10, 0.72], [u - 0.10, 0.09, 0.62], [c + 0.03, 0.05, 0.80], [c + 0.02, 0.025, 0.985]], 0.0062, 8, 0.5, 44);
    botella(p, 'ceramica', 0.11, 0.052, 1.19, 0.029, 0.15, 'marco', true); botella(p, 'telaVerde', 0.18, 0.052, 1.19, 0.027, 0.14, 'marco', true); p.loft('cantera', [[1.190, 0.27, 0.052, 0.035, 0.024], [1.205, 0.27, 0.052, 0.038, 0.026], [1.214, 0.27, 0.052, 0.030, 0.018]], { seg: 26, e: 3 });
    for (const z of [0.35, 1.75]) p.c('marco', -0.004, D - 0.026, 0.040, D + 0.006, z, z + 0.055); toalla(p, 'tela', L * 0.10, L * 0.46, D + 0.055, 0.95, 1.52); for (const q of [L * 0.10, L * 0.46]) p.rodilloA('marco', [q, D - 0.004, 1.51], [q, D + 0.055, 1.51], 0.006, 10);
  },
  // ── Cocina ──
  cocina(p, L, D, m, ctx, B) {
    const b = L - 0.62, lv = b - 0.62, s1 = 0.30, s2 = 1.05, a1 = 0.15, a2 = D - 0.13;
    B(salvo(p, (k, mat, a, x, y, z, z0, z1) => k === 'cil' || k === 'disco' || (k === 'c' && ((mat === 'nogal' && a === 0) || (mat === 'roble' && cerca(a, b - 0.33)) || mat === 'cuarzo' || mat === 'inox' || mat === 'marco' || (mat === 'negro' && (z0 === 0.10 || z0 === 1.50 || z0 === 0.900))))), L, D, m, ctx);
    p.c('negro', 0.004, 0.02, b - 0.004, D - 0.034, 0.10, 0.64); p.c('negro', 0.004, D - 0.06, b - 0.004, D - 0.034, 0.64, 0.858); p.c('nogal', 0, 0.02, 0.018, D - 0.032, 0.10, 0.86); p.c('nogal', b - 0.018, 0.02, b, D - 0.032, 0.10, 0.86);
    const n = max(1, round(lv / 0.45)), w = lv / n; for (let i = 0; i < n; i++) { p.c('nogal', i * w + 0.0015, D - 0.032, (i + 1) * w - 0.0015, D - 0.012, 0.103, 0.856); jalaH(p, (i + 0.5) * w, D - 0.012, 0.80, 0.20); }
    p.c('inox', lv + 0.0015, D - 0.034, b - 0.0015, D - 0.008, 0.103, 0.856); jalaH(p, lv + 0.31, D - 0.008, 0.80, 0.44); p.c('pantalla', lv + 0.24, D - 0.0082, lv + 0.38, D - 0.0072, 0.828, 0.846, [0, 0, 0]);                                                    // lavavajillas
    for (const r of [[0, 0, s1, D], [s2, 0, b, D], [s1, 0, s2, a1], [s1, a2, s2, D]]) p.c('cuarzo', ...r, 0.86, 0.90, [0, 0, 0]); tina(p, s1 + 0.006, a1 + 0.006, 0.665, a2 - 0.006, 0.68, 0.861); tina(p, 0.685, a1 + 0.006, s2 - 0.006, a2 - 0.006, 0.68, 0.861); p.c('inox', 0.659, a1, 0.691, a2, 0.835, 0.843);
    llave(p, 0.675, 0.075, 0.90, 0.40, 0.21, 'marco', 0.0125); jabonera(p, 0.89, 0.075, 0.90); p.loft('telaAzul', [[0.840, 1.05, 0.085, 0.045, 0.030], [0.858, 1.05, 0.085, 0.047, 0.032], [0.864, 1.05, 0.085, 0.042, 0.028]], { seg: 24, e: 5 });
    p.c('nogal', 0, 0, b, 0.315, 1.505, 2.30); const na = max(2, round(b / 0.5)), wa = b / na; for (let i = 0; i < na; i++) { p.c('negro', i * wa + 0.001, 0.314, (i + 1) * wa - 0.001, 0.319, 1.507, 2.298, [0, 0, 0]); p.c('nogal', i * wa + 0.0015, 0.320, (i + 1) * wa - 0.0015, 0.340, 1.488, 2.298); }     // la puerta baja 2 cm más que el mueble: de ahí se jala
    const h = b - 0.50; p.torno('inox', h, 0.22, [[1e-4, 0.905], [0.080, 0.905], [0.082, 0.915], [0.070, 1.04], [0.052, 1.085], [1e-4, 1.092]], 40); p.torno('negro', h, 0.22, [[1e-4, 1.090], [0.012, 1.092], [0.014, 1.112], [1e-4, 1.116]], 18); p.torno('negro', h, 0.22, [[1e-4, 0.900], [0.088, 0.900], [0.088, 0.907], [1e-4, 0.907]], 36);
    p.curva('negro', [[h + 0.066, 0.22, 1.055], [h + 0.115, 0.22, 1.050], [h + 0.122, 0.22, 0.985], [h + 0.082, 0.22, 0.935]], 0.0080, 10); p.curva('inox', [[h - 0.070, 0.22, 0.985], [h - 0.105, 0.22, 1.02], [h - 0.125, 0.22, 1.065]], 0.0095, 12);                                                              // hervidor
    p.girada('roble', b - 0.19, 0.085, 1.05, [0.26, 0.020, 0.30], [0, 0.16], 0.005); p.girada('nogal', b - 0.12, 0.120, 1.005, [0.18, 0.018, 0.21], [0.06, 0.17], 0.005);
    for (let i = 0; i < 3; i++) { const u = 0.10 + i * 0.10, z = 0.90, al = 0.13 + i * 0.03; p.torno('vidrio', u, 0.14, [[0.038, z + 0.002], [0.040, z + al], [0.036, z + al + 0.012]], 26); p.torno(['tierra', 'tela', 'oro'][i], u, 0.14, [[1e-4, z + 0.004], [0.035, z + 0.004], [0.036, z + al * 0.70], [1e-4, z + al * 0.72]], 22); p.torno('roble', u, 0.14, [[1e-4, z + al + 0.010], [0.039, z + al + 0.010], [0.039, z + al + 0.028], [1e-4, z + al + 0.028]], 26); }
    // refrigerador: dos puertas arriba y cajón de congelador
    const r0 = b + 0.012, rm = (r0 + L) / 2, F = D + 0.022; p.c('pintado', r0, 0, L - 0.002, D - 0.002, 0.02, 1.915); p.c('negro', r0 + 0.01, D - 0.004, L - 0.012, D + 0.001, 0.02, 1.91, [0, 0, 0]);
    for (const [u1, u2, z0, z1] of [[r0, rm - 0.0025, 0.70, 1.915], [rm + 0.0025, L - 0.002, 0.70, 1.915], [r0, L - 0.002, 0.075, 0.694]]) p.c('inox', u1, D, u2, D + 0.055, z0, z1);
    for (const s of [-1, 1]) { p.rodilloA('cromo', [rm + s * 0.045, D + 0.100, 0.86], [rm + s * 0.045, D + 0.100, 1.62], 0.0095, 16); for (const z of [0.90, 1.58]) p.rodillo('cromo', rm + s * 0.045, D + 0.053, z, [[0.0075, 0], [0.0075, 0.047]], 'v', 12); }
    p.rodilloA('cromo', [r0 + 0.08, D + 0.100, 0.63], [L - 0.08, D + 0.100, 0.63], 0.0095, 16); for (const u of [r0 + 0.12, L - 0.12]) p.rodillo('cromo', u, D + 0.053, 0.63, [[0.0075, 0], [0.0075, 0.047]], 'v', 12);
  },
  isla(p, L, D, m, ctx, B) {
    const c = L / 2, u0 = c + 0.28, v0 = D / 2, z = 0.938; B(salvo(p, (k, mat, a, x, y, q, z0) => (k === 'cil' && (mat === 'inox' || mat === 'cantera')) || k === 'esf'), L, D, m, ctx);
    for (const [du, dv, r] of [[-0.20, -0.12, 0.080], [0.20, -0.12, 0.105], [-0.20, 0.12, 0.105], [0.20, 0.12, 0.080]]) { p.toro('telaGris', u0 + du, v0 + dv, z + 0.0004, r, 0.0011); p.toro('telaGris', u0 + du, v0 + dv, z + 0.0004, r * 0.5, 0.0008); for (let i = 0; i < 4; i++) p.girada('telaGris', u0 + du + cos(i * PI / 2) * r * 0.75, v0 + dv + sin(i * PI / 2) * r * 0.75, z + 0.0006, [0.012, 0.0016, 0.0008], [-i * PI / 2]); }
    for (let i = 0; i < 6; i++) p.capa('luces').c('luzNeutra', u0 - 0.10 + i * 0.038, v0 + 0.233, u0 - 0.088 + i * 0.038, v0 + 0.236, z + 0.0002, z + 0.0009, [0, 0, 0]);
    { const u = u0 + 0.20, v = v0 - 0.12; p.torno('pintado', u, v, [[1e-4, z + 0.002], [0.098, z + 0.002], [0.104, z + 0.010], [0.107, z + 0.115], [0.111, z + 0.118], [0.107, z + 0.121], [0.103, z + 0.114], [0.100, z + 0.012], [1e-4, z + 0.008]], 44); for (const s of [-1, 1]) p.curva('oro', [[u + s * 0.105, v - 0.03, z + 0.095], [u + s * 0.140, v - 0.026, z + 0.102], [u + s * 0.140, v + 0.026, z + 0.102], [u + s * 0.105, v + 0.03, z + 0.095]], 0.0050, 10);      // olla con tapa de vidrio
      p.torno('vidrio', u, v, [[0.104, z + 0.121], [0.080, z + 0.138], [0.02, z + 0.148], [1e-4, z + 0.149]], 36); p.toro('inox', u, v, z + 0.121, 0.104, 0.0022); p.torno('oro', u, v, [[0.006, z + 0.147], [0.006, z + 0.160], [0.017, z + 0.166], [0.015, z + 0.176], [1e-4, z + 0.178]], 20); }
    { const u = 0.42, v = D / 2, Z = 0.932; p.torno('cantera', u, v, [[1e-4, Z], [0.060, Z], [0.066, Z + 0.006], [0.135, Z + 0.038], [0.178, Z + 0.072], [0.182, Z + 0.075], [0.176, Z + 0.077], [0.132, Z + 0.046], [0.060, Z + 0.016], [1e-4, Z + 0.012]], 48);                                               // frutero: manzanas, naranjas y limones
      const F = [['fuego', 0.040], ['oro', 0.041], ['hoja3', 0.031], ['telaTerra', 0.040], ['fuego', 0.038], ['oro', 0.041]]; F.forEach(([mat, r], i) => { const a = i * 1.257, d = i === 5 ? 0 : 0.082, h = Z + (i === 5 ? 0.112 : 0.030 + r); p.torno(mat === 'hoja3' ? 'telaVerde' : mat === 'oro' ? 'fruta' : mat, u + cos(a) * d, v + sin(a) * d, [[1e-4, h - r * 0.86], [r * 0.35, h - r * 0.92], [r * 0.80, h - r * 0.60], [r, h], [r * 0.86, h + r * 0.55], [r * 0.45, h + r * 0.88], [r * 0.14, h + r * 0.80], [1e-4, h + r * 0.70]], 24); if (mat !== 'oro') p.curva('tronco', [[u + cos(a) * d, v + sin(a) * d, h + r * 0.70], [u + cos(a) * d + 0.004, v + sin(a) * d, h + r * 1.2]], 0.0013, 5); }); }
    libroAcostado(p, 'telaVerde', L - 0.17, D * 0.28, 0.930, [0.24, 0.18, 0.024], 0.1);
  },
  lavadoras(p, L, D, m, ctx, B) {
    B(salvo(p, (k, mat, a, x, y, q, z0, z1) => k === 'disco' || (k === 'c' && mat === 'pantalla')), L, D, m, ctx);
    for (const z of [0, 0.87]) {
      const c = L / 2, h = z + 0.40; p.rodillo('pintado', c, D - 0.004, h, [[0.150, 0], [0.222, 0], [0.226, 0.010], [0.214, 0.024], [0.176, 0.030], [0.160, 0.020], [0.150, 0.004]], 'v', 60); p.toro('cromo', c, D + 0.024, h, 0.205, 0.006, 'v'); p.rodillo('vidrio', c, D - 0.002, h, [[1e-4, 0.034], [0.06, 0.032], [0.12, 0.024], [0.160, 0.016]].reverse(), 'v', 44);
      p.rodillo('inox', c, D - 0.004, h, [[1e-4, 0.001], [0.152, 0.001]].reverse(), 'v', 44); for (let r = 1; r < 6; r++) for (let i = 0; i < r * 7; i++) p.rodillo('negro', c + cos(i * TAU / (r * 7)) * r * 0.025, D - 0.003, h + sin(i * TAU / (r * 7)) * r * 0.025, [[0.0028, 0.0003], [1e-4, 0.0005]], 'v', 6);                                 // tambor
      p.c('negro', L * 0.40, D - 0.001, L - 0.05, D + 0.003, z + 0.715, z + 0.805); p.capa('luces').c('luzNeutra', L * 0.62, D + 0.003, L * 0.80, D + 0.0036, z + 0.750, z + 0.772, [0, 0, 0]); p.rodillo('cromo', L * 0.48, D, z + 0.760, [[0.034, 0], [0.034, 0.006], [0.028, 0.010], [0.027, 0.030], [0.023, 0.033], [1e-4, 0.033]], 'v', 36); p.c('blanco', 0.04, D - 0.001, L * 0.36, D + 0.004, z + 0.715, z + 0.805);
      p.c('negro', 0.03, D - 0.001, L - 0.03, D + 0.0008, z + 0.700, z + 0.7025, [0, 0, 0]);
    }
  },

  // ── Exterior ──
  maceta(p, L, D) {
    const u = L / 2, v = D / 2, r = L * 0.46; p.torno('cantera', u, v, [[1e-4, 0], [r * 0.74, 0], [r * 0.78, 0.01], [r * 0.98, 0.42], [r * 1.04, 0.425], [r * 1.04, 0.48], [r * 0.94, 0.48], [r * 0.92, 0.43], [1e-4, 0.43]], 40); p.torno('tierra', u, v, [[r * 0.93, 0.44], [1e-4, 0.45]], 20);
    const q = p.capa('vegetacion'); for (const [a, h] of [[0.3, 0.95], [2.5, 1.10], [4.5, 0.85]]) q.curva('tronco', [[u, v, 0.43], [u + cos(a) * 0.05, v + sin(a) * 0.05, 0.65], [u + cos(a) * 0.12, v + sin(a) * 0.12, h]], 0.007, 7);
    q.masa('hoja', u, v, 0.86, L * 0.60, [1, 1.15, 1], { dibujo: 0, tam: 0.26, cuantos: 60, k: 3 }); q.masa('hoja2', u + 0.10, v - 0.07, 1.06, L * 0.42, [1, 1, 1], { dibujo: 0, tam: 0.24, cuantos: 34, k: 5 });
  },
  seto(p, L, D, m) {
    const h = m.alto || 1.5, q = p.capa('vegetacion'); q.c('hoja', 0.05, 0.05, L - 0.05, D - 0.05, 0, h - 0.06); let s = 17; const R = () => (s = (s * 16807) % 2147483647) / 2147483647, paso = 0.15, l = [[], []];
    const cara = (n, a, b, f) => { const i1 = max(1, round(a / paso)), j1 = max(1, round(b / paso)); for (let i = 0; i < i1; i++) for (let j = 0; j < j1; j++) l[(i + j + round(R())) % 2].push({ c: f((i + R()) * a / i1, (j + R()) * b / j1), n: [n[0] + (R() - 0.5) * 1.1, n[1] + (R() - 0.5) * 1.1, n[2] + 0.25 + R() * 0.7], luz: [n[0], n[1], n[2] + 0.35], t: 0.20 + R() * 0.07, g: R() * TAU }); };
    cara([0, 1, 0], L, h, (a, b) => [a, D - 0.07, b]); cara([0, -1, 0], L, h, (a, b) => [a, 0.07, b]); cara([1, 0, 0], D, h, (a, b) => [L - 0.07, a, b]); cara([-1, 0, 0], D, h, (a, b) => [0.07, a, b]); cara([0, 0, 1], L, D, (a, b) => [a, b, h - 0.09]);
    q.ramos('fronda1', l[0], 2); q.ramos('fronda2', l[1], 2);
  },
  sombrilla(p, L, D) {
    const u = L / 2, v = D / 2, R = max(L, D) / 2, n = 8; p.torno('cantera', u, v, [[1e-4, 0], [0.24, 0], [0.245, 0.02], [0.235, 0.09], [0.06, 0.10], [0.035, 0.13]], 40); p.torno('nogal', u, v, [[0.026, 0.10], [0.026, 2.60], [0.012, 2.66], [1e-4, 2.70]], 18);
    p.paraguas('tela', u, v, 2.24, 2.62, R, n); for (let i = 0; i < n; i++) { const a = i * TAU / n; p.rodilloA('nogal', [u, v, 2.585], [u + cos(a) * R * 0.98, v + sin(a) * R * 0.98, 2.235], 0.007, 6); p.rodilloA('nogal', [u, v, 2.05], [u + cos(a) * R * 0.52, v + sin(a) * R * 0.52, 2.385], 0.005, 6); }
    p.torno('marco', u, v, [[0.026, 2.02], [0.040, 2.02], [0.040, 2.08], [0.026, 2.08]], 18); p.capa('luces').cil('luz', u, v, 0.05, 2.12, 2.16); p.charco('haloCalido', u, v, 0.03, 1.9);
  },

  // ── Gimnasio ──
  caminadora(p, L, D) {
    const c = L / 2, w = 0.36, v0 = 0.32, v1 = D - 0.04;
    for (const s of [-1, 1]) { p.loft(PT, [[v0, c + s * (w - 0.035), 0.135, 0.040, 0.045], [v0 + 0.05, c + s * (w - 0.035), 0.130, 0.045, 0.050], [v1 - 0.06, c + s * (w - 0.035), 0.115, 0.045, 0.045], [v1, c + s * (w - 0.035), 0.110, 0.038, 0.032]], { eje: 'v', seg: 22, e: 5 }); for (let i = 0; i < 9; i++) p.c('goma', c + s * (w - 0.035) - 0.030, v0 + 0.15 + i * 0.145, c + s * (w - 0.035) + 0.030, v0 + 0.27 + i * 0.145, 0.160, 0.1665 + (i < 5 ? 0.006 - i * 0.002 : 0)); }   // estribos antiderrapantes
    p.c('goma', c - w + 0.075, v0 + 0.02, c + w - 0.075, v1 - 0.03, 0.128, 0.150); p.rodillo('goma', c - w + 0.075, v1 - 0.045, 0.116, [[1e-4, 0], [0.034, 0], [0.034, 2 * w - 0.15], [1e-4, 2 * w - 0.15]], 'u', 24); p.c('papel', c - 0.004, v0 + 0.55, c + 0.004, v0 + 0.80, 0.150, 0.1504, [0, 0, 0]);
    p.loft('negro', [[0.06, c, 0.20, 0.33, 0.13], [0.17, c, 0.205, 0.35, 0.15], [0.225, c, 0.215, 0.33, 0.14], [0.250, c, 0.225, 0.25, 0.10]], { seg: 40, e: 4 }); for (let i = 0; i < 5; i++) p.c('goma', c - 0.15 + i * 0.065, 0.360, c - 0.15 + i * 0.065 + 0.04, 0.366, 0.13, 0.15, [0, 0, 0]);                    // cofre del motor
    for (const s of [-1, 1]) {
      p.viga(PT, [c + s * 0.37, 0.26, 0.10], [c + s * 0.355, 0.13, 1.18], 0.055, 0.085); p.curva(PT, [[c + s * 0.355, 0.13, 1.12], [c + s * 0.355, 0.26, 1.10], [c + s * 0.350, 0.52, 1.03], [c + s * 0.345, 0.68, 0.99]], 0.021, 14); mango(p, [c + s * 0.350, 0.44, 1.052], [c + s * 0.345, 0.70, 0.985], 0.024);
      p.cil('goma', c + s * 0.30, 0.12, 0.035, 0, 0.07); p.cil('goma', c + s * 0.30, v1 - 0.06, 0.030, 0, 0.075);
    }
    p.loft('negro', [[c - 0.40, 0.15, 1.17, 0.085, 0.030], [c - 0.36, 0.15, 1.175, 0.100, 0.040], [c + 0.36, 0.15, 1.175, 0.100, 0.040], [c + 0.40, 0.15, 1.17, 0.085, 0.030]], { eje: 'u', seg: 30, e: 3 });
    p.girada('negro', c, 0.10, 1.40, [0.62, 0.045, 0.38], [0, -0.22], 0.010); p.girada('pantalla', c, 0.1245, 1.4055, [0.57, 0.006, 0.33], [0, -0.22]);                                                                                                                                      // tableta
    { const q = p.capa('luces'), z = k => 1.40 + k * cos(0.22), v = k => 0.1285 - k * sin(0.22); for (let i = 0; i < 14; i++) { const h = 0.02 + 0.07 * Math.abs(sin(i * 0.8)); q.girada('luzVerde', c - 0.23 + i * 0.022, v(-0.02 + h / 2), z(-0.02 + h / 2), [0.013, 0.0014, h], [0, -0.22]); } for (const [u, k, w2] of [[-0.17, 0.115, 0.13], [0.03, 0.115, 0.09], [0.19, 0.115, 0.10], [0.19, 0.03, 0.10], [0.19, -0.05, 0.10]]) q.girada('luzNeutra', c + u, v(k), z(k), [w2, 0.0014, 0.028], [0, -0.22]); }
    for (const s of [-1, 1]) p.torno('goma', c + s * 0.24, 0.16, [[0.040, 1.205], [0.045, 1.205], [0.045, 1.225], [0.038, 1.225], [0.036, 1.20], [1e-4, 1.20]], 26); botella(p, 'telaAzul', c - 0.24, 0.16, 1.201, 0.033, 0.19, 'negro');
    p.c('fuego', c - 0.028, 0.232, c + 0.028, 0.256, 1.172, 1.190); p.curva('fuego', [[c, 0.25, 1.18], [c + 0.02, 0.30, 1.05], [c + 0.01, 0.27, 0.96]], 0.0018, 5);                                                                                                                     // paro de emergencia, con su cordón
    p.pano('blanco', [[0.415, 0.92], [0.425, 1.055], [0.47, 1.075], [0.505, 1.052], [0.515, 0.86]], c - 0.40, c - 0.30, { onda: 0.003, n: 8, g: 0.006 });
  },
  maquinaGym(p, L, D, m) { MAQUINAS[(m.k || 0) % 6](p, L / 2, D); },
  rackPesas(p, L, D) {
    for (const u of [0.05, L - 0.05]) { p.viga(PT, [u, 0.09, 0], [u, 0.05, 1.02], 0.05, 0.06); p.viga(PT, [u, 0.03, 0.035], [u, D - 0.02, 0.035], 0.05, 0.06); p.viga(PT, [u, D - 0.06, 0.05], [u, 0.08, 0.72], 0.04, 0.05); for (const v of [0.05, D - 0.05]) p.c('goma', u - 0.035, v - 0.04, u + 0.035, v + 0.04, 0, 0.012); }
    for (let f = 0; f < 3; f++) {
      const z = 0.27 + f * 0.33, v = D * 0.60 - f * 0.085, n = 8 - f; for (const d of [-0.065, 0.065]) p.viga(PT, [0.03, v + d, z - d * 0.35], [L - 0.03, v + d, z - d * 0.35], 0.045, 0.016);
      for (let i = 0; i < n; i++) { const u = 0.17 + i * (L - 0.34) / (n - 1), r = [0.070, 0.058, 0.044][f] * (1.10 - i * 0.032); mancuerna(p, u, v, z + r * 0.86 + 0.010, r, [0.32, 0.28, 0.23][f]); }
      p.c('papel', 0.10, v + 0.088, L - 0.10, v + 0.0885, z - 0.032, z - 0.016, [0, 0, 0]);
    }
  },
  biciFija(p, L, D) {
    const c = L / 2, vr = 0.30, zr = 0.36;
    for (const v of [0.07, D - 0.09]) { p.rodillo(PT, c - 0.25, v, 0.045, [[1e-4, 0], [0.032, 0], [0.032, 0.50], [1e-4, 0.50]], 'u', 18); for (const s of [-1, 1]) p.rodillo('goma', c + s * 0.25 - 0.02, v, 0.043, [[1e-4, 0], [0.040, 0], [0.040, 0.04], [1e-4, 0.04]], 'u', 20); }
    p.viga(PT, [c, 0.07, 0.055], [c, D - 0.09, 0.055], 0.055, 0.045); p.viga(PT, [c, 0.52, 0.06], [c, 0.72, 0.74], 0.055, 0.075); p.viga(PT, [c, 0.72, 0.64], [c, 0.31, 0.80], 0.050, 0.070); p.viga(PT, [c, 0.55, 0.20], [c, D - 0.10, 0.07], 0.045, 0.055);
    for (const s of [-1, 1]) p.viga(PT, [c + s * 0.042, vr - 0.02, 0.10], [c + s * 0.042, vr + 0.03, 0.84], 0.022, 0.055);
    p.rodillo('inox', c - 0.017, vr, zr, [[0.055, 0.010], [0.185, 0.010], [0.195, 0], [0.238, 0], [0.240, 0.004], [0.240, 0.030], [0.238, 0.034], [0.195, 0.034], [0.185, 0.024], [0.055, 0.024], [0.055, 0.010]], 'u', 60); p.rodillo('acento', c - 0.0178, vr, zr, [[0.205, 0], [0.222, 0], [0.222, 0.0356], [0.205, 0.0356], [0.205, 0]], 'u', 60); p.rodillo('cromo', c - 0.055, vr, zr, [[1e-4, 0], [0.016, 0], [0.016, 0.11], [1e-4, 0.11]], 'u', 18);   // volante de 18 kg
    p.loft('negro', [[c + 0.040, 0.455, 0.30, 0.235, 0.085], [c + 0.062, 0.455, 0.30, 0.230, 0.080]], { eje: 'u', seg: 40 });                                                                                                                                                          // guardacadena
    for (const s of [-1, 1]) { const a = s > 0 ? 0.6 : 0.6 + PI, X = c + s * 0.085, V = 0.60 + cos(a) * 0.165, Z = 0.27 + sin(a) * 0.165; p.viga('inox', [X, 0.60, 0.27], [X, V, Z], 0.014, 0.026); p.c('negro', min(X, X + s * 0.095), V - 0.048, max(X, X + s * 0.095), V + 0.048, Z - 0.012, Z + 0.012); p.curva('goma', [[X + s * 0.02, V - 0.045, Z + 0.012], [X + s * 0.02, V - 0.10, Z + 0.055], [X + s * 0.05, V - 0.115, Z + 0.060], [X + s * 0.08, V - 0.10, Z + 0.055], [X + s * 0.08, V - 0.045, Z + 0.012]], 0.0045, 7); }
    p.rodillo('cromo', c - 0.095, 0.60, 0.27, [[1e-4, 0], [0.013, 0], [0.013, 0.19], [1e-4, 0.19]], 'u', 14);
    p.viga('cromo', [c, 0.725, 0.70], [c, 0.785, 0.93], 0.030, 0.034); p.rodillo('acento', c + 0.025, 0.735, 0.74, [[0.006, 0], [0.006, 0.02], [0.020, 0.024], [0.020, 0.044], [1e-4, 0.046]], 'u', 16);
    p.loft('goma', [[0.60, c, 0.965, 0.018, 0.012], [0.64, c, 0.965, 0.026, 0.020], [0.72, c, 0.962, 0.046, 0.026], [0.80, c, 0.965, 0.082, 0.032], [0.86, c, 0.970, 0.086, 0.033], [0.885, c, 0.972, 0.060, 0.022]], { eje: 'v', seg: 28, e: 2.4 });
    p.viga('cromo', [c, 0.305, 0.78], [c, 0.27, 1.03], 0.030, 0.034); p.rodilloA('goma', [c - 0.21, 0.27, 1.05], [c + 0.21, 0.27, 1.05], 0.015, 14); for (const s of [-1, 1]) { p.curva('goma', [[c + s * 0.20, 0.27, 1.05], [c + s * 0.225, 0.22, 1.065], [c + s * 0.215, 0.13, 1.11], [c + s * 0.20, 0.09, 1.15]], 0.015, 12); p.curva('goma', [[c + s * 0.09, 0.27, 1.05], [c + s * 0.08, 0.19, 1.07], [c + s * 0.05, 0.14, 1.10]], 0.013, 10); }
    p.girada('negro', c, 0.205, 1.185, [0.27, 0.022, 0.19], [0, -0.40], 0.007); p.girada('pantalla', c, 0.2165, 1.1902, [0.245, 0.004, 0.165], [0, -0.40]); p.capa('luces').girada('luzVerde', c - 0.05, 0.2195, 1.190, [0.10, 0.0012, 0.022], [0, -0.40]); p.capa('luces').girada('luzNeutra', c + 0.05, 0.2060, 1.222, [0.08, 0.0012, 0.018], [0, -0.40]);
    p.rodillo('fuego', c, 0.46, 0.80, [[1e-4, 0], [0.018, 0], [0.018, 0.02], [1e-4, 0.022]], 'v', 18); botella(p, 'telaVerde', c - 0.075, 0.42, 0.60, 0.034, 0.18, 'negro');
  },
};
export { MAQUINAS };
