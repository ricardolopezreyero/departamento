// ─────────────────────────────────────────────────────────────────────────────
//  CONSTRUIR · arma el edificio completo a partir de los datos
//  Cada nivel es un grupo. Dentro: el "centro" (entrepiso, núcleo, lo que no se
//  espeja) y cuatro cuadrantes espejo (A, B, C, D), ya fundidos en pocas mallas.
// ─────────────────────────────────────────────────────────────────────────────
import * as THREE from 'three';
import { Lote, colocar } from './lote.js';
import { PIEZAS } from './piezas.js';
import { E, niveles } from '../datos/edificio.js';
import { DEPARTAMENTO, NUCLEO } from '../datos/departamento.js';
import { LOBBY, AMENIDADES, PARQUE, ROOFTOP, ESTACIONAMIENTO } from '../datos/niveles.js';

const PUERTA = 2.15;
const P = E.planta, F = E.fachada, PISO = E.piso;
const [MX1, MX2] = E.muroLateral;
const DATOS = { lobby: LOBBY, amenidades: AMENIDADES, parque: PARQUE, rooftop: ROOFTOP, estacionamiento: ESTACIONAMIENTO };
const CON_PLAFON = new Set(['lobby', 'amenidades', 'depto']);

// Crujías de la fachada (un cuadrante): dos vanos y las pilastras que los separan
const VANOS = [[MX2, F.eje - F.pila / 2], [F.eje + F.pila / 2, P.cx - F.medianera]];
const PILAS = [[F.eje - F.pila / 2, F.eje + F.pila / 2], [P.cx - F.medianera, P.cx]];

// Espejos de un rectángulo
const espX = ([x1, y1, x2, y2]) => [2 * P.cx - x2, y1, 2 * P.cx - x1, y2];
const espY = ([x1, y1, x2, y2]) => [x1, 2 * P.cy - y2, x2, 2 * P.cy - y1];
export const CUADRANTES = [
  { id: 'A', sx: 1, sz: 1, f: r => r },
  { id: 'B', sx: -1, sz: 1, f: espX },
  { id: 'C', sx: 1, sz: -1, f: espY },
  { id: 'D', sx: -1, sz: -1, f: r => espX(espY(r)) },
];

// ── Ayudas ───────────────────────────────────────────────────────────────────
function muebles(l, lista, ctx, M0) {
  for (const m of lista || []) {
    const f = PIEZAS[m.t];
    if (!f) { console.warn('Pieza desconocida:', m.t); continue; }
    const { M, L, D } = colocar(m);
    if (M0) M.premultiply(M0);
    f(l.pluma(M, 'muebles'), L, D, m, ctx);
  }
}
const muros = (l, lista, H, mat = 'muroInt') => { for (const [x1, y1, x2, y2] of lista || []) l.caja(mat, x1, y1, x2, y2, 0, H); };
function pisos(l, cuartos, general) {
  for (const c of cuartos || []) {
    if (c.piso === false) continue;
    const [x1, y1, x2, y2] = c.r;
    l.caja(c.piso || general || 'madera', x1, y1, x2, y2, 0, 0.012, 'pisos');
  }
}
function puertas(l, lista, H) {
  for (const d of lista || []) {
    const [x1, y1, x2, y2] = d.r, alX = (x2 - x1) > (y2 - y1);
    if (!d.sinDintel) {
      l.caja('muroInt', x1, y1, x2, y2, PUERTA, H);
      // marco de la puerta
      if (alX) { l.caja('roble', x1, y1 - 0.012, x1 + 0.035, y2 + 0.012, 0, PUERTA, 'muebles'); l.caja('roble', x2 - 0.035, y1 - 0.012, x2, y2 + 0.012, 0, PUERTA, 'muebles'); l.caja('roble', x1, y1 - 0.012, x2, y2 + 0.012, PUERTA - 0.035, PUERTA, 'muebles'); }
      else { l.caja('roble', x1 - 0.012, y1, x2 + 0.012, y1 + 0.035, 0, PUERTA, 'muebles'); l.caja('roble', x1 - 0.012, y2 - 0.035, x2 + 0.012, y2, 0, PUERTA, 'muebles'); l.caja('roble', x1 - 0.012, y1, x2 + 0.012, y2, PUERTA - 0.035, PUERTA, 'muebles'); }
    }
    for (const h of [d.hoja, d.hoja2]) if (h) l.caja('roble', ...h, 0.02, PUERTA - 0.04, 'muebles');
  }
}
// Losa rectangular con huecos rectangulares
function losa(l, rect, huecos, z0, z1, mat = 'losa', capa = 'estructura') {
  const [X1, Y1, X2, Y2] = rect;
  const ys = [...new Set([Y1, Y2, ...huecos.flatMap(h => [h[1], h[3]])])].filter(y => y >= Y1 && y <= Y2).sort((a, b) => a - b);
  for (let i = 0; i < ys.length - 1; i++) {
    const ya = ys[i], yb = ys[i + 1], ym = (ya + yb) / 2;
    let x = X1;
    for (const h of huecos.filter(h => h[1] < ym && h[3] > ym).sort((a, b) => a[0] - b[0])) {
      if (h[0] > x) l.caja(mat, x, ya, h[0], yb, z0, z1, capa);
      x = Math.max(x, h[2]);
    }
    if (x < X2) l.caja(mat, x, ya, X2, yb, z0, z1, capa);
  }
}
// Ventanal de piso a techo con cancelería de bronce
function ventanal(l, a, b, y, H, alto = 2.75, modulo = 0.74) {
  l.caja('muro', a, y, b, y + 0.15, alto, H);
  l.caja('vidrio', a, y + 0.065, b, y + 0.085, 0.05, alto, 'fachada');
  l.caja('marco', a, y + 0.035, b, y + 0.115, 0, 0.05, 'fachada');
  l.caja('marco', a, y + 0.035, b, y + 0.115, alto - 0.06, alto, 'fachada');
  const n = Math.max(1, Math.round((b - a) / modulo));
  for (let i = 0; i <= n; i++) { const x = a + (b - a) * i / n; l.caja('marco', Math.max(a, x - 0.022), y + 0.04, Math.min(b, x + 0.022), y + 0.11, 0.05, alto - 0.06, 'fachada'); }
}
// Barandal de barrotes de bronce. Si (x1===x2) corre a lo largo de y.
function barandal(l, x1, y1, x2, y2, base = 0.05, alto = 1.10, paso = 0.12) {
  const alY = Math.abs(x2 - x1) < 1e-6, g = 0.04, b = 0.016;
  const A = alY ? y1 : x1, B = alY ? y2 : x2;
  const caja = (a0, a1, t0, t1, z0, z1) => alY ? l.caja('marco', x1 + t0, a0, x1 + t1, a1, z0, z1, 'fachada') : l.caja('marco', a0, y1 + t0, a1, y1 + t1, z0, z1, 'fachada');
  caja(A, B, -0.005, g + 0.005, alto - 0.045, alto);                    // pasamanos
  caja(A, B, 0.008, g - 0.008, base + 0.07, base + 0.095);              // riel inferior
  const n = Math.max(1, Math.round((B - A) / paso));
  for (let i = 0; i <= n; i++) {
    const t = A + (B - A) * i / n, poste = i % 9 === 0 || i === n, w = poste ? 0.032 : b;
    caja(Math.max(A, t - w / 2), Math.min(B, t + w / 2), poste ? 0 : (g - b) / 2, poste ? g : (g + b) / 2, poste ? base : base + 0.095, alto - 0.045);
  }
}
// Arquería: un muro con vanos rematados en arco de medio punto.
//   eje 'x' corre a lo ancho y tiene de fondo d0–d1 en y; eje 'y', al revés.
//   `clave` = cuánto muro queda entre la clave del arco y zTop.
function arqueria(l, mat, eje, t0, t1, vanos, z0, zTop, clave, d0, d1, capa = 'estructura') {
  const s = new THREE.Shape();
  let abajo = false;
  s.moveTo(t0, zTop);
  vanos.forEach(([a, b], i) => {
    const r = (b - a) / 2, zs = Math.max(z0, zTop - clave - r);
    if (i === 0 && a - t0 > 1e-4) { s.lineTo(t0, z0); abajo = true; }
    if (abajo) s.lineTo(a, z0);
    s.lineTo(a, zs);
    s.absarc(a + r, zs, r, Math.PI, 0, true);
    if (t1 - b > 1e-4) { s.lineTo(b, z0); abajo = true; } else abajo = false;
  });
  if (abajo) s.lineTo(t1, z0);
  s.lineTo(t1, zTop);
  s.closePath();
  l.forma(mat, s, d0, d1, eje, capa);
}

// ── Envolvente de un cuadrante: fachada "Portales" ───────────────────────────
//  Base de dos niveles con arcos, cuerpo de logias entre pilastras de ladrillo,
//  remate con la arquería del parque y cornisa de cantera en cada entrepiso.
function envolvente(l, tipo, H) {
  if (tipo === 'estacionamiento') return;
  const zb = -E.losa, f = E.frente, vo = E.volado, t = E.terreno;
  const [ax1, ay1, ax2, ay2] = E.aleta;

  if (tipo === 'cubierta') {                      // pérgola de madera sobre la zona de estar del rooftop
    for (let y = 1.50; y < 6.90; y += 0.42) l.caja('nogal', 0.55, y, 5.25, y + 0.07, -0.20, -0.02);
    for (const x of [0.62, 5.08]) l.caja('nogal', x, 1.40, x + 0.10, 6.95, -0.34, -0.20);
    return;
  }

  // Cornisa de cantera a la altura del entrepiso (da la vuelta al torreón y sigue por el costado)
  const cornisa = (frente = true, z0 = -0.40, z1 = 0.05) => {
    if (frente) l.caja('cantera', MX1, vo - 0.05, P.cx, vo + 0.08, z0, z1);
    l.caja('cantera', ax1 - 0.04, ay1 - 0.05, ax2, ay2 + 0.04, z0, z1);
    l.caja('cantera', MX1 - 0.04, ay2, MX1, 11.09, z0, z1);
  };
  // Tramo remetido del núcleo: muro, ventana vertical y celosía de ladrillo por delante
  const nucleo = (ventana = true) => {
    l.caja('muro', 0.70, 11.09, 0.80, 12.04, zb, H);
    if (ventana) {
      l.caja('muro', 0.70, 12.04, 0.80, P.cy, zb, 0.90); l.caja('muro', 0.70, 12.04, 0.80, P.cy, 2.30, H);
      l.caja('vidrio', 0.74, 12.04, 0.76, P.cy, 0.90, 2.30, 'fachada');
    } else l.caja('muro', 0.70, 12.04, 0.80, P.cy, zb, H);
    l.caja('celosiaLadrillo', 0.535, 11.09, 0.585, P.cy, zb, H, 'fachada');
  };

  if (tipo === 'rooftop') {                       // remate: cornisa del podio, pretil y barandal
    l.caja('ladrillo', ax1, ay1, ax2, ay2, -1.20, 0);
    l.caja('cantera', MX1 - 0.08, vo - 0.09, P.cx, vo + 0.10, -1.26, 0.06);
    l.caja('cantera', MX1 - 0.08, ay2, MX1 + 0.02, P.cy, -1.26, 0.06);
    l.caja('cantera', ax1 - 0.07, ay1 - 0.09, ax2 + 0.02, ay2 + 0.07, -0.20, 0.12);     // tapa del torreón
    l.caja('cantera', MX1, vo, P.cx, vo + 0.16, 0.06, 0.34); l.caja('cantera', MX1, vo + 0.16, MX1 + 0.16, P.cy, 0.06, 0.34);
    barandal(l, MX1 + 0.16, vo + 0.06, P.cx, vo + 0.06, 0.32, 1.15);
    barandal(l, MX1 + 0.06, vo + 0.16, MX1 + 0.06, P.cy, 0.32, 1.15);
    return;
  }

  // Torreón de esquina: sube liso de la banqueta al remate
  l.caja('ladrillo', ax1, ay1, ax2, ay2, zb, H);

  if (tipo === 'parque') {                        // remate abierto: arquería en los cuatro lados
    cornisa();
    l.caja('ladrillo', MX1, vo, MX2, ay2, zb, H);
    l.caja('ladrillo', MX1, ay2, MX2, 11.09, zb, 0.02);
    const n = 4, pil = 0.30, w = (11.09 - ay2 - (n - 1) * pil) / n;
    const lado = Array.from({ length: n }, (_, i) => [ay2 + i * (w + pil), ay2 + i * (w + pil) + w]);
    arqueria(l, 'ladrillo', 'y', ay2, 11.09, lado, 0, H, 0.30, MX1, MX2);
    for (const [a, b] of lado) barandal(l, MX1 + 0.055, a, MX1 + 0.055, b, 0.0, 1.10);
    const frente = VANOS.flatMap(([a, b]) => { const m = (a + b) / 2; return [[a, m - 0.12], [m + 0.12, b]]; });
    arqueria(l, 'ladrillo', 'x', MX2, P.cx, frente, 0, H, 0.30, vo, vo + F.portal);
    for (const [a, b] of frente) barandal(l, a, vo + 0.20, b, vo + 0.20, 0.0, 1.10);
    nucleo(false);
    return;
  }

  // Muro lateral de ladrillo, con sus ventanas enmarcadas en cantera
  const vent = tipo === 'depto' ? E.ventanasLaterales : [];
  const an = E.antepecho, di = E.dintel;
  let y = vo;
  for (const [v1, v2] of vent) {
    l.caja('ladrillo', MX1, y, MX2, v1, zb, H);
    l.caja('ladrillo', MX1, v1, MX2, v2, zb, an); l.caja('ladrillo', MX1, v1, MX2, v2, di, H);
    l.caja('vidrio', MX1 + 0.06, v1, MX1 + 0.08, v2, an, di, 'fachada');
    for (const [a, b, z0, z1] of [[v1, v1 + 0.04, an, di], [v2 - 0.04, v2, an, di], [v1, v2, an, an + 0.04], [v1, v2, di - 0.04, di], [(v1 + v2) / 2 - 0.015, (v1 + v2) / 2 + 0.015, an, di]])
      l.caja('marco', MX1 + 0.03, a, MX1 + 0.11, b, z0, z1, 'fachada');
    l.caja('cantera', MX1 - 0.04, v1 - 0.09, MX1 + 0.03, v1, an - 0.10, di + 0.12);     // jambas
    l.caja('cantera', MX1 - 0.04, v2, MX1 + 0.03, v2 + 0.09, an - 0.10, di + 0.12);
    l.caja('cantera', MX1 - 0.04, v1, MX1 + 0.03, v2, di - 0.02, di + 0.12);            // dintel
    l.caja('cantera', MX1 - 0.07, v1 - 0.09, MX1 + 0.03, v2 + 0.09, an - 0.10, an + 0.015);  // repisón
    y = v2;
  }
  l.caja('ladrillo', MX1, y, MX2, 11.09, zb, H);
  nucleo(true);

  if (tipo === 'lobby') {                         // portal de doble altura: aquí van las pilastras; el arco cierra en amenidades
    for (const [x1, y1, x2, y2] of [[MX1, vo - 0.05, P.cx, vo + 0.08], [ax1 - 0.04, ay1 - 0.05, ax2, ay2 + 0.04], [MX1 - 0.04, ay2, MX1, 11.09]])
      l.caja('basalto', x1, y1, x2, y2, t - 0.10, y1 < 0.05 && x1 >= MX1 ? 0.03 : 0.95);                       // zócalo
    for (const [a, b] of PILAS) {
      l.caja('ladrillo', a, vo, b, vo + F.portal, 0, H);
      l.caja('basalto', a - 0.03, vo - 0.03, b + (b < P.cx ? 0.03 : 0), vo + F.portal + 0.03, 0, 0.55);
    }
    l.caja('muro', 4.39, f, 5.06, f + 0.15, 0, H);
    ventanal(l, MX2, 4.39, f, H, H - 0.45, 1.25); ventanal(l, 5.06, 8.35, f, H, H - 0.45, 1.10);
    return;
  }

  cornisa(tipo !== 'amenidades');
  for (const [a, b] of [[MX2, 0.98], [3.95, 5.06], [8.02, P.cx]]) l.caja('muro', a, f, b, f + 0.15, 0, H);
  ventanal(l, 0.98, 3.95, f, H); ventanal(l, 5.06, 8.02, f, H);

  if (tipo === 'amenidades') {                    // los arcos del portal y el canto del entrepiso
    arqueria(l, 'ladrillo', 'x', MX2, P.cx, VANOS, zb, H, F.clave, vo, vo + F.portal);
    l.caja('cantera', MX2, f - 0.05, P.cx, f, -0.56, 0.02);
    return;
  }

  // Departamentos: logias entre pilastras, barandal de barrotes y riel de las celosías
  for (const [a, b] of PILAS) l.caja('ladrillo', a, vo, b, f, 0, H);
  for (const [a, b] of VANOS) {
    barandal(l, a, vo + 0.025, b, vo + 0.025);
    l.caja('marco', a, vo + 0.085, b, vo + 0.155, 2.86, 2.92, 'fachada');
  }
}

// Celosías corredizas: cada piso las deja en un lugar distinto (como la gente las mueve)
function celosias(l, nv) {
  const vo = E.volado, ancho = 0.90, z0 = 0.07, z1 = 2.86;
  const dado = (a, b, c) => { let x = Math.imul(a + 1, 73856093) ^ Math.imul(b + 1, 19349663) ^ Math.imul(c + 1, 83492791); x = Math.imul(x ^ (x >>> 13), 1274126177); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
  CUADRANTES.forEach((q, qi) => VANOS.forEach(([a, b], vi) => {
    for (let k = 0; k < F.celosias[vi]; k++) {
      const x = a + 0.02 + dado(nv.piso, qi * 2 + vi, k) * (b - a - ancho - 0.04), yy = vo + 0.09 + k * 0.034;
      const [x1, y1, x2, y2] = q.f([x, yy, x + ancho, yy + 0.028]);
      l.caja('celosia', x1, y1, x1 + 0.04, y2, z0, z1, 'fachada'); l.caja('celosia', x2 - 0.04, y1, x2, y2, z0, z1, 'fachada');
      l.caja('celosia', x1, y1, x2, y2, z0, z0 + 0.06, 'fachada'); l.caja('celosia', x1, y1, x2, y2, z1 - 0.06, z1, 'fachada');
      for (let z = z0 + 0.12; z < z1 - 0.10; z += 0.11) l.caja('celosia', x1 + 0.04, y1 + 0.003, x2 - 0.04, y2 - 0.003, z, z + 0.045, 'fachada');
    }
  }));
}

// ── Escalera de un nivel (dos tramos y descanso) ─────────────────────────────
function escalera(l, h) {
  const { x0, x1, y0, y1 } = E.escalera, ym = (y0 + y1) / 2, t = 0.28;
  const n = 2 * Math.round(h / 0.176 / 2), m = n / 2, r = h / n, xL = x0 + m * t;
  for (let i = 0; i < m; i++) l.caja('concreto', x0 + i * t, y0, x0 + (i + 1) * t, ym - 0.04, (i + 1) * r - 0.17, (i + 1) * r);
  l.caja('concreto', xL, y0, x1, y1, m * r - 0.17, m * r);
  for (let j = 0; j < m; j++) l.caja('concreto', xL - (j + 1) * t, ym + 0.04, xL - j * t, y1, (m + j + 1) * r - 0.17, (m + j + 1) * r);
  l.caja('marco', x0, ym - 0.025, xL, ym + 0.025, m * r + 0.85, m * r + 0.90, 'muebles');
  for (let i = 0; i <= 4; i++) { const x = x0 + (xL - x0) * i / 4; l.caja('marco', x - 0.012, ym - 0.012, x + 0.012, ym + 0.012, Math.min(m * r, (i + 1) * m * r / 5), m * r + 0.85, 'muebles'); }
}

// ── Cubos de elevador ────────────────────────────────────────────────────────
function cubos(l, tipo, H) {
  E.cubos.forEach((c, k) => {
    const T = k === 0 ? (r => r) : espY;                 // el cubo sur es espejo del norte
    const [x1, , x2] = c, ya = E.cubos[0][1], yb = E.cubos[0][3];
    const caja = (mat, r, z0, z1, capa) => l.caja(mat, ...T(r), z0, z1, capa);
    caja('muroInt', [x1 - 0.10, ya - 0.10, x2 + 0.10, ya], 0, H);                       // fondo
    for (const [a, b] of [[x1 - 0.10, x1], [x2, x2 + 0.10]]) {                           // costados
      if (tipo === 'depto') {
        caja('muroInt', [a, ya, b, 9.62], 0, H); caja('muroInt', [a, 10.57, b, yb], 0, H);
        caja('muroInt', [a, 9.62, b, 10.57], PUERTA, H);
        caja('inox', [a + 0.03, 9.62, b - 0.03, 10.57], 0, PUERTA, 'muebles');             // puerta al lobby privado
        caja('marco', [a - 0.012, 9.58, b + 0.012, 9.62], 0, PUERTA + 0.04, 'muebles'); caja('marco', [a - 0.012, 10.57, b + 0.012, 10.61], 0, PUERTA + 0.04, 'muebles');
      } else caja('muroInt', [a, ya, b, yb], 0, H);
    }
    if (tipo !== 'depto') {                                                               // frente al vestíbulo
      caja('muroInt', [x1 - 0.10, yb, x1 + 0.40, yb + 0.15], 0, H); caja('muroInt', [x2 - 0.40, yb, x2 + 0.10, yb + 0.15], 0, H);
      caja('muroInt', [x1 + 0.40, yb, x2 - 0.40, yb + 0.15], PUERTA, H);
      caja('inox', [x1 + 0.40, yb + 0.05, x2 - 0.40, yb + 0.09], 0, PUERTA, 'muebles');
      caja('luz', [x1 + 0.75, yb + 0.15, x2 - 0.75, yb + 0.16], PUERTA + 0.10, PUERTA + 0.18, 'luces');
    }
    const cabina = (tipo === 'lobby' && k === 0) || (tipo === 'parque' && k === 1);
    if (cabina) {
      caja('inox', [x1 + 0.08, ya + 0.08, x2 - 0.08, yb - 0.08], 0, 0.05, 'muebles');
      caja('espejo', [x1 + 0.08, ya + 0.08, x2 - 0.08, ya + 0.11], 0.05, 2.35, 'muebles');
      caja('inox', [x1 + 0.08, ya + 0.08, x2 - 0.08, yb - 0.08], 2.35, 2.40, 'muebles');
      caja('oro', [x1 + 0.3, ya + 0.11, x2 - 0.3, ya + 0.13], 0.95, 1.00, 'muebles');
    }
  });
}

// Alberca: vaso de mosaico, agua, escalones y corona de cantera
function alberca(l, [x1, y1, x2, y2]) {
  l.caja('mosaico', x1, y1, x2, y2, -1.00, -0.97, 'pisos');
  for (const [a, b, c, d] of [[x1, y1, x1 + 0.03, y2], [x2 - 0.03, y1, x2, y2], [x1, y1, x2, y1 + 0.03], [x1, y2 - 0.03, x2, y2]]) l.caja('mosaico', a, b, c, d, -0.97, 0, 'pisos');
  for (let i = 0; i < 3; i++) l.caja('mosaico', x1 + 0.03, y2 - 0.03 - (i + 1) * 0.30, x1 + 1.10, y2 - 0.03 - i * 0.30, -0.97, -0.28 - i * 0.22, 'pisos');
  l.caja('agua', x1 + 0.03, y1 + 0.03, x2 - 0.03, y2 - 0.03, -0.97, -0.09, 'agua');
  for (const [a, b, c, d] of [[x1 - 0.20, y1 - 0.20, x2 + 0.20, y1], [x1 - 0.20, y2, x2 + 0.20, y2 + 0.20], [x1 - 0.20, y1, x1, y2], [x2, y1, x2 + 0.20, y2]]) l.caja('cantera', a, b, c, d, 0, 0.035, 'pisos');
}

// Luminarias empotradas en el plafón, una por cada ~3 m² de cuarto
function luminarias(l, rects, z, paso = 1.75) {
  for (const [x1, y1, x2, y2] of rects) {
    const nx = Math.max(1, Math.round((x2 - x1) / paso)), ny = Math.max(1, Math.round((y2 - y1) / paso));
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const x = x1 + (i + 0.5) * (x2 - x1) / nx, y = y1 + (j + 0.5) * (y2 - y1) / ny;
      l.caja('luz', x - 0.065, y - 0.065, x + 0.065, y + 0.065, z - 0.006, z + 0.002, 'luces');
    }
  }
}

// ── Centro de un nivel (lo que no se espeja) ─────────────────────────────────
function centro(l, tipo, ctx) {
  const { H, primero, abajo } = ctx, zl = -E.losa, vo = E.volado, f = E.frente;
  const lat = tipo === 'rooftop' ? MX1 : MX2;
  const y0 = tipo === 'amenidades' ? f : vo;       // en amenidades el portal es un vacío de doble altura
  const planta = [lat, y0, 2 * P.cx - lat, 2 * P.cy - y0];
  const huecoEsc = [E.escalera.x0, E.escalera.y0 - 0.03, 16.08, E.escalera.y1 + 0.03];
  const huecos = primero ? [] : [...E.cubos, huecoEsc];

  if (tipo === 'cubierta') {
    l.caja('losa', 0.50, 6.95, 16.35, 2 * P.cy - 6.95, -0.16, 0);
    l.caja('cantera', 0.42, 6.87, 16.43, 2 * P.cy - 6.87, -0.24, -0.16);
    return;
  }

  if (tipo === 'rooftop') {                        // podio de albercas, con plafón de madera hacia el parque
    const albercas = CUADRANTES.map(q => q.f(ROOFTOP.alberca));
    losa(l, planta, huecos, -1.20, -1.00);
    losa(l, planta, [...huecos, ...albercas], -1.00, 0);
    losa(l, [MX2, vo, 2 * P.cx - MX2, 2 * P.cy - vo], huecos, -1.23, -1.20, 'plafonMadera');
    for (const a of albercas) alberca(l, a);
    for (const r of ROOFTOP.bodegas) { l.caja('muroInt', r[0], r[1], r[0] + 0.05, r[3], 0, H); l.caja('roble', r[0] + 0.05, r[1], r[2], r[1] + 0.04, 0, PUERTA, 'muebles'); }
    for (const [x, y] of [[0.52, 6.97], [16.08, 6.97], [0.52, 2 * P.cy - 7.22], [16.08, 2 * P.cy - 7.22], [0.62, 1.42], [5.06, 1.42], [11.67, 1.42], [16.11, 1.42], [0.62, 2 * P.cy - 1.56], [5.06, 2 * P.cy - 1.56], [11.67, 2 * P.cy - 1.56], [16.11, 2 * P.cy - 1.56]])
      l.caja('marco', x, y, x + 0.14, y + 0.14, 0, H);
    for (const y of [vo - 0.12, 2 * P.cy - vo + 0.12]) l.disco('oro', P.cx, y, -0.62, 0.34, 0.06, 'v', 'fachada', null, 40);   // el sol: marca de la casa
  } else if (tipo === 'estacionamiento') {
    losa(l, [0.50, vo, 16.35, 2 * P.cy - vo], huecos, zl, 0, 'concreto');
  } else {                                         // entrepiso acústico: firme flotante, manta y losa
    losa(l, planta, huecos, -PISO.firme, 0, 'firme');
    losa(l, planta, huecos, -PISO.firme - PISO.manta, -PISO.firme, 'manta');
    losa(l, planta, huecos, zl, -PISO.firme - PISO.manta, 'losa');
  }

  // Plafón del nivel de abajo: cuelga de esta losa, con lana mineral encima y sus luminarias
  if (CON_PLAFON.has(abajo) && tipo !== 'rooftop') {
    const r = [MX2, f + 0.15, 2 * P.cx - MX2, 2 * P.cy - f - 0.15], z = zl - PISO.camara;
    losa(l, r, huecos, z - PISO.plafon, z, 'plafon');
    losa(l, r, huecos, z + 0.015, z + 0.10, 'lana');
    const cuartos = abajo === 'depto'
      ? [...CUADRANTES.flatMap(q => DEPARTAMENTO.cuartos.filter(c => c.id !== 'terraza').map(c => q.f(c.r))), ...NUCLEO.cuartos.map(c => c.r)]
      : DATOS[abajo].cuartos.map(c => c.r);
    luminarias(l, cuartos, z - PISO.plafon, abajo === 'depto' ? 1.75 : 2.3);
    if (tipo !== 'amenidades') {                   // plafón de madera de la logia (o del portal) de abajo
      for (const T of [r => r, espY]) l.caja('plafonMadera', ...T([MX2, vo + 0.08, 2 * P.cx - MX2, f]), zl - 0.03, zl);
      const xs = CUADRANTES.slice(0, 2).flatMap(q => VANOS.map(([a, b]) => q.f([(a + b) / 2 - 0.06, 0.50, (a + b) / 2 + 0.06, 0.62])));
      for (const x of xs) for (const T of [r => r, espY]) l.caja('luz', ...T(x), zl - 0.036, zl - 0.028, 'luces');
    }
  }

  if (tipo !== 'rooftop') escalera(l, ctx.nv.h);
  cubos(l, tipo, H);

  if (tipo === 'depto') {
    for (const r of [[8.35, f + 0.15, 8.50, 9.24]]) { l.caja('muroInt', ...r, 0, H); l.caja('muroInt', ...espY(r), 0, H); }
    for (const r of [[MX2, 10.94, 5.80, 11.09], [6.70, 10.94, 10.15, 11.09], [11.05, 10.94, 2 * P.cx - MX2, 11.09]]) { l.caja('muroInt', ...r, 0, H); l.caja('muroInt', ...espY(r), 0, H); }
    muros(l, NUCLEO.muros, H); pisos(l, NUCLEO.cuartos); muebles(l, NUCLEO.muebles, ctx);
    return;
  }

  const D = DATOS[tipo];
  muros(l, D.muros, H, tipo === 'estacionamiento' ? 'concreto' : 'muroInt');
  pisos(l, D.cuartos, D.pisoGeneral);
  muebles(l, D.muebles, ctx);

  if (tipo === 'estacionamiento') {               // muros de contención y cajones pintados
    for (const r of [[0.50, 0.09, 0.70, 24.60], [16.15, 0.09, 16.35, 24.60], [0.70, 0.09, 16.15, 0.29], [0.70, 24.40, 16.15, 24.60]]) l.caja('concreto', ...r, 0, H);
    for (const [x1, y1, x2, y2] of D.cajones) { l.caja('linea', x1, y1, x1 + 0.08, y2, 0.012, 0.02, 'pisos'); l.caja('linea', x2 - 0.08, y1, x2, y2, 0.012, 0.02, 'pisos'); }
    luminarias(l, [[1.2, 2.0, 15.6, 22.6]], H - 0.04, 3.4);
  }
  if (tipo === 'lobby') {                         // banqueta: escalinata, rampa y jardineras
    const t = E.terreno, bajar = new THREE.Matrix4().makeTranslation(0, t, 0);
    for (const x of D.exterior) {
      const [x1, y1, x2, y2] = x.r;
      if (x.t === 'escalinata') {
        l.caja('cantera', x1, y1 + 0.90, x2, y2, t, 0);
        l.caja('cantera', x1, y1 + 0.45, x2, y1 + 0.90, t, -0.15); l.caja('cantera', x1, y1, x2, y1 + 0.45, t, -0.30);
      } else if (x.t === 'rampa') {
        const n = 14, paso = (y2 - y1) / n;
        for (let i = 0; i < n; i++) l.caja('cantera', x1, y2 - (i + 1) * paso, x2, y2 - i * paso, t, t * (i + 0.5) / n);
        barandal(l, x1, y1, x1, y2, t * 0.5, 0.95); barandal(l, x2 - 0.05, y1, x2 - 0.05, y2, t * 0.5, 0.95);
      } else muebles(l, [{ ...x, cara: 'N' }], ctx, bajar);
    }
  }
}

// ── Un cuadrante de un nivel ─────────────────────────────────────────────────
function cuadrante(l, tipo, ctx, id) {
  envolvente(l, tipo, ctx.H);
  if (tipo === 'depto') {
    const D = DEPARTAMENTO;
    muros(l, D.muros, ctx.H); pisos(l, D.cuartos); puertas(l, D.puertas, ctx.H);
    muebles(l, [...D.muebles, ...D.variantes[id].muebles], ctx);
  } else if (tipo === 'parque') muebles(l, PARQUE.cuadrante, ctx);
  else if (tipo === 'rooftop') muebles(l, ROOFTOP.cuadrante, ctx);
}

// ── Mallas ───────────────────────────────────────────────────────────────────
export function instanciar(g, partes, mats) {
  for (const p of partes) {
    const mat = mats[p.mat];
    if (!mat) { console.warn('Material desconocido:', p.mat); continue; }
    const poner = (material, tapa) => {
      const o = new THREE.Mesh(p.geometry, material);
      o.userData.capa = p.capa; o.userData.tapa = tapa; o.matrixAutoUpdate = false;
      o.updateMatrix();
      if (tapa) o.visible = false;
      else {
        o.castShadow = !mat.transparent && p.capa !== 'pisos' && p.capa !== 'luces';
        o.receiveShadow = !mat.transparent && p.capa !== 'luces';
        if (mat.transparent) o.renderOrder = 2;
      }
      g.add(o);
    };
    poner(mat, false);
    if (!mat.transparent && p.capa === 'estructura') poner(mat.userData.tapa || mats._tapa, true);
  }
}

export function construir(mats) {
  const raiz = new THREE.Group();
  raiz.position.set(-P.cx, 0, -P.cy);
  const lista = niveles(E), cache = new Map(), lotes = new Map();
  const memo = (mapa, clave, fn) => { if (!mapa.has(clave)) mapa.set(clave, fn()); return mapa.get(clave); };

  lista.forEach((nv, i) => {
    const g = new THREE.Group();
    g.position.y = nv.y0; g.userData.nivel = nv; nv.grupo = g; nv.indice = i;
    const abajo = i > 0 ? lista[i - 1].tipo : null;
    const H = nv.h - (nv.tipo === 'parque' ? 1.20 : nv.tipo === 'rooftop' ? 0.34 : E.losa);   // el parque topa con el podio de albercas
    const ctx = { H, nv, primero: i === 0, abajo, techo: CON_PLAFON.has(nv.tipo) ? nv.h - E.losa - PISO.camara - PISO.plafon : H };

    // Un nivel = su centro + un cuadrante espejado cuatro veces, fundido en una malla por material
    const partes = memo(cache, `${nv.tipo}:${nv.h}:${i === 0}:${abajo}`, () => {
      const l = new Lote();
      centro(l, nv.tipo, ctx);
      for (const q of CUADRANTES) {
        const variante = nv.tipo === 'depto' ? q.id : '';
        const lq = memo(lotes, `${nv.tipo}:${nv.h}:${variante}`, () => { const x = new Lote(); cuadrante(x, nv.tipo, ctx, q.id); return x; });
        l.absorbe(lq, q.sx, q.sz, 2 * P.cx, 2 * P.cy);
      }
      return l.mallas();
    });
    instanciar(g, partes, mats);

    if (nv.tipo === 'depto') { const l = new Lote(); celosias(l, nv); instanciar(g, l.mallas(), mats); }
    raiz.add(g);
  });
  for (const l of lotes.values()) for (const lista of l.partes.values()) lista.forEach(x => x.dispose());
  return { raiz, niveles: lista };
}

// Cuartos de un nivel, ya desdoblados a los cuatro cuadrantes (para etiquetas y fichas)
export function cuartosDe(nv) {
  const out = [];
  if (nv.tipo === 'depto') {
    for (const q of CUADRANTES) for (const c of DEPARTAMENTO.cuartos) {
      const extra = c.id === 'hab1' ? DEPARTAMENTO.variantes[q.id].nombre : c.nota;
      out.push({ ...c, r: q.f(c.r), unidad: q.id, nota: extra });
    }
    out.push(...NUCLEO.cuartos);
  } else if (nv.tipo === 'rooftop') {
    for (const q of CUADRANTES) out.push({ ...ROOFTOP.cuartos[0], r: q.f(ROOFTOP.cuartos[0].r), unidad: q.id });
    out.push(...ROOFTOP.cuartos.slice(1));
  } else if (DATOS[nv.tipo]) out.push(...DATOS[nv.tipo].cuartos);
  return out;
}
