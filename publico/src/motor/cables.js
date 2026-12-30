// ─────────────────────────────────────────────────────────────────────────────
//  CABLES · traza la electricidad y el internet
//  Los puntos y los tableros salen de datos/electricidad.js. Aquí solo se tiende
//  cada tubo: sale de su tablero, sube al plafón, corre por su carril y baja a
//  plomo, dentro del muro, hasta su contacto, su apagador o su lámpara.
//  z se mide sobre el piso terminado de cada nivel.
//
//  Colores:  media tensión · alimentadores · fuerza (30 A o más) · contactos (20 A)
//            · alumbrado (10 A) · tierra y pararrayos · internet
// ─────────────────────────────────────────────────────────────────────────────
import * as THREE from 'three';
import { E } from '../datos/edificio.js';
import { CONTACTOS, CIRCUITOS, DATOS_DEPTO, CENTRO, CARRIL, PARED_X, DUCTO_E as D, PATIO, CUARTO_E, ANTENAS, SITE, WIFI, BATERIAS } from '../datos/electricidad.js';
import { ROOFTOP } from '../datos/niveles.js';
import { PIEZAS } from './piezas.js';
import { placaFina } from './finas.js';
import { colocar } from './lote.js';

const P = E.planta, K = 'cables', EQ = 'equipos';
const mx = x => 2 * P.cx - x, my = y => 2 * P.cy - y, igual = v => v;
const ALIM = 'eAlim', FZA = 'eFza', CONT = 'eCont', LUZ = 'eLuz', TIE = 'eTierra', RED = 'eDatos', MED = 'eMedia';
// Radios de dibujo, en metros
const R = { tubo: 0.011, f: 0.015, alim: 0.02, bt: 0.07, media: 0.045, dato: 0.008, fibra: 0.02, tierra: 0.012 };

const tb = (l, mat, a, b, r = R.tubo) => l.tubo(mat, a, b, r, K, null, r < 0.02 ? 4 : 8);
const rt = (l, mat, pts, r = R.tubo) => { for (let i = 0; i < pts.length - 1; i++) tb(l, mat, pts[i], pts[i + 1], r); };
const barra = (l, x1, y1, x2, y2, z0, z1, mat = ALIM) => l.caja(mat, x1, y1, x2, y2, z0, z1, K);       // electroducto y charolas
function pieza(l, m, dz = 0) {
  const { M, L, D: fondo } = colocar(m);
  if (dz) M.premultiply(new THREE.Matrix4().makeTranslation(0, dz, 0));
  PIEZAS[m.t](l.pluma(M, 'muebles'), L, fondo, m, {});
}
// Tablero de muro: gabinete con su puerta. `cara` dice hacia dónde abre (+x, -x, +y, -y)
function tablero(l, [x1, y1, x2, y2], z0, z1, cara = '-y') {
  l.caja('equipo', x1, y1, x2, y2, z0, z1, EQ);
  const m = 0.03, g = 0.005;
  if (cara === '-y') l.caja('negro', x1 + m, y1 - g, x2 - m, y1, z0 + m, z1 - m, EQ);
  else if (cara === '+y') l.caja('negro', x1 + m, y2, x2 - m, y2 + g, z0 + m, z1 - m, EQ);
  else if (cara === '+x') l.caja('negro', x2, y1 + m, x2 + g, y2 - m, z0 + m, z1 - m, EQ);
  else l.caja('negro', x1 - g, y1 + m, x1, y2 - m, z0 + m, z1 - m, EQ);
}
// Placa en el muro (o repetidor en el plafón)
function placa(l, p, techo) { l.lejos = true; dibujaPlaca(l, p, techo); l.lejos = false; (l.placas ??= []).push(p); }
// Al terminar un lote, todas sus placas se anotan juntas: de cerca salen con sus teclas, ranuras y tornillos
export function anotarPlacas(l, techo) {
  const ps = l.placas; if (!ps) return; l.placas = null;
  l.finos.push({ clave: 'placas:' + ps.map(p => p.map(v => (typeof v === 'number' ? v.toFixed(3) : v)).join(',')).join(';'), dibujar: x => ps.forEach(p => dibujaPlaca(x, p, techo)), sx: 1, sz: 1 });
}
function dibujaPlaca(l, [x, y, z, t, cara], techo) {
  if (z === null) {
    if (t === 'w') { l.cilindro('blanco', x, y, 0.09, techo - 0.035, techo, EQ, null, 12); l.cilindro('luzVerde', x, y, 0.014, techo - 0.04, techo - 0.035, 'luces', null, 6); }
    return;
  }
  if (t === 'l') return;                                       // la luz de cortesía ya está dibujada
  const enX = cara === undefined ? PARED_X.some(v => Math.abs(v - x) < 0.006) : cara, g = 0.006, a = t === 'f' ? 0.06 : 0.04, h = 0.058;
  if (l.fino) return placaFina(l, x, y, z, t, enX);
  const mat = t === 'f' ? 'negro' : t === 'd' ? 'pantalla' : 'blanco';
  if (enX) l.caja(mat, x - g, y - a, x + g, y + a, z - h, z + h, EQ); else l.caja(mat, x - a, y - g, x + a, y + g, z - h, z + h, EQ);
}

// ── Un circuito del departamento (cuadrante A; los otros tres salen por espejo) ──
// Sale por arriba del tablero, toma la espina de la estancia (E), cruza a las recámaras (R) y baja por su espina (S).
// `d` separa cada tubo del de junto: en el plafón van parejos, como en una charola.
function circuito(l, mat, r, o, i, d, puntos, ze, techo) {
  const xE = CARRIL.E + d, yR = CARRIL.R + d, xS = CARRIL.S + d, yt = 10.90 - i * 0.02;
  const carril = ([x, y]) => (x >= CARRIL.corte ? 'E' : y > 7.79 ? 'R' : 'S');
  const g = { E: [], R: [], S: [] };
  for (const p of puntos) g[carril(p)].push(p);
  const otro = g.R.length + g.S.length > 0;
  const ys = [...g.E.map(p => p[1]), yt, ...(otro ? [yR] : [])];
  rt(l, mat, [o, [o[0], o[1], ze], [o[0], yt, ze], [xE, yt, ze]], r);
  tb(l, mat, [xE, Math.max(...ys), ze], [xE, Math.min(...ys), ze], r);
  if (otro) {
    tb(l, mat, [xE, yR, ze], [Math.min(...g.R.map(p => p[0]), ...(g.S.length ? [xS] : [])), yR, ze], r);
    if (g.S.length) tb(l, mat, [xS, yR, ze], [xS, Math.min(...g.S.map(p => p[1])), ze], r);
  }
  for (const p of puntos) {
    const [x, y, z] = p, k = carril(p);
    tb(l, mat, k === 'R' ? [x, yR, ze] : [k === 'E' ? xE : xS, y, ze], [x, y, ze], r);
    tb(l, mat, [x, y, ze], [x, y, z === null ? techo : z], r);
    placa(l, p, techo);
  }
}

function depto(l, ctx) {
  const ze = ctx.nv.h - E.losa - 0.013, techo = ctx.techo, [x1, y1, x2, y2] = CENTRO.r, [z0, z1] = CENTRO.z, n = CIRCUITOS.length, red = CENTRO.red;
  tablero(l, [x1, y1, x2, y2], z0, z1);                                                // centro de carga
  tablero(l, red.r, red.z[0], red.z[1]);                                               // gabinete de red
  l.caja('luzVerde', red.r[0] + 0.05, red.r[1] - 0.008, red.r[0] + 0.11, red.r[1] - 0.004, red.z[1] - 0.08, red.z[1] - 0.06, 'luces');
  CIRCUITOS.forEach((c, i) => {
    const x = x1 + 0.06 + i * (x2 - x1 - 0.12) / (n - 1);
    if (c.directo) return tb(l, c.mat, [x, 10.99, z0], [x, 10.99, red.z[1]]);
    circuito(l, c.mat, c.amp >= 50 ? R.f : R.tubo, [x, 10.99, z1], i, (i - (n - 1) / 2) * CARRIL.paso, c.puntos, ze, techo);
  });
  tb(l, RED, [red.r[0], 10.96, 0.70], [CENTRO.sale, 10.96, 0.70], R.dato);
  circuito(l, RED, R.dato, [CENTRO.sale, 10.96, 0.70], -1, CARRIL.datos, DATOS_DEPTO, ze - 0.024, techo);
  // La parrilla baja por un canal adosado al muro, dentro del mueble de la isla: el muro del vecino no se ranura
  const ind = CIRCUITOS.find(c => c.n === 11).puntos[0];
  tb(l, FZA, [ind[0], ind[1], ind[2]], [7.54, ind[1], ind[2]], R.f);
  // Clima: cruza el muro, pasa por su desconectador y baja a la unidad exterior, sobre la repisa
  rt(l, FZA, [[0.66, 7.94, 1.30], [0.44, 7.94, 1.30], [0.30, 7.94, 0.80]], R.tubo);
  l.caja('equipo', 0.40, 7.86, 0.50, 8.02, 1.18, 1.42, EQ);
}

export function cablesCuadrante(l, tipo, ctx) {
  if (tipo === 'depto') depto(l, ctx);
}

// ── Peine: así se reparte un circuito en un nivel común ──────────────────────
// Un tronco cruza el vestíbulo y otros dos pasan al frente y al fondo de los elevadores (nunca por un cubo);
// de cada tronco sale una costilla por cada columna de puntos.
function peine(l, mat, pts, o, z, techo, { d = 0, r = R.tubo, yV = 12.45, soloV = false } = {}) {
  if (!pts.length) return;
  const yS = 8.90 - d, yN = 15.80 + d, xF = 5.20 + d, y0 = yV + d;
  const g = { V: [], S: [], N: [] };
  for (const p of pts) g[soloV || (p[1] >= 11.09 && p[1] <= 13.59 && p[0] <= 11.1) ? 'V' : p[1] < 11.09 || (p[0] > 11.1 && p[1] < P.cy) ? 'S' : 'N'].push(p);
  const fuera = g.S.length + g.N.length > 0;
  const tronco = (k, y) => {
    if (!g[k].length && !(k === 'V' && fuera)) return;
    const xs = [...g[k].map(p => p[0]), ...(k === 'V' ? [o[0]] : []), ...(fuera ? [xF] : [])];
    tb(l, mat, [Math.min(...xs), y, z], [Math.max(...xs), y, z], r);
    const cols = new Map();
    for (const p of g[k]) { const c = Math.round(p[0] * 20); if (!cols.has(c)) cols.set(c, []); cols.get(c).push(p); }
    for (const col of cols.values()) {
      const x = col[0][0], ys = col.map(p => p[1]);
      tb(l, mat, [x, Math.min(y, ...ys), z], [x, Math.max(y, ...ys), z], r);
      for (const p of col) { tb(l, mat, [x, p[1], z], [p[0], p[1], z], r); tb(l, mat, [p[0], p[1], z], [p[0], p[1], p[2] ?? techo], r); }
    }
  };
  rt(l, mat, [o, [o[0], o[1], z], [o[0], y0, z]], r);
  tronco('V', y0);
  if (fuera) { const ys = [y0, ...(g.S.length ? [yS] : []), ...(g.N.length ? [yN] : [])]; tb(l, mat, [xF, Math.min(...ys), z], [xF, Math.max(...ys), z], r); }
  tronco('S', yS); tronco('N', yN);
}
// Un contacto doble a media pared de cada lado de cada cuarto, solo donde de verdad hay muro (no en puertas ni en cristal)
function contactos(cuartos, muros) {
  const hay = (x, y) => x < 0.95 || x > 15.90 || muros.some(([a, b, c, d]) => x > a - 0.12 && x < c + 0.12 && y > b - 0.12 && y < d + 0.12);
  return cuartos.filter(c => !['esc', 'patio', 'vestibulo', 'vest', 'acceso'].includes(c.id)).flatMap(({ r: [x1, y1, x2, y2] }) => {
    const cx = (x1 + x2) / 2, cy = (y1 + y2) / 2, g = 0.03;
    return [[cx, y1 + g, 0.40, 'c', false], [cx, y2 - g, 0.40, 'c', false], [x1 + g, cy, 0.40, 'c', true], [x2 - g, cy, 0.40, 'c', true]].filter(([x, y]) => hay(x, y));
  });
}
function wifi(l, tipo, z, techo, o = [...D.fibra, 0]) {
  const pts = (WIFI[tipo] || []).map(([x, y]) => [x, y, techo]);
  peine(l, RED, pts, [o[0], o[1], z], z, techo, { d: 0.12, r: R.dato, soloV: tipo === 'depto', yV: tipo === 'depto' ? 11.86 : 12.45 });
  for (const [x, y] of pts) placa(l, [x, y, null, 'w'], techo);
}

// ── Ducto eléctrico: lo que sube y baja por todo el edificio ─────────────────
function verticales(l, tipo, h, zTecho) {
  const cis = tipo === 'cisterna', arriba = tipo === 'rooftop', [cx, cy] = D.charola, [ex, ey] = D.electroducto;
  barra(l, cx - 0.12, cy - 0.03, cx + 0.12, cy + 0.03, cis ? zTecho : 0, h);                                  // charola de alimentadores
  if (tipo === 'depto' || tipo === 'amenidades') barra(l, ex - 0.09, ey - 0.07, ex + 0.09, ey + 0.07, 0, h); // electroducto
  tb(l, TIE, [...D.tierra, cis ? 0.30 : 0], [...D.tierra, h], R.tierra);
  tb(l, RED, [...D.fibra, cis ? 1.60 : 0], [...D.fibra, arriba ? 2.0 : h], R.fibra);
  if (!cis && tipo !== 'estacionamiento') for (const x of [0.60, mx(0.60)]) tb(l, TIE, [x, 12.60, tipo === 'lobby' ? -3.0 : 0], [x, 12.60, h], R.tierra);   // bajadas del pararrayos
}
// El armario: un muro, sus puertas de lámina y, en los sótanos, una caja de concreto
function armario(l, tipo, H) {
  const [x1, y1, x2, y2] = D.r, xr = D.red[2], sot = tipo === 'estacionamiento' || tipo === 'cisterna', muro = sot ? 'concreto' : 'muroInt';
  if (tipo === 'lobby' || tipo === 'rooftop') return;
  l.caja(muro, x1 - 0.05, y1 - 0.05, x1, y2, 0, H);
  if (sot) l.caja(muro, x1 - 0.05, y2, xr, y2 + 0.05, 0, H);
  const fin = tipo === 'depto' || sot ? xr : x2 - 0.01;
  l.caja(muro, x1, y1 - 0.05, fin, y1, 2.15, H);                                                               // dintel
  if (tipo === 'depto' || sot) l.caja(muro, x2, y1, D.red[0], y2, 0, H);                                       // fuerza | red
  const hojas = tipo === 'depto' || sot ? [[x1, 3.35], [3.36, x2], [D.red[0], xr]] : [[x1, 3.35], [3.36, fin]];
  for (const [a, b] of hojas) {
    l.caja('equipo', a + 0.01, y1 - 0.04, b - 0.01, y1 - 0.01, 0.02, 2.15, 'muebles');
    for (let z = 0.25; z < 0.60; z += 0.07) l.caja('negro', a + 0.08, y1 - 0.045, b - 0.08, y1 - 0.04, z, z + 0.03, 'muebles');   // rejilla
  }
}

// ── Piso de departamentos: electroducto, tablero del piso y los cuatro alimentadores ──
function pisoDepto(l, ctx, luces) {
  const h = ctx.nv.h, ze = h - E.losa - 0.013, zd = ze - 0.024, techo = ctx.techo, [ex, ey] = D.electroducto, [tx1, ty1, tx2, ty2] = D.tablero;
  l.caja('equipo', ex - 0.12, ey - 0.24, ex + 0.12, ey - 0.07, 1.25, 1.70, EQ);                                 // caja enchufable al electroducto
  rt(l, ALIM, [[ex, ey - 0.16, 1.25], [ex, ey - 0.16, 1.12], [tx2 - 0.03, ey - 0.16, 1.12], [tx2 - 0.03, ty2 - 0.06, 1.12], [tx2 - 0.03, ty2 - 0.06, 1.20]], R.alim);
  tablero(l, D.tablero, 1.05, 1.95, '+x');
  for (let i = 0; i < 4; i++) l.caja('pantalla', D.r[2] - 0.06, 13.00 + i * 0.10, D.r[2], 13.07 + i * 0.10, 1.38, 1.50, EQ);   // un medidor por departamento
  // Alimentadores: 4 × 4 AWG + tierra, cada uno en su tubo. El orden evita que se crucen.
  const yC = D.carril, xl = CENTRO.llega, xa = mx(xl);
  [[xl, 10.99], [xa, 10.99], [xa, my(10.99)], [xl, my(10.99)]].forEach(([x, y], i) => {
    const xs = tx1 + 0.02 + i * 0.022, yl = yC + i * 0.04;
    rt(l, ALIM, [[xs, ty1 + 0.20, 1.95], [xs, ty1 + 0.20, ze], [xs, yl, ze], [x, yl, ze], [x, y, ze], [x, y, CENTRO.z[1]]], 0.018);
  });
  // Fibra: dos hilos por departamento, directos desde el site de la azotea. En el piso no hay nada encendido.
  const [fx, fy] = D.fibra, yR = D.carrilRed, xf = CENTRO.sale, xb = mx(xf);
  l.caja('equipo', fx - 0.10, fy - 0.15, fx + 0.10, fy + 0.05, 1.50, 1.80, EQ);
  [[xf, 11.04], [xb, 11.04], [xb, my(11.04)], [xf, my(11.04)]].forEach(([x, y], i) => {
    const xs = fx - 0.06 + i * 0.03, yl = yR + i * 0.025;
    rt(l, RED, [[xs, fy - 0.05, 1.80], [xs, fy - 0.05, zd], [xs, yl, zd], [x, yl, zd], [x, y, zd], [x, y, CENTRO.red.z[1]]], R.dato);
  });
  // Lo común del piso: luz del corredor, la escalera y las bicis, y el repetidor del pasillo
  peine(l, LUZ, luces.map(([x, y]) => [x, y, techo]), [D.charola[0] + 0.06, D.charola[1] - 0.04, 1.2], zd, techo, { soloV: true, yV: 11.90 });
  peine(l, CONT, CONTACTOS.depto, [D.charola[0] + 0.10, D.charola[1] - 0.04, 1.2], zd, techo, { soloV: true, yV: 11.94 });
  for (const p of CONTACTOS.depto) placa(l, p, techo);
  wifi(l, 'depto', zd, techo);
}

// ── Planta baja: cuarto eléctrico general y, afuera, el patio de transformadores ──
function transformador(l, [x1, y1, x2, y2]) {
  const z0 = -0.30, xm = x1 + (x2 - x1) * 0.55;
  l.caja('concreto', x1 - 0.15, y1 - 0.15, x2 + 0.15, y2 + 0.15, z0, z0 + 0.12, EQ);
  l.caja('trafo', x1, y1 + 0.10, xm, y2 - 0.10, z0 + 0.12, 1.25, EQ);                                          // tanque
  for (let y = y1 + 0.18; y < y2 - 0.15; y += 0.11) l.caja('trafo', x1 - 0.14, y, x1, y + 0.03, z0 + 0.25, 1.10, EQ);   // radiadores
  l.caja('trafo', xm, y1, x2, y2, z0 + 0.12, 1.40, EQ);                                                        // gabinete: media tensión a un lado, baja al otro
  l.caja('negro', x2, (y1 + y2) / 2 - 0.006, x2 + 0.006, (y1 + y2) / 2 + 0.006, z0 + 0.16, 1.36, EQ);
  for (const y of [y1 + 0.30, y2 - 0.42]) l.caja('oro', x2, y, x2 + 0.006, y + 0.12, 0.95, 1.07, EQ);          // placas de peligro
}
function bateria(l, [x1, y1, x2, y2], puesta) {
  const z0 = -0.30;
  if (!puesta) {                                                                                               // lugar listo: base y tubos, sin gabinete
    for (const r of [[x1, y1, x2, y1 + 0.04], [x1, y2 - 0.04, x2, y2], [x1, y1, x1 + 0.04, y2], [x2 - 0.04, y1, x2, y2]]) l.caja('pintura', ...r, z0, z0 + 0.012, EQ);
    return;
  }
  l.caja('negro', x1 + 0.03, y1 + 0.03, x2 - 0.03, y2 - 0.03, z0, z0 + 0.10, EQ);
  l.caja('blanco', x1, y1, x2, y2, z0 + 0.10, 2.05, EQ);
  l.caja('negro', x2, (y1 + y2) / 2 - 0.005, x2 + 0.005, (y1 + y2) / 2 + 0.005, z0 + 0.14, 2.0, EQ);
  for (let z = 1.50; z < 1.90; z += 0.07) l.caja('negro', x2, y1 + 0.12, x2 + 0.005, (y1 + y2) / 2 - 0.10, z, z + 0.035, EQ);   // rejilla del clima
  l.caja('luzVerde', x2, y2 - 0.40, x2 + 0.008, y2 - 0.12, 1.30, 1.34, 'luces');
}
function patio(l) {
  const [x1, y1, x2, y2] = PATIO.r, z0 = -0.30, zb = -1.00, M = PATIO.media;
  l.caja('concreto', x1, y1, x2, y2, -0.45, z0);
  // Reja de lamas en tres lados; el frente queda libre, con bolardos, para abrir los transformadores
  for (const [a, b, c, d] of [[x1, y1, x1 + 0.05, y2], [x1, y1, x2, y1 + 0.05], [x1, y2 - 0.05, x2, y2]]) {
    for (let z = -0.05; z < 2.10; z += 0.16) l.caja('celosia', a, b, c, d, z, z + 0.11, 'fachada');
    const n = Math.round(Math.max(c - a, d - b) / 1.9);
    for (let i = 0; i <= n; i++) { const x = a + (c - a - 0.07) * i / n, y = b + (d - b - 0.07) * i / n; l.caja('marco', x, y, x + 0.07, y + 0.07, z0, 2.25, 'fachada'); }
  }
  for (let i = 0; i < 5; i++) l.cilindro('marco', x2 + 0.15, y1 + 0.8 + i * (y2 - y1 - 1.6) / 4, 0.06, z0, 0.60, 'fachada', null, 8);
  transformador(l, PATIO.t1); transformador(l, PATIO.t2);
  PATIO.baterias.forEach((r, i) => bateria(l, r, i < BATERIAS.instalados));
  pieza(l, { t: 'tablero', r: PATIO.tableroBat, cara: 'O' }, z0);
  { const [a, b, c, d] = PATIO.planta; for (const r of [[a, b, c, b + 0.05], [a, d - 0.05, c, d], [a, b, a + 0.05, d], [c - 0.05, b, c, d]]) l.caja('pintura', ...r, z0, z0 + 0.012, EQ); }
  // Medición, con puerta a la calle, y el registro en la banqueta
  { const [a, b, c, d] = PATIO.medicion; l.caja('concreto', a - 0.1, b - 0.1, c + 0.1, d + 0.1, -0.45, z0, EQ); tablero(l, [a, b, c, d], z0, 1.55, '-y'); }
  l.caja('concreto', M - 0.45, -2.45, M + 0.45, -1.55, -0.44, -0.40, EQ);
  // Media tensión: de la calle a la medición y, en anillo, a los dos transformadores
  rt(l, MED, [[M, -3.6, -1.45], [M, 14.10, -1.45], [PATIO.t1[2] - 0.12, 14.10, -1.45], [PATIO.t1[2] - 0.12, 14.10, z0]], R.media);
  rt(l, MED, [[M, 10.00, -1.45], [PATIO.t2[2] - 0.12, 10.00, -1.45], [PATIO.t2[2] - 0.12, 10.00, z0]], R.media);
  tb(l, MED, [M, 0.32, -1.45], [M, 0.32, z0], R.media);
  // Baja tensión: banco de ductos de cada transformador a su tablero general. Menos de 8 m.
  const [dx1, , dx2] = CUARTO_E.tgd, xd = (dx1 + dx2) / 2, xs = (CUARTO_E.tgs[0] + CUARTO_E.tgs[2]) / 2, xt = PATIO.t1[2] - 0.12;
  rt(l, ALIM, [[xt, PATIO.bt1, z0], [xt, PATIO.bt1, zb], [xd, PATIO.bt1, zb], [xd, PATIO.bt1, 0.10]], R.bt);
  rt(l, ALIM, [[xt, PATIO.bt2, z0], [xt, PATIO.bt2, zb], [-0.30, PATIO.bt2, zb], [-0.30, 11.60, zb], [xs, 11.60, zb], [xs, 11.60, 0.10]], R.bt);
  // Baterías: cada gabinete a su tablero, y el tablero al de servicios
  const [bx1, by1, bx2, by2] = PATIO.tableroBat, xb = (bx1 + bx2) / 2;
  for (const [a, b, c, d] of PATIO.baterias) rt(l, ALIM, [[(a + c) / 2, (b + d) / 2, z0], [(a + c) / 2, (b + d) / 2, -0.80], [c + 0.35, (b + d) / 2, -0.80], [c + 0.35, (by1 + by2) / 2, -0.80], [xb, (by1 + by2) / 2, -0.80], [xb, (by1 + by2) / 2, z0]], 0.03);
  rt(l, ALIM, [[xb, by1 + 0.15, z0], [xb, by1 + 0.15, zb], [xs, by1 + 0.15, zb], [xs, by1 + 0.15, 0.10]], 0.05);
  // Malla de tierras: un anillo bajo el patio, cuatro varillas y la unión con la barra del edificio
  const zt = -1.05;
  rt(l, TIE, [[x1, y1, zt], [x2, y1, zt], [x2, y2, zt], [x1, y2, zt], [x1, y1, zt]], R.tierra);
  for (const [x, y] of [[x1, y1], [x2, y1], [x2, y2], [x1, y2]]) tb(l, TIE, [x, y, zt], [x, y, -3.6], R.tierra * 1.3);
  rt(l, TIE, [[...D.tierra, 0], [...D.tierra, zt], [D.tierra[0], 11.95, zt], [x2, 11.95, zt]], R.tierra);
  for (const x of [0.60, mx(0.60)]) tb(l, TIE, [x, 12.60, -3.0], [x, 12.60, -3.6], R.tierra * 1.3);
}
function lobby(l, ctx) {
  const h = ctx.nv.h, [cx, cy] = D.charola, [ex, ey] = D.electroducto, [dx1, , dx2] = CUARTO_E.tgd, xd = (dx1 + dx2) / 2, sx = (CUARTO_E.tgs[0] + CUARTO_E.tgs[2]) / 2;
  for (const r of [[0.80, 12.64, 1.55, 12.69], [1.50, 12.69, 1.55, 13.59]]) l.caja('muroInt', ...r, 0, ctx.H);      // el tiro de basura cruza el cuarto encerrado en su propio muro
  pieza(l, { t: 'tablero', r: CUARTO_E.tgd, cara: 'S' }); pieza(l, { t: 'tablero', r: CUARTO_E.tgs, cara: 'O' });
  tablero(l, CUARTO_E.tsl, 1.05, 1.95, '-x');
  l.caja('cobre', 1.58, 13.56, 1.66, 13.585, 0.45, 0.95, EQ);                                                    // barra de tierras
  // Electroducto: nace arriba del tablero de departamentos y entra al ducto
  barra(l, xd - 0.09, ey - 0.07, xd + 0.09, ey + 0.07, 2.05, 2.64); barra(l, xd - 0.09, ey - 0.07, ex + 0.09, ey + 0.07, 2.50, 2.64); barra(l, ex - 0.09, ey - 0.07, ex + 0.09, ey + 0.07, 2.50, h);
  // Charola de servicios: del tablero de servicios al ducto, y de ahí a los sótanos y a la azotea
  barra(l, sx - 0.12, 12.27, sx + 0.12, 12.33, 2.05, 2.85); barra(l, sx - 0.12, 12.27, cx + 0.12, 12.33, 2.79, 2.85); barra(l, cx - 0.12, 12.27, cx + 0.12, cy + 0.03, 2.79, 2.85);
  rt(l, ALIM, [[1.20, 12.45, 2.05], [1.20, 12.45, 2.25], [1.90, 12.45, 2.25], [1.90, 13.20, 2.25], [1.90, 13.20, 2.05]], 0.03);   // enlace entre los dos tableros: abierto en operación normal
  patio(l);
}

// Montacoches: sus dos alimentadores cuelgan del techo del primer sótano hasta el tablero de control, junto a la plataforma
export function cablesMontacoches(l, H) {
  const [cx, cy] = D.charola, z = H - 0.20;
  for (const i of [0, 1]) { const x = cx + 0.03 + i * 0.05, xm = 10.62 + i * 0.05, ym = 5.35 + i * 0.30; rt(l, FZA, [[x, cy, H], [x, cy, z], [x, 12.30 - i * 0.05, z], [xm, 12.30 - i * 0.05, z], [xm, ym, z], [xm, ym, 1.95]], 0.02); }
  l.caja('equipo', 10.50, 5.20, 10.75, 5.80, 0.10, 1.95, EQ);
}

// ── Sótanos: un tablero por nivel y un tubo por cargador ─────────────────────
const CARGADORES = [[0.83, 17.90], [0.83, 20.40], [0.83, 22.90], [0.83, 6.70], [0.83, 4.20], [0.83, 1.70], [16.02, 17.00], [16.02, 7.35]];
function sotano(l, zc) {
  const [x1, y1, x2, y2] = D.sotano, xo = (x1 + x2) / 2, [cx, cy] = D.charola;
  tablero(l, D.sotano, 0.60, 1.95, '-x');
  rt(l, ALIM, [[cx - 0.08, cy, 2.30], [cx - 0.08, 13.30, 2.30], [xo, 13.30, 2.30], [xo, 13.30, 1.95]], 0.02);   // de la charola al tablero del nivel
  CARGADORES.forEach(([x, y], n) => {
    const xs = x1 + 0.02 + n * 0.014, ys = y1 + 0.05 + n * 0.03, o = [[xs, ys, 1.95], [xs, ys, zc]];
    const yl = n < 6 ? 12.62 - n * 0.03 : 12.44 - (n - 6) * 0.03, xl = n < 6 ? 1.82 + n * 0.03 : 11.00 + (n - 6) * 0.04;
    rt(l, FZA, [...o, [xs, yl, zc], [xl, yl, zc], [xl, y, zc], [x, y, zc], [x, y, 1.35]], R.f);
  });
  for (const x of [6.25, 10.60]) l.caja('equipo', x - 0.30, 23.85, x + 0.30, 24.38, zc - 0.55, zc - 0.05, EQ);   // extractores de aire, con sensor de monóxido
  peine(l, FZA, [[6.25, 24.10, zc - 0.30], [10.60, 24.10, zc - 0.30]], [xo + 0.04, y2 - 0.06, 1.95], zc - 0.06, zc, { d: 0.10 });
}

// ── Nivel de cisterna: del tablero de bombas a cada motor ────────────────────
function cuartoBombas(l, zc) {
  const [cx, cy] = D.charola, z = zc - 0.04;
  rt(l, ALIM, [[cx, cy, zc], [cx, 12.55, zc], [10.00, 12.55, zc], [10.00, 13.88, zc], [10.45, 13.88, zc], [10.45, 13.88, 2.05]], 0.03);                // llega al tablero de bombas
  rt(l, FZA, [[cx + 0.06, cy, zc], [cx + 0.06, 12.50, zc], [9.90, 12.50, zc], [9.90, 16.20, zc], [13.05, 16.20, zc], [13.05, 16.20, 1.60]], 0.022);   // bomba contra incendio: su propio alimentador
  tablero(l, [12.85, 16.05, 13.25, 16.35], 0.60, 1.60, '-y');
  // Del tablero de bombas al control del cuarto de bombas (variadores), y de ahí a cada motor
  rt(l, FZA, [[10.90, 13.88, 2.05], [10.90, 13.88, z], [10.90, 12.62, z], [6.10, 12.62, z], [6.10, 11.28, z], [6.10, 11.28, 2.05]], 0.022);
  rt(l, FZA, [[5.60, 11.28, 2.05], [5.60, 11.28, z], [5.60, 16.40, z], [5.60, 16.40, 1.60]], R.f);                                                     // equipo de presión
  rt(l, FZA, [[5.40, 11.28, 2.05], [5.40, 11.28, z], [5.40, 11.70, z], [2.85, 11.70, z], [2.85, 12.30, z], [2.85, 12.30, 1.25]], R.f);                 // cárcamo
  tablero(l, [2.76, 12.16, 2.94, 12.44], 0.85, 1.25, '+x');
  rt(l, FZA, [[5.50, 11.28, 2.05], [5.50, 11.28, z], [5.50, 11.76, z], [2.30, 11.76, z], [2.30, 14.30, z], [1.90, 14.30, z], [1.90, 14.30, 1.50]], R.tubo);   // filtro y suavizador
}

// ── Rooftop: site de red, tablero de terrazas, elevadores y albercas ─────────
function rooftop(l, zc, luces) {
  const [cx, cy] = D.charola, [rx1, ry1, rx2, ry2] = SITE.rack, zp = -0.55;
  l.caja('negro', rx1, ry1, rx2, ry2, 0, 2.0, EQ);                                                                // rack: enrutadores de las antenas, balanceador, fibra y respaldo
  for (let z = 0.35; z < 1.85; z += 0.18) { l.caja('pantalla', rx1 + 0.04, ry1 - 0.006, rx2 - 0.04, ry1, z, z + 0.12, EQ); l.caja('luzVerde', rx1 + 0.07, ry1 - 0.01, rx1 + 0.16, ry1 - 0.006, z + 0.05, z + 0.07, 'luces'); }
  rt(l, RED, [[...D.fibra, 2.0], [D.fibra[0], 13.20, 2.0], [rx2 - 0.1, 13.20, 2.0]], R.fibra);
  tablero(l, SITE.tablero, 0.90, 1.90, '-x');
  rt(l, ALIM, [[cx, cy, 2.10], [cx, 13.48, 2.10], [3.84, 13.48, 2.10], [3.84, 12.90, 2.10], [3.84, 12.90, 1.90]], 0.02);
  // Elevadores: el control va arriba de la última puerta de cada cubo
  for (const fy of [igual, my]) {
    const s = fy === igual ? 0 : 0.05, ya = fy(11.14);
    rt(l, FZA, [[cx + s, cy, zc], [cx + s, 12.45 + s, zc], [8.42 + s, 12.45 + s, zc], [8.42 + s, ya, zc]], 0.018);
    l.caja('equipo', 8.10, Math.min(ya, fy(11.20)) - 0.02, 8.74, Math.max(ya, fy(11.20)) + 0.02, 2.19, zc + 0.03, EQ);
  }
  // Albercas y cocinas de terraza: los tubos corren colgados en la cámara del podio, lejos de los cubos y de la escalera
  [[igual, igual], [mx, igual], [igual, my], [mx, my]].forEach(([fx, fy], i) => {
    const sur = fy === igual, yl = sur ? 11.75 + (i % 2) * 0.04 : 12.20 + (i % 2) * 0.04, xo = 3.80 + i * 0.02;
    if (ROOFTOP.conAlberca.includes('ABCD'[i])) rt(l, FZA, [[xo, 12.70, 0.90], [xo, 12.70, zp], [xo, yl, zp], [fx(7.35), yl, zp], [fx(7.35), fy(7.62), zp], [fx(7.35), fy(7.62), -0.68]], R.f);   // hasta la bomba, en la cámara
    const yk = fy(11.075) + (i % 2 ? 0.012 : -0.012), xk = 3.80 + i * 0.02;
    rt(l, CONT, [[xk, 12.55, 0.90], [xk, 12.55, zp + 0.05], [xk, yk, zp + 0.05], [fx(0.90), yk, zp + 0.05], [fx(0.90), fy(8.04), zp + 0.05], [fx(0.90), fy(8.04), 1.0]], R.tubo);
    tb(l, CONT, [fx(0.90), fy(9.70), zp + 0.05], [fx(0.90), fy(9.70), 1.0], R.tubo);
    rt(l, LUZ, [[fx(0.90), fy(8.04), zp + 0.05], [fx(0.90), fy(4.20), zp + 0.05], [fx(2.85), fy(4.20), zp + 0.05], [fx(2.85), fy(4.20), 0.30]], R.tubo);   // luz baja de la terraza
  });
  peine(l, LUZ, luces.map(([x, y]) => [x, y, 2.33]), [3.80, 12.75, 1.90], zc - 0.06, 2.33, { soloV: true, yV: 12.00 });   // corredor, bodegas y escalera
  wifi(l, 'rooftop', zc - 0.03, 2.34, [D.fibra[0], 13.20, 2.0]);
}

// ── Azotea: tablero, bombas de calor, antenas y pararrayos ───────────────────
function azotea(l) {
  const z = 0.12, [fx, fy] = D.fibra;
  pieza(l, { t: 'tablero', r: [2.30, 13.30, 3.30, 13.62], cara: 'S' });
  [7.40, 5.80, 4.20, 2.60].forEach((bx, i) => { const y0 = 13.56 - i * 0.05, xi = 1.76 + i * 0.03, yi = 8.53 + i * 0.03; rt(l, FZA, [[2.30, y0, z], [xi, y0, z], [xi, yi, z], [bx, yi, z], [bx, 8.90, z], [bx, 8.90, 0.40]], R.f); });   // bombas de calor
  [2.00, 3.60, 5.20].forEach((bx, i) => { const x0 = 3.05 + i * 0.05, y0 = 12.86 + i * 0.05; rt(l, FZA, [[x0, 13.32, 0.08], [x0, y0, 0.08], [bx + 0.85, y0, 0.08], [bx + 0.85, 12.28, 0.08], [bx + 0.85, 12.28, 0.40]], R.f); });   // calentadores de las albercas
  [2.75, 4.35, 5.95].forEach((tx, k) => { const sx = 2.36 + k * 0.04, yk = 14.00 - k * 0.04; rt(l, FZA, [[sx, 13.62, z], [sx, yk, z], [tx, yk, z], [tx, 14.66, z], [tx, 14.66, 0.45]], R.f); });        // resistencias de respaldo en los tanques
  // Antenas: mástil lastrado, sin perforar la losa
  for (const [x, y] of ANTENAS) {
    l.caja('concreto', x - 0.28, y - 0.28, x + 0.28, y + 0.28, 0, 0.12, EQ);
    l.cilindro('inox', x, y, 0.025, 0.12, 1.45, EQ, null, 8);
    const M = new THREE.Matrix4().makeTranslation(x, 1.50, y).multiply(new THREE.Matrix4().makeRotationX(0.42)).multiply(new THREE.Matrix4().makeTranslation(-x, -1.50, -y));
    l.caja('blanco', x - 0.30, y - 0.19, x + 0.30, y + 0.19, 1.48, 1.52, EQ, M);
    tb(l, RED, [x, y, 0.20], [x, y + 0.30, 0.20], R.dato);
  }
  const filas = [...new Set(ANTENAS.map(a => a[1]))], xs = ANTENAS.map(a => a[0]), xc = Math.min(...xs) - 0.7;
  for (const y of filas) tb(l, RED, [Math.max(...xs), y + 0.30, 0.20], [xc, y + 0.30, 0.20], 0.012);
  tb(l, RED, [xc, Math.min(...filas) + 0.30, 0.20], [xc, Math.max(...filas) + 0.30, 0.20], 0.014);
  rt(l, RED, [[xc, 11.55, 0.20], [fx, 11.55, 0.20], [fx, fy, 0.20], [fx, fy, 0]], R.fibra);
  // Pararrayos: anillo en el borde, seis puntas y dos bajadas escondidas tras la celosía de ladrillo
  const a = 0.64, b = 7.10, c = mx(0.64), d = my(7.10);
  rt(l, TIE, [[a, b, 0.05], [c, b, 0.05], [c, d, 0.05], [a, d, 0.05], [a, b, 0.05]], R.tierra);
  for (const [x, y] of [[a, b], [c, b], [c, d], [a, d], [P.cx, b], [P.cx, d]]) l.cilindro('inox', x, y, 0.012, 0.05, 1.60, EQ, null, 6);
  for (const x of [0.60, mx(0.60)]) rt(l, TIE, [[x < 1 ? a : c, 12.60, 0.05], [x, 12.60, 0.05], [x, 12.60, -0.30]], R.tierra);
  tb(l, TIE, [...D.tierra, 0], [...D.tierra, 0.30], R.tierra);
}

// ── Centro de cada nivel ─────────────────────────────────────────────────────
// `luces` son los puntos de luz del nivel y `cuartos` sus cuartos: con eso se tienden el alumbrado y los contactos comunes.
export function cablesCentro(l, tipo, ctx, luces = [], cuartos = [], muros = []) {
  if (tipo === 'cubierta') return azotea(l);
  const h = ctx.nv.h, H = ctx.H, techo = ctx.techo;
  const plafon = tipo === 'lobby' || tipo === 'amenidades', sot = tipo === 'estacionamiento' || tipo === 'cisterna';
  const zc = plafon ? h - E.losa - 0.013 : tipo === 'rooftop' ? 2.30 : H - 0.10;
  verticales(l, tipo, h, zc);
  armario(l, tipo, H);
  if (tipo === 'depto') return pisoDepto(l, ctx, luces);

  const tab = [D.tablero[0] + 0.06, D.tablero[1] + 0.20, 1.95];                 // de aquí sale lo común del nivel
  if (tipo === 'lobby') lobby(l, ctx);
  if (tipo === 'estacionamiento') sotano(l, zc);
  if (tipo === 'cisterna') cuartoBombas(l, zc);
  if (tipo === 'rooftop') return rooftop(l, zc, luces);
  if (tipo === 'amenidades' || tipo === 'parque') tablero(l, D.tablero, 1.05, 1.95, '+x');

  const o = tipo === 'lobby' ? [CUARTO_E.tsl[0] + 0.09, 12.40, 1.95] : tipo === 'estacionamiento' ? [D.sotano[0] + 0.05, D.sotano[3] - 0.06, 1.95] : tipo === 'cisterna' ? [10.30, 13.88, 2.05] : tab;
  if (tipo === 'parque') {                                                      // la luz del parque es baja: los tubos van bajo la duela
    peine(l, LUZ, luces.bajas, [tab[0], tab[1], 1.05], -0.05, techo);
    peine(l, LUZ, luces.altas.map(([x, y]) => [x, y, H - 0.03]), tab, H - 0.06, H - 0.03, { soloV: true });     // vestíbulo, aseo y escalera
    const pts = CONTACTOS.parque.flatMap(([x, y, z, t, enX]) => [[x, y], [mx(x), y], [x, my(y)], [mx(x), my(y)]].map(([a, b]) => [a, b, z, t, enX]));
    peine(l, CONT, pts, [tab[0], tab[1] + 0.05, 1.05], -0.05, techo, { d: 0.07 }); for (const p of pts) placa(l, p, techo);
    wifi(l, tipo, H + 0.02, H);
    return;
  }
  const zl = sot ? zc - 0.08 : zc - 0.025, alto = sot ? zc + 0.05 : techo;
  peine(l, LUZ, luces.map(([x, y]) => [x, y, alto]), o, zl, alto);
  if (CONTACTOS[tipo + 'Piso']) {                                               // mesas al centro: el tubo cruza bajo la losa, por el plafón de abajo, y sube en una caja de piso
    const pts = CONTACTOS[tipo + 'Piso']; peine(l, CONT, pts, [tab[0], tab[1] + 0.10, 1.05], -E.losa - 0.04, techo, { d: 0.12 }); for (const p of pts) placa(l, p, techo);
  }
  if (CONTACTOS[tipo + 'Red']) {                                                // la red de las mesas va por el mismo camino, en su propio tubo
    const pts = CONTACTOS[tipo + 'Red']; peine(l, RED, pts, [D.fibra[0], D.fibra[1], 0.30], -E.losa - 0.064, techo, { d: 0.17, r: R.dato }); for (const p of pts) placa(l, p, techo);
  }
  if (sot && CONTACTOS[tipo]) { peine(l, CONT, CONTACTOS[tipo], [o[0], o[1] - 0.04, o[2]], zl - 0.05, alto, { d: 0.07 }); for (const p of CONTACTOS[tipo]) placa(l, p, alto); }
  if (plafon) { const pts = [...contactos(cuartos, muros), ...(CONTACTOS[tipo] || [])]; peine(l, CONT, pts, [o[0], o[1] + 0.05, o[2]], zc, techo, { d: 0.07 }); for (const p of pts) placa(l, p, techo); }
  if (tipo !== 'cisterna') wifi(l, tipo, zl - (sot ? 0.03 : 0), alto);
}
