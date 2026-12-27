// ─────────────────────────────────────────────────────────────────────────────
//  CONSTRUIR · arma el edificio completo a partir de los datos
//  Cada nivel es un grupo. Dentro: el "centro" (losa, núcleo, lo que no se
//  espeja) y cuatro cuadrantes espejo (A, B, C, D).
// ─────────────────────────────────────────────────────────────────────────────
import * as THREE from 'three';
import { Lote, colocar } from './lote.js';
import { PIEZAS } from './piezas.js';
import { E, niveles } from '../datos/edificio.js';
import { DEPARTAMENTO, NUCLEO } from '../datos/departamento.js';
import { LOBBY, AMENIDADES, PARQUE, ROOFTOP, ESTACIONAMIENTO } from '../datos/niveles.js';

const PUERTA = 2.15;
const P = E.planta;
const DATOS = { lobby: LOBBY, amenidades: AMENIDADES, parque: PARQUE, rooftop: ROOFTOP, estacionamiento: ESTACIONAMIENTO };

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
    if (!d.sinDintel) l.caja('muroInt', ...d.r, PUERTA, H);
    for (const h of [d.hoja, d.hoja2]) if (h) l.caja('roble', ...h, 0.02, PUERTA - 0.03, 'muebles');
  }
}
// Losa rectangular con huecos rectangulares
function losa(l, rect, huecos, z0, z1, mat = 'losa') {
  const [X1, Y1, X2, Y2] = rect;
  const ys = [...new Set([Y1, Y2, ...huecos.flatMap(h => [h[1], h[3]])])].filter(y => y >= Y1 && y <= Y2).sort((a, b) => a - b);
  for (let i = 0; i < ys.length - 1; i++) {
    const ya = ys[i], yb = ys[i + 1], ym = (ya + yb) / 2;
    let x = X1;
    for (const h of huecos.filter(h => h[1] < ym && h[3] > ym).sort((a, b) => a[0] - b[0])) {
      if (h[0] > x) l.caja(mat, x, ya, h[0], yb, z0, z1);
      x = Math.max(x, h[2]);
    }
    if (x < X2) l.caja(mat, x, ya, X2, yb, z0, z1);
  }
}
// Ventanal de piso a techo con manguetes
function ventanal(l, a, b, y, H, alto = 2.75, modulo = 0.74) {
  l.caja('muro', a, y, b, y + 0.15, alto, H);
  l.caja('vidrio', a, y + 0.065, b, y + 0.085, 0.05, alto, 'fachada');
  l.caja('marco', a, y + 0.04, b, y + 0.11, 0, 0.05, 'fachada');
  l.caja('marco', a, y + 0.04, b, y + 0.11, alto - 0.05, alto, 'fachada');
  const n = Math.max(1, Math.round((b - a) / modulo));
  for (let i = 0; i <= n; i++) { const x = a + (b - a) * i / n; l.caja('marco', Math.max(a, x - 0.02), y + 0.04, Math.min(b, x + 0.02), y + 0.11, 0.05, alto - 0.05, 'fachada'); }
}
// Barandal de vidrio. Si (x1===x2) corre a lo largo de y.
function barandal(l, x1, y1, x2, y2, base = 0, alto = 1.08) {
  const alY = Math.abs(x2 - x1) < 1e-6;
  const g = 0.05;
  const r = alY ? [x1, y1, x1 + g, y2] : [x1, y1, x2, y1 + g];
  l.caja('barandal', alY ? r[0] + 0.015 : r[0], alY ? r[1] : r[1] + 0.015, alY ? r[0] + 0.035 : r[2], alY ? r[3] : r[1] + 0.035, base + 0.06, alto - 0.03, 'fachada');
  l.caja('marco', r[0], r[1], r[2], r[3], alto - 0.03, alto, 'fachada');
  l.caja('marco', r[0], r[1], r[2], r[3], base, base + 0.06, 'fachada');
  const largo = alY ? y2 - y1 : x2 - x1, n = Math.max(1, Math.round(largo / 1.5));
  for (let i = 0; i <= n; i++) {
    const t = (alY ? y1 : x1) + largo * i / n;
    if (alY) l.caja('marco', r[0], Math.max(y1, t - 0.02), r[2], Math.min(y2, t + 0.02), base, alto, 'fachada');
    else l.caja('marco', Math.max(x1, t - 0.02), r[1], Math.min(x2, t + 0.02), r[3], base, alto, 'fachada');
  }
}

// ── Envolvente de un cuadrante ───────────────────────────────────────────────
function envolvente(l, tipo, H) {
  if (tipo === 'estacionamiento' || tipo === 'cubierta') return;
  const zb = -E.losa, f = E.frente, vo = E.volado;
  const [ax1, ay1, ax2, ay2] = E.aleta, [mx1, mx2] = E.muroLateral;

  if (tipo === 'rooftop') {                       // pretil perimetral de vidrio
    l.caja('muro', mx1, vo, P.cx, vo + 0.15, 0, 0.30); l.caja('muro', mx1, vo, mx2, P.cy, 0, 0.30);
    barandal(l, mx1 + 0.05, vo + 0.05, P.cx, vo + 0.05, 0.30, 1.20);
    barandal(l, mx1 + 0.05, vo + 0.05, mx1 + 0.05, P.cy, 0.30, 1.20);
    return;
  }

  // Aleta de esquina (caja hueca, corre toda la altura)
  l.caja('aleta', ax1, ay1, ax2, ay1 + 0.10, zb, H); l.caja('aleta', ax1, ay1 + 0.10, ax1 + 0.10, ay2 - 0.10, zb, H);
  l.caja('aleta', ax1, ay2 - 0.10, ax2, ay2, zb, H);

  if (tipo === 'parque') {                        // abierto: pretil, barandal y machones
    l.caja('muro', mx1, vo, mx2, ay2, zb, H);
    l.caja('muro', mx1, ay2, mx2, 11.09, zb, 0.25);
    for (const [a, b] of [[5.60, 6.50], [9.90, 11.09]]) l.caja('muro', mx1, a, mx2, b, 0.25, H);
    barandal(l, mx1 + 0.05, ay2, mx1 + 0.05, 5.60, 0.25, 1.15); barandal(l, mx1 + 0.05, 6.50, mx1 + 0.05, 9.90, 0.25, 1.15);
    barandal(l, mx2, vo, P.cx, vo, 0, 1.10);
    l.caja('muro', 0.70, 11.09, 0.80, P.cy, zb, H);
    return;
  }

  // Muro lateral con sus ventanas
  const vent = tipo === 'depto' ? E.ventanasLaterales : [];
  let y = vo;
  for (const [v1, v2] of vent) {
    l.caja('muro', mx1, y, mx2, v1, zb, H);
    l.caja('muro', mx1, v1, mx2, v2, zb, E.antepecho); l.caja('muro', mx1, v1, mx2, v2, E.dintel, H);
    l.caja('vidrio', mx1 + 0.06, v1, mx1 + 0.08, v2, E.antepecho, E.dintel, 'fachada');
    for (const [a, b, z0, z1] of [[v1, v1 + 0.04, E.antepecho, E.dintel], [v2 - 0.04, v2, E.antepecho, E.dintel], [v1, v2, E.antepecho, E.antepecho + 0.04], [v1, v2, E.dintel - 0.04, E.dintel]])
      l.caja('marco', mx1 + 0.03, a, mx1 + 0.11, b, z0, z1, 'fachada');
    y = v2;
  }
  l.caja('muro', mx1, y, mx2, 11.09, zb, H);
  // Tramo remetido del núcleo, con ventana al centro
  l.caja('muro', 0.70, 11.09, 0.80, 12.04, zb, H);
  l.caja('muro', 0.70, 12.04, 0.80, P.cy, zb, 0.90); l.caja('muro', 0.70, 12.04, 0.80, P.cy, 2.30, H);
  l.caja('vidrio', 0.74, 12.04, 0.76, P.cy, 0.90, 2.30, 'fachada');

  // Paño de fachada
  if (tipo === 'lobby') {
    l.caja('muro', 4.39, f, 5.06, f + 0.15, 0, H);
    ventanal(l, mx2, 4.39, f, H, H - 0.45, 1.25); ventanal(l, 5.06, 8.35, f, H, H - 0.45, 1.10);
  } else {
    for (const [a, b] of [[mx2, 0.98], [3.95, 5.06], [8.02, 8.35]]) l.caja('muro', a, f, b, f + 0.15, 0, H);
    ventanal(l, 0.98, 3.95, f, H); ventanal(l, 5.06, 8.02, f, H);
    barandal(l, mx2, vo, 8.35, vo);
  }
}

// ── Escalera de un nivel (dos tramos y descanso) ─────────────────────────────
function escalera(l, h) {
  const { x0, x1, y0, y1 } = E.escalera, ym = (y0 + y1) / 2, t = 0.28;
  const n = 2 * Math.round(h / 0.176 / 2), m = n / 2, r = h / n, xL = x0 + m * t;
  for (let i = 0; i < m; i++) l.caja('concreto', x0 + i * t, y0, x0 + (i + 1) * t, ym - 0.04, (i + 1) * r - 0.17, (i + 1) * r);
  l.caja('concreto', xL, y0, x1, y1, m * r - 0.17, m * r);
  for (let j = 0; j < m; j++) l.caja('concreto', xL - (j + 1) * t, ym + 0.04, xL - j * t, y1, (m + j + 1) * r - 0.17, (m + j + 1) * r);
  l.caja('inox', x0, ym - 0.025, xL, ym + 0.025, m * r + 0.75, m * r + 0.80, 'muebles');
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
      } else caja('muroInt', [a, ya, b, yb], 0, H);
    }
    if (tipo !== 'depto') {                                                               // frente al vestíbulo
      caja('muroInt', [x1 - 0.10, yb, x1 + 0.40, yb + 0.15], 0, H); caja('muroInt', [x2 - 0.40, yb, x2 + 0.10, yb + 0.15], 0, H);
      caja('muroInt', [x1 + 0.40, yb, x2 - 0.40, yb + 0.15], PUERTA, H);
      caja('inox', [x1 + 0.40, yb + 0.05, x2 - 0.40, yb + 0.09], 0, PUERTA, 'muebles');
    }
    const cabina = (tipo === 'lobby' && k === 0) || (tipo === 'parque' && k === 1);
    if (cabina) {
      caja('inox', [x1 + 0.08, ya + 0.08, x2 - 0.08, yb - 0.08], 0, 0.05, 'muebles');
      caja('inox', [x1 + 0.08, ya + 0.08, x2 - 0.08, ya + 0.11], 0.05, 2.35, 'muebles');
      caja('inox', [x1 + 0.08, ya + 0.08, x2 - 0.08, yb - 0.08], 2.35, 2.40, 'muebles');
      caja('oro', [x1 + 0.3, ya + 0.11, x2 - 0.3, ya + 0.13], 0.95, 1.00, 'muebles');
    }
  });
}

// ── Centro de un nivel (lo que no se espeja) ─────────────────────────────────
function centro(l, tipo, ctx) {
  const { H, primero } = ctx, zl = -E.losa;
  const planta = [0.50, E.volado, 16.35, P.largo - E.volado + 0.09];
  const huecoEsc = [E.escalera.x0, E.escalera.y0 - 0.03, 16.08, E.escalera.y1 + 0.03];
  const huecos = primero ? [] : [...E.cubos, huecoEsc];

  if (tipo === 'cubierta') {
    l.caja('losa', 0.50, 6.95, 16.35, 2 * P.cy - 6.95, -0.16, 0);
    l.caja('marco', 0.44, 6.89, 16.41, 2 * P.cy - 6.89, -0.22, -0.16);
    return;
  }

  if (tipo === 'rooftop') {
    const albercas = CUADRANTES.map(q => q.f(ROOFTOP.alberca));
    losa(l, planta, huecos, -1.20, -1.00);
    losa(l, planta, [...huecos, ...albercas], -1.00, 0);
    for (const a of albercas) {
      l.caja('azulejo', a[0], a[1], a[2], a[3], -1.00, -0.97, 'pisos');
      l.caja('agua', a[0], a[1], a[2], a[3], -0.97, -0.10, 'agua');
    }
    for (const r of ROOFTOP.bodegas) { l.caja('muroInt', r[0], r[1], r[0] + 0.05, r[3], 0, H); l.caja('roble', r[0] + 0.05, r[1], r[2], r[1] + 0.04, 0, PUERTA, 'muebles'); }
    for (const [x, y] of [[0.52, 6.97], [16.08, 6.97], [0.52, 2 * P.cy - 7.22], [16.08, 2 * P.cy - 7.22]]) l.caja('marco', x, y, x + 0.25, y + 0.25, 0, H);
  } else {
    losa(l, planta, huecos, zl, 0, tipo === 'estacionamiento' ? 'concreto' : 'losa');
  }

  if (tipo !== 'rooftop') escalera(l, ctx.nv.h);
  cubos(l, tipo, H);

  if (tipo === 'depto') {
    for (const r of [[8.35, E.volado, 8.50, 9.24]]) { l.caja('muroInt', ...r, 0, H); l.caja('muroInt', ...espY(r), 0, H); }
    for (const r of [[0.50, 10.94, 5.80, 11.09], [6.70, 10.94, 10.15, 11.09], [11.05, 10.94, 16.35, 11.09]]) { l.caja('muroInt', ...r, 0, H); l.caja('muroInt', ...espY(r), 0, H); }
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
  }
  if (tipo === 'lobby') {                         // banqueta: escalinata, rampa y jardineras
    const t = E.terreno, bajar = new THREE.Matrix4().makeTranslation(0, t, 0);
    for (const x of D.exterior) {
      const [x1, y1, x2, y2] = x.r;
      if (x.t === 'escalinata') {
        l.caja('piedra', x1, y1 + 0.90, x2, y2, t, 0);
        l.caja('piedra', x1, y1 + 0.45, x2, y1 + 0.90, t, -0.15); l.caja('piedra', x1, y1, x2, y1 + 0.45, t, -0.30);
      } else if (x.t === 'rampa') {
        const n = 14, paso = (y2 - y1) / n;
        for (let i = 0; i < n; i++) l.caja('piedra', x1, y2 - (i + 1) * paso, x2, y2 - i * paso, t, t * (i + 0.5) / n);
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
function instanciar(g, partes, mats, q) {
  for (const p of partes) {
    const mat = mats[p.mat];
    if (!mat) { console.warn('Material desconocido:', p.mat); continue; }
    const poner = (material, tapa) => {
      const o = new THREE.Mesh(p.geometry, material);
      o.userData.capa = p.capa; o.userData.tapa = tapa; o.matrixAutoUpdate = false;
      if (q) {
        if (q.sx < 0) { o.scale.x = -1; o.position.x = 2 * P.cx; }
        if (q.sz < 0) { o.scale.z = -1; o.position.z = 2 * P.cy; }
        o.userData.cuadrante = q.id;
      }
      o.updateMatrix();
      if (tapa) o.visible = false;
      else { o.castShadow = !mat.transparent && p.capa !== 'pisos'; o.receiveShadow = !mat.transparent; if (mat.transparent) o.renderOrder = 2; }
      g.add(o);
    };
    poner(mat, false);
    if (!mat.transparent && p.capa === 'estructura') poner(mats._tapa, true);
  }
}

export function construir(mats) {
  const raiz = new THREE.Group();
  raiz.position.set(-P.cx, 0, -P.cy);
  const lista = niveles(E), cache = new Map();
  const partes = (clave, fn) => { if (!cache.has(clave)) { const l = new Lote(); fn(l); cache.set(clave, l.mallas()); } return cache.get(clave); };

  lista.forEach((nv, i) => {
    const g = new THREE.Group();
    g.position.y = nv.y0; g.userData.nivel = nv; nv.grupo = g; nv.indice = i;
    const ctx = { H: nv.h - (nv.tipo === 'parque' ? 1.20 : E.losa), nv, primero: i === 0 };   // el parque topa con el podio de albercas
    instanciar(g, partes(`centro:${nv.tipo}:${nv.h}:${i === 0}`, l => centro(l, nv.tipo, ctx)), mats, null);
    for (const q of CUADRANTES) {
      const variante = nv.tipo === 'depto' ? q.id : '';
      instanciar(g, partes(`cuad:${nv.tipo}:${nv.h}:${variante}`, l => cuadrante(l, nv.tipo, ctx, q.id)), mats, q);
    }
    raiz.add(g);
  });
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
