// ─────────────────────────────────────────────────────────────────────────────
//  CONSTRUIR · arma el edificio completo a partir de los datos
//  Cada nivel es un grupo. Dentro: el "centro" (entrepiso, núcleo, lo que no se
//  espeja) y cuatro cuadrantes espejo (A, B, C, D), ya fundidos en pocas mallas.
// ─────────────────────────────────────────────────────────────────────────────
import * as THREE from 'three';
import { Lote, colocar, galeria, HALO } from './lote.js';
import { PIEZAS } from './piezas.js';
import { FINAS } from './finas.js';
import { E, niveles } from '../datos/edificio.js';
import { DEPARTAMENTO, NUCLEO } from '../datos/departamento.js';
import { LOBBY, AMENIDADES, PARQUE, ROOFTOP, ESTACIONAMIENTO } from '../datos/niveles.js';
import { PISO as ACABADO, arranque, campo } from '../datos/acabados.js';
import { LUZ_DEPTO, LUZ_NUCLEO, LUZ_NIVEL, LUZ_ESTACIONAMIENTO, LUZ_CISTERNA, LUZ_PARQUE, LUZ_ROOFTOP } from '../datos/iluminacion.js';
import { ALBERCA, PERSONA, alturas } from '../datos/alberca.js';
import { ELEVADOR } from '../datos/elevador.js';
import { CISTERNA, CELDAS, AGUA, AZOTEA, FRENTE } from '../datos/instalaciones.js';
import { tubosCuadrante, tubosCentro, colectores, ventilas, riegoCabezal } from './tuberias.js';
import { cablesCuadrante, cablesCentro, cablesMontacoches, anotarPlacas } from './cables.js';

const PUERTA = 2.15;
const P = E.planta, F = E.fachada, PISO = E.piso;
const [MX1, MX2] = E.muroLateral;
const DATOS = { lobby: LOBBY, amenidades: AMENIDADES, parque: PARQUE, rooftop: ROOFTOP, estacionamiento: ESTACIONAMIENTO, cisterna: CISTERNA };
const CON_PLAFON = new Set(['lobby', 'amenidades', 'depto']);
const losaDe = tipo => (tipo === 'estacionamiento' ? E.losaSotano : E.losa);       // grueso de lo que hay bajo el piso de un nivel

// Crujías de la fachada (un cuadrante): dos vanos y las pilastras que los separan
const DELANTE = new Map();                                                                 // jardineras de la banqueta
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
  if (lista && lista.length) l.conDetalle(claveDe(lista, ctx.techo, ctx.H), x => acomodar(x, lista, ctx, M0));
}
const numeros = new WeakMap(); let folio = 0;
const claveDe = (o, ...n) => { if (!numeros.has(o)) numeros.set(o, ++folio); return [numeros.get(o), ...n.map(v => (v || 0).toFixed(2))].join(':'); };
function acomodar(l, lista, ctx, M0) {
  for (const m of lista) {
    const f = PIEZAS[m.t];
    if (!f) { console.warn('Pieza desconocida:', m.t); continue; }
    const { M, L, D } = colocar(m);
    if (M0) M.premultiply(M0);
    (l.fino && FINAS[m.t] || f)(l.pluma(M, 'muebles'), L, D, m, ctx, f);
  }
}
const muros = (l, lista, H, mat = 'muroInt') => { for (const [x1, y1, x2, y2] of lista || []) l.caja(mat, x1, y1, x2, y2, 0, H); };
// Pisos: la primera pieza va entera en la esquina que diga `desde`; con `cenefa`, el campo es de piezas enteras y el borde
// absorbe lo que sobra. `fijos` son los muebles que no se mueven: debajo de ellos no se pone madera (solo 10 cm bajo el zoclo).
const FIJOS = new Set(['closet', 'torre', 'alacena', 'cocina', 'isla']);
function pisos(l, cuartos, general, fijos = []) {
  for (const c of cuartos || []) {
    if (c.piso === false) continue;
    const mat = c.piso || general || 'madera', pieza = ACABADO[mat]?.pieza, r = c.r;
    const cruza = h => h[0] < r[2] && h[2] > r[0] && h[1] < r[3] && h[3] > r[1];
    const huecos = [...(c.huecos || []), ...(mat === 'madera' ? fijos.filter(m => FIJOS.has(m.t) && m.r).map(({ r: [a, b, d, e] }) => [a + 0.10, b + 0.10, d - 0.10, e - 0.10]) : [])].filter(cruza);
    if (c.cenefa) {
      const f = campo(r, pieza);
      losa(l, r, [f], 0, 0.012, 'cenefa', 'pisos'); losa(l, f, huecos, 0, 0.012, mat, 'pisos', [f[0], f[1], 0]);
    } else losa(l, r, huecos, 0, 0.012, mat, 'pisos', pieza ? [...(c.origen || arranque(r, pieza, c.desde)), 0] : null);
  }
}
function puertas(l, lista, H) {
  for (const d of lista || []) {
    const [x1, y1, x2, y2] = d.r, alX = (x2 - x1) > (y2 - y1);
    l.caja('roble', x1, y1, x2, y2, 0, 0.0125, 'pisos');                                              // umbral macizo: el piso no se corta en la puerta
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
function losa(l, rect, huecos, z0, z1, mat = 'losa', capa = 'estructura', origen = null) {
  const [X1, Y1, X2, Y2] = rect;
  const ys = [...new Set([Y1, Y2, ...huecos.flatMap(h => [h[1], h[3]])])].filter(y => y >= Y1 && y <= Y2).sort((a, b) => a - b);
  for (let i = 0; i < ys.length - 1; i++) {
    const ya = ys[i], yb = ys[i + 1], ym = (ya + yb) / 2;
    let x = X1;
    for (const h of huecos.filter(h => h[1] < ym && h[3] > ym).sort((a, b) => a[0] - b[0])) {
      if (h[0] > x) l.caja(mat, x, ya, h[0], yb, z0, z1, capa, null, origen);
      x = Math.max(x, h[2]);
    }
    if (x < X2) l.caja(mat, x, ya, X2, yb, z0, z1, capa, null, origen);
  }
}
// Ventanal de piso a techo con cancelería de bronce
function ventanal(l, a, b, y, H, alto = 2.75, modulo = 0.99) {          // tres hojas de 99 cm: con cuatro había un montante más y menos vista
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
  const pila = (a, b, z) => { if (b - a > 1e-4 && z - z0 > 1e-4) eje === 'x' ? l.caja(mat, a, d0, b, d1, z0, z, capa) : l.caja(mat, d0, a, d1, b, z0, z, capa); };
  const zs = vanos.map(([a, b]) => Math.max(z0, zTop - clave - (b - a) / 2)), base = Math.min(...zs);
  let t = t0;
  vanos.forEach(([a, b]) => { pila(t, a, base); t = b; }); pila(t, t1, base);      // cada pilastra se apareja sola, de esquina a esquina
  const s = new THREE.Shape(); s.moveTo(t0, zTop); s.lineTo(t0, base);
  vanos.forEach(([a, b], i) => { const r = (b - a) / 2; s.lineTo(a, base); s.lineTo(a, zs[i]); s.absarc(a + r, zs[i], r, Math.PI, 0, true); s.lineTo(b, base); if (mat === 'ladrillo') l.rosca(mat, eje, a + r, zs[i], r, d0, d1, capa); });
  s.lineTo(t1, base); s.lineTo(t1, zTop); s.closePath();
  l.forma(mat, s, d0, d1, eje, capa);
}

// ── Envolvente de un cuadrante: fachada "Portales" ───────────────────────────
//  Base de dos niveles con arcos, cuerpo de logias entre pilastras de ladrillo,
//  remate con la arquería del parque y cornisa de cantera en cada entrepiso.
function envolvente(l, tipo, H, agua) {
  if (tipo === 'estacionamiento' || tipo === 'cisterna') return;
  const zb = -E.losa, f = E.frente, vo = E.volado, t = E.terreno;
  const [ax1, ay1, ax2, ay2] = E.aleta;

  if (tipo === 'cubierta') {                      // pérgola de madera sobre la zona de estar del rooftop
    const { x: xp, y: yp } = ALBERCA.pergola;       // con alberca se recorta sobre la escalera: arriba de la orilla no cabe alguien de pie bajo la pérgola
    for (let y = 1.50; y < 6.90; y += 0.42) l.caja('pergola', 0.55, y, agua && y > yp ? xp + 0.05 : 5.25, y + 0.07, -0.20, -0.02);
    for (const [x, a, b] of agua ? [[0.62, 1.40, 6.95], [5.08, 1.40, yp + 0.12], [xp - 0.05, yp, 6.95]] : [[0.62, 1.40, 6.95], [5.08, 1.40, 6.95]]) l.caja('pergola', x, a, x + 0.10, b, -0.34, -0.20);
    if (agua) l.caja('pergola', 0.72, yp + 0.02, 5.08, yp + 0.12, -0.34, -0.20);          // travesaño: carga la viga corta sin poner un poste frente a la escalera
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
    for (let z = zb, i = Math.round(zb / 0.07); z < H - 0.01; z += 0.07, i++) {                   // ladrillo por ladrillo: uno sí, uno no, y la hilada de arriba tapa el hueco
      const largo = P.cy - 11.09, n = Math.round(largo / 0.40), m = largo / n;
      for (let k = 0; k <= n; k++) { const a = Math.max(11.09, 11.09 + (k + ((i % 2) + 2) % 2 * 0.5) * m - 0.12), b = Math.min(P.cy, 11.09 + (k + ((i % 2) + 2) % 2 * 0.5) * m + 0.12); if (b - a > 0.03) l.caja('ladrilloSuelto', 0.50, a, 0.62, b, z + 0.0005, Math.min(H, z + 0.0695), 'fachada'); }
    }
  };

  // Repisa técnica del costado, entre las dos ventanas: al centro el clima, tras una celosía y con puerta de registro;
  // a los lados, las jardineras de donde cuelgan las Julietas (las plantas las pone `cortinas`, distintas en cada piso)
  const repisa = (conClima) => {
    const K = E.costado, J = K.jardinera, x0 = MX1 - K.vuelo, [r1, r2] = K.repisa;
    const tramos = conClima ? [[r1, r2]] : K.jardineras.map(([a, b]) => [a - 0.05, b + 0.05]);
    for (const [a, b] of tramos) {
      l.caja('losa', x0 + 0.03, a, MX1 - 0.04, b, -0.18, 0);
      for (const r of [[x0 - 0.03, a - 0.03, x0 + 0.03, b + 0.03], [x0 + 0.03, a - 0.03, MX1 - 0.04, a], [x0 + 0.03, b, MX1 - 0.04, b + 0.03]]) l.caja('cantera', ...r, -0.22, 0.02);
    }
    for (const [a, b] of K.jardineras) {
      l.caja('cantera', x0 + 0.02, a, x0 + 0.02 + J.ancho, b, 0, J.alto);
      l.caja('tierra', x0 + 0.05, a + 0.03, x0 + J.ancho - 0.01, b - 0.03, J.alto, J.alto + 0.01);
      l.caja('marco', x0 + 0.02, a, x0 + 0.05, b, 1.07, 1.10, 'fachada');             // pasamanos: quien poda trabaja detrás de él
    }
    if (!conClima) return;
    for (const y of [r1 + 0.01, r2 - 0.04]) {                                         // barandal en los dos extremos
      l.caja('marco', x0 + 0.02, y, MX1 - 0.02, y + 0.03, 1.07, 1.10, 'fachada');
      for (let x = x0 + J.ancho + 0.06; x < MX1 - 0.05; x += 0.11) l.caja('marco', x, y + 0.008, x + 0.014, y + 0.022, 0, 1.07, 'fachada');
    }
    const [c1, c2] = K.climas, xl = x0 + 0.03;                                        // celosía frente al clima: lo tapa y lo deja respirar
    for (const y of [c1, (c1 + c2) / 2 - 0.02, c2 - 0.04]) l.caja('celosia', xl, y, xl + 0.04, y + 0.04, 0, 1.28, 'fachada');
    for (let z = 0.05; z < 1.24; z += 0.085) l.caja('celosia', xl + 0.006, c1 + 0.04, xl + 0.034, c2 - 0.04, z, z + 0.045, 'fachada');
  };

  if (tipo === 'rooftop') {                       // remate: cornisa del podio, pretil y barandal
    l.caja('ladrillo', ax1, ay1, ax2, ay2, -1.20, 0);
    l.caja('cantera', MX1 - 0.08, vo - 0.09, P.cx, vo + 0.10, -1.26, 0.06);
    l.caja('cantera', MX1 - 0.08, ay2, MX1 + 0.02, P.cy, -1.26, 0.06);
    l.caja('cantera', ax1 - 0.07, ay1 - 0.09, ax2 + 0.02, ay2 + 0.07, -0.20, 0.12);     // tapa del torreón
    l.caja('cantera', MX1, vo, P.cx, vo + 0.16, 0.06, 0.34); l.caja('cantera', MX1, vo + 0.16, MX1 + 0.16, P.cy, 0.06, 0.34);
    barandal(l, MX1 + 0.16, vo + 0.06, agua ? ALBERCA.vidrio.desde : P.cx, vo + 0.06, 0.32, 1.15);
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
    for (const [a, b] of frente) {
      barandal(l, a, vo + 0.20, b, vo + 0.20, 0.0, 1.10);
      l.caja('nogal', a + 0.04, vo + 0.17, b - 0.04, vo + 0.43, 1.10, 1.135, 'muebles');     // barra sobre el barandal: para el café, los codos o el teléfono
    }
    repisa(false);
    nucleo(false);
    return;
  }

  // Muro lateral de ladrillo, con sus ventanas enmarcadas en cantera
  const vent = tipo === 'depto' ? E.ventanasLaterales : [];
  const an = E.antepecho, di = E.dintel;
  const [p1, p2] = E.costado.puerta, hp = 2.05;
  const tramo = (a, b) => {                       // muro de ladrillo, con la puerta de registro a la repisa de los climas
    if (tipo !== 'depto' || a > p1 || b < p2) return l.caja('ladrillo', MX1, a, MX2, b, zb, H);
    l.caja('ladrillo', MX1, a, MX2, p1, zb, H); l.caja('ladrillo', MX1, p2, MX2, b, zb, H);
    l.caja('ladrillo', MX1, p1, MX2, p2, zb, 0); l.caja('ladrillo', MX1, p1, MX2, p2, hp, H);
    l.caja('marco', MX1 + 0.02, p1, MX1 + 0.06, p2, 0, hp, 'fachada');
    l.caja('blanco', MX2 - 0.035, p1, MX2 - 0.005, p2, 0, hp, 'muebles'); l.caja('marco', MX2 - 0.005, p2 - 0.10, MX2 + 0.03, p2 - 0.07, 0.98, 1.10, 'muebles');
  };
  let y = vo;
  for (const [v1, v2] of vent) {
    tramo(y, v1);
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
  if (tipo === 'depto') repisa(true);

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

// Julietas: de cada jardinera del costado cuelga una cortina hasta rozar la jardinera del piso de abajo, y ahí se poda.
// Cada piso crece distinto. Las guían cables de acero inoxidable; por uno de ellos baja el agua que sobra.
function cortinas(l, nv, hAbajo) {
  const K = E.costado, J = K.jardinera, x0 = MX1 - K.vuelo, xc = x0 - 0.02, top = J.alto, caida = hAbajo - 0.08;
  const VERDES = ['julieta', 'julieta', 'julieta2', 'julieta', 'julieta3', 'julieta2'];
  CUADRANTES.forEach((q, qi) => K.jardineras.forEach(([a, b], bi) => {
    const fx = x => q.sx > 0 ? x : 2 * P.cx - x, fy = y => q.sz > 0 ? y : 2 * P.cy - y, afuera = q.sx > 0 ? Math.PI : 0;
    let s = (Math.imul((nv.piso || 0) + 3, 73856093) ^ Math.imul(qi * 2 + bi + 1, 19349663)) >>> 0;
    const azar = () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const hojas = { julieta: [], julieta2: [], julieta3: [] };
    const hoja = (x, y, z, t, giro, vuelo) => hojas[VERDES[Math.floor(azar() * VERDES.length)]].push([fx(x), fy(y), z, t, giro, vuelo]);
    const n = Math.round((b - a) / 0.08);
    for (let i = 0; i < n * 2; i++)                                                    // la mata, sobre la tierra
      hoja(x0 + 0.05 + azar() * (J.ancho - 0.06), a + 0.03 + azar() * (b - a - 0.06), top + 0.03 + azar() * 0.10, 0.13 + azar() * 0.06, azar() * 6.283, 1.0 + azar() * 0.4);
    for (let i = 0; i < n; i++) {                                                      // las guías: casi todas ya llegaron abajo, unas pocas van a medio camino
      const y0 = a + 0.03 + (b - a - 0.06) * (i + azar() * 0.9) / n;
      const largo = caida * (azar() < 0.15 ? 0.30 + azar() * 0.45 : 0.86 + azar() * 0.14), prof = azar() * 0.07;
      for (let d = -0.10, k = 0; d < largo; d += 0.09 + azar() * 0.05, k++) {
        const t = (0.19 - 0.06 * Math.max(0, d) / largo) * (0.85 + azar() * 0.3), lado = (k % 2 ? 1 : -1) * (0.02 + azar() * 0.03);
        const x = d < 0 ? x0 + 0.04 : xc - 0.015 - prof - azar() * 0.03, z = d < 0 ? top + 0.07 : top - d;
        hoja(x, y0 + lado, z, t, afuera + (azar() - 0.5) * 1.1, 0.10 + azar() * 0.45);
      }
    }
    for (const k in hojas) l.hojas(k, hojas[k]);
    const nc = Math.max(2, Math.round((b - a) / K.cables));                            // cables de acero, del parque elevado hasta abajo
    for (let i = 0; i <= nc; i++) {
      const y = a + 0.04 + (b - a - 0.08) * i / nc;
      l.caja('inox', fx(xc) - 0.004, fy(y) - 0.004, fx(xc) + 0.004, fy(y) + 0.004, top - hAbajo, top, 'fachada');
    }
    const yk = a + 0.04 + (b - a - 0.08) * (nc >> 1) / nc + 0.013;                     // el sobrante baja amarrado al cable de en medio
    l.tubo('riego', [fx(xc), fy(yk), top - 0.10], [fx(xc), fy(yk), nv.piso === 1 ? E.terreno - nv.y0 + 0.15 : top - hAbajo + 0.04], 0.009);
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
  l.caja('luz', x0, ym - 0.012, xL, ym + 0.012, m * r + 0.838, m * r + 0.85, 'luces');           // LED bajo el pasamanos
  l.charco('haloCalido', (xL + x1) / 2, ym, m * r + 0.012, 1.1); l.charco('haloCalido', (x0 + xL) / 2, ym, m * r * 0.5, 1.4, 0.9);
  for (let i = 0; i <= 4; i++) { const x = x0 + (xL - x0) * i / 4; l.caja('marco', x - 0.012, ym - 0.012, x + 0.012, ym + 0.012, Math.min(m * r, (i + 1) * m * r / 5), m * r + 0.85, 'muebles'); }
}

// ── Cubos de elevador ────────────────────────────────────────────────────────
// Abren por los costados, como en los planos: el frente y el fondo son muro completo (ver datos/elevador.js)
function cubos(l, tipo, H, ctx) {
  const V = ELEVADOR, abre = V.abre_en[tipo] || '', [d0, d1] = V.puerta.y, alto = V.puerta.alto;
  E.cubos.forEach((c, k) => {
    const T = k === 0 ? (r => r) : espY;                 // el cubo sur es espejo del norte
    const [x1, , x2] = c, ya = E.cubos[0][1], yb = E.cubos[0][3], p0 = ya + d0, p1 = ya + d1;
    const caja = (mat, r, z0, z1, capa) => l.caja(mat, ...T(r), z0, z1, capa);
    const cabina = (tipo === 'lobby' && k === 0) || (tipo === 'parque' && k === 1);      // dónde está parado cada uno
    caja('muroInt', [x1 - 0.10, ya - 0.10, x2 + 0.10, ya], 0, H);                       // fondo
    if (tipo === 'cisterna') caja('muroInt', [x1 - 0.10, yb, x2 + 0.10, yb + 0.15], 0, H);
    for (const [lado, a, b, s] of [['O', x1 - 0.10, x1, -1], ['E', x2, x2 + 0.10, 1]]) {  // costados
      if (!abre.includes(lado)) { caja('muroInt', [a, ya, b, yb], 0, H); continue; }
      const abierta = cabina && k === 0;                                                  // el del lobby te recibe con la puerta abierta
      caja('muroInt', [a, ya, b, p0], 0, H); caja('muroInt', [a, p1, b, yb], 0, H); caja('muroInt', [a, p0, b, p1], alto, H);
      const xi = s < 0 ? b - 0.05 : a, hoja = (y0, y1, n) => caja('inox', [xi + n * 0.026, y0, xi + 0.022 + n * 0.026, y1], 0.01, alto, 'muebles');
      if (abierta) { hoja(p1 - 0.02, p1 + 0.30, 0); hoja(p1 - 0.05, p1 + 0.27, 1); } else { hoja(p0, (p0 + p1) / 2 + 0.02, 0); hoja((p0 + p1) / 2 - 0.02, p1, 1); }   // dos hojas que se recorren al mismo lado
      for (const [y0, y1] of [[p0 - 0.045, p0], [p1, p1 + 0.045]]) caja('marco', [a - 0.028, y0, b + 0.028, y1], 0, alto + 0.045, 'muebles');
      caja('marco', [a - 0.028, p0, b + 0.028, p1], alto, alto + 0.045, 'muebles'); caja('marco', [a, p0, b, p1], 0, 0.012, 'muebles');
      if (tipo !== 'depto') { const xo = s < 0 ? a : b; caja('luz', [Math.min(xo, xo + s * 0.012), p0 + 0.30, Math.max(xo, xo + s * 0.012), p1 - 0.30], alto + 0.09, alto + 0.12, 'luces'); }
    }
    if (cabina) {
      const q = V.cabina, r = T([x1 + q.x, ya + q.y, x1 + q.x + q.largo, ya + q.y + q.fondo]);
      muebles(l, [{ t: 'cabina', r, cara: k ? 'S' : 'N', abierta: k === 0 ? 'E' : '' }], ctx);
    }
  });
}

// Alberca de orilla alta (medidas y alturas en datos/alberca.js). Se dibuja en el cuadrante A y se espeja.
// El vaso no toca la losa de abajo: queda colgado de sus muros y por debajo se pasa a revisar.
function alberca(l) {
  const A = ALBERCA, Z = alturas, [x1, y1, x2, y2] = A.vaso, V = A.muro, m = A.mosaico, k = ROOFTOP.corona, O = [x1, y1, A.fondo];
  const zb = -E.podio.tapa - E.podio.camara, zl = A.fondo - m - A.losa, zc = Z.bajoCorona, xe = P.cx, tope = 6.96;    // del lado del vecino el vaso y su muro son el mismo
  const [rx1, ry1, rx2] = A.repisa, [bx1, by1, bx2, by2] = A.barra, D = 'duelaCeramica';
  // Vaso
  l.caja('losa', x1, y1, xe, y2, zl, zl + A.losa);
  for (const r of [[x1 - V, y1 - V, xe, y1], [x1 - V, y1, x1, y2], [x2, y1, xe, y2]]) l.caja('losa', ...r, zb, zc);
  for (const [a, b] of [[x1 - V, 7.10], [7.90, xe]]) l.caja('losa', a, y2, b, y2 + V, zb, zl);                         // paso de 80 cm para entrar debajo del vaso
  l.caja('losa', x1 - V, y2, xe, y2 + V, zl, zc); l.caja('losa', x1 - V, y2 + V, x2, tope, 0, zc);
  l.caja('mosaico', x1, y1, x2, y2, A.fondo - m, A.fondo, 'pisos', null, O);
  for (const r of [[x1, y1, x1 + m, y2], [x2 - m, y1, x2, y2], [x1 + m, y1, x2 - m, y1 + m], [x1 + m, y2 - m, x2 - m, y2]]) l.caja('mosaico', ...r, A.fondo, zc, 'pisos', null, O);
  // Banca y escalones, bajo el agua
  const b = A.banca, e = A.escalera, g = 0.004;
  l.caja('mosaico', x2 - m - b.ancho, y1 + m, x2 - m, b.hasta, A.fondo, Z.banca, 'pisos', null, O);
  for (let i = 0; i < e.dentro; i++) l.caja('mosaico', x1 + m + i * e.huellaDentro, b.hasta, x1 + m + (i + 1) * e.huellaDentro, y2 - m, A.fondo, Z.orilla - (i + 1) * Z.peralteDentro, 'pisos', null, O);
  l.caja('agua', x1 + m + g, y1 + m + g, x2 - m - g, y2 - m - g, A.fondo + g, Z.agua, 'agua');
  for (let y = y1 + 0.75; y < b.hasta - 0.4; y += 1.40) l.caja('luz', x1 + m, y - 0.09, x1 + m + 0.012, y + 0.09, 0.28, 0.40, 'luces');   // sumergidas, de espaldas a la terraza: no deslumbran
  for (const z of [Z.agua + 0.006, A.fondo + 0.012]) l.charco('haloAgua', (x1 + x2) / 2, (y1 + y2) / 2, z, (x2 - x1) / 2 - m, (y2 - y1) / 2 - m);
  // Orilla: corona, barra para los bancos y repisa ancha hacia la ciudad
  for (const r of [[x1 - k, A.repisa[3], x1, tope], [x1, y2, x2, tope], A.repisa, [bx1, by1, bx2, by2]]) l.caja('cantera', ...r, zc, Z.orilla, 'pisos');
  l.caja(D, rx1 + 0.03, ry1 + 0.05, rx2, y1 - V, 0.10, zc, 'pisos'); l.caja('negro', rx1 + 0.06, ry1 + 0.08, rx2, y1 - V, 0, 0.10, 'pisos');
  const xc = x1 - V, ye = e.r[1], yf = ye + (e.peraltes - 1) * e.huella;
  l.caja(D, xc - 0.015, y1 - V, xc, yf, 0.10, zc, 'pisos'); l.caja('negro', xc - 0.004, y1 - V, xc, ye, 0, 0.10, 'pisos');
  for (let i = 0; i <= A.bancos; i++) { const y = by1 + 0.04 + i * (by2 - by1 - 0.12) / A.bancos; l.caja('marco', bx1 + 0.03, y, bx2, y + 0.04, zc - 0.06, zc, 'muebles'); }
  l.caja('luz', xc - 0.027, by1, xc - 0.015, by2, zc - 0.03, zc - 0.015, 'luces'); l.charco('haloCalido', bx1 - 0.10, (by1 + by2) / 2, 0.012, 0.55, 1.7);
  l.tubo('inox', [xc - 0.13, by1 + 0.05, 0.20], [xc - 0.13, by2 - 0.05, 0.20], 0.018, 'muebles');                      // descansapiés
  for (let i = 0; i <= A.bancos; i++) { const y = by1 + 0.10 + i * (by2 - by1 - 0.20) / A.bancos; l.tubo('inox', [xc - 0.13, y, 0.20], [xc, y, 0.20], 0.010, 'muebles'); }
  for (let i = 0; i < A.bancos; i++) l.conDetalle('bancoBarra' + i, x => PIEZAS.bancoBarra(x.pluma(new THREE.Matrix4().makeTranslation(bx1 - 0.22, 0, by1 + (i + 0.5) * (by2 - by1) / A.bancos))));
  // Escalera de afuera, con puerta: la orilla alta es la reja de la alberca y solo se entra por aquí
  const [ex1, ey1, ex2, ey2] = e.r, n = e.peraltes - 1, yd = ey1 + n * e.huella;
  for (let i = 0; i <= n; i++) {
    const ya = ey1 + i * e.huella, yb = i < n ? ya + e.huella : ey2, z = (i + 1) * Z.peralte;
    l.caja('losa', ex1 + 0.012, ya, ex2, yb, z - 0.10, z - 0.02); l.caja('losa', ex1 + 0.012, ya, ex2, ya + 0.08, 0, z - 0.10);      // hueca: pesa menos y debajo se guarda lo de la alberca
    l.caja('exterior', ex1, ya - 0.012, ex2, yb, z - 0.02, z, 'pisos');
    l.caja(D, ex1, ya, ex1 + 0.012, yb, 0, z - 0.02, 'pisos');
    l.caja('luz', ex1 + 0.10, ya - 0.006, ex2 - 0.10, ya, z - 0.045, z - 0.032, 'luces');
  }
  const xb = ex1 + 0.03, sube = (y0, z0, y1b, z1b) => l.tubo('marco', [xb, y0, z0], [xb, y1b, z1b], 0.021, 'fachada');
  sube(ey1, Z.peralte + 0.90, yd, Z.orilla + 0.90);
  for (let i = 0; i < n; i++) for (const t of [0.07, 0.21]) l.caja('marco', xb - 0.008, ey1 + i * e.huella + t - 0.008, xb + 0.008, ey1 + i * e.huella + t + 0.008, (i + 1) * Z.peralte, Z.peralte + 0.90 + (i * e.huella + t) / e.huella * Z.peralte, 'fachada');
  barandal(l, ex1 + 0.01, yd, ex1 + 0.01, 6.87, Z.orilla, Z.orilla + 1.05); barandal(l, ex1 + 0.04, ey1 - 0.07, ex2 - 0.02, ey1 - 0.07, 0.06, 1.15);
  l.ruta('inox', [[x1 - 0.10, b.hasta, Z.orilla], [x1 - 0.10, b.hasta, Z.orilla + 0.88], [x1 + 0.25, b.hasta, Z.orilla + 0.88], [x1 + 1.45, b.hasta, Z.orilla], [x1 + 1.45, b.hasta, A.fondo]], 0.020, 'muebles');   // pasamanos de adentro
  // Cubierta térmica en su rodillo, al fondo: guarda el calor de la noche
  const yr = y2 + 0.12, zr = Z.orilla + 0.16;
  l.disco('blanco', (x1 + x2) / 2 + 0.06, yr, zr, 0.10, x2 - x1 - 0.34, 'u', 'muebles', null, 20);
  for (const x of [x1 + 0.16, x2 - 0.09]) l.caja('inox', x, yr - 0.03, x + 0.05, yr + 0.03, Z.orilla, zr + 0.03, 'muebles');
  // Vidrio hacia la ciudad: se mide desde la orilla, no desde el piso. Además corta el viento, que es lo que más enfría el agua
  const v = A.vidrio, yv = E.volado + 0.075, tr = Math.round((x2 - v.desde) / 1.35);
  for (let i = 0; i < tr; i++) { const w = (x2 - v.desde) / tr, a = v.desde + i * w; l.caja('barandal', a + 0.006, yv, a + w - 0.006, yv + 0.018, 0.36, v.alto, 'muebles'); }
  l.caja('marco', v.desde, yv - 0.02, x2, yv + 0.038, 0.33, 0.42, 'fachada'); l.caja('marco', v.desde, yv - 0.008, x2, yv + 0.026, v.alto, v.alto + 0.025, 'fachada');
  l.caja('muroInt', A.subida[0] - 0.07, A.subida[2] - 0.08, 8.35, 8.23, 0, E.hRooftop - 0.34);                          // en el baño: caja de los tubos que suben al calentador
}

// Gente de la estatura de diseño, para comprobar alturas a simple vista (capa «personas», apagada de inicio)
function gente(l) {
  const T = PERSONA.talla / 1.70, Z = alturas, [x1, , x2] = ALBERCA.vaso;
  const persona = (x, y, z0, rumbo, pose, mat) => {                 // rumbo: hacia dónde mira, en grados (0 = +x, 90 = +y)
    const M = new THREE.Matrix4().makeTranslation(x, z0, y).multiply(new THREE.Matrix4().makeRotationY(-rumbo * Math.PI / 180)).multiply(new THREE.Matrix4().makeScale(T, T, T));
    const t = (a, b, r) => { l.tubo(mat, a, b, r, 'personas', M, 10); l.esfera(mat, ...b, r * 1.02, 'personas', M); }, s = pose === 'pie' || pose === 'codos', c = s ? 0.90 : 0.08;
    l.esfera(mat, 0, 0, c + 0.68, 0.098, 'personas', M, [1.05, 1.22, 0.86], 2); t([0, 0, c + 0.62], [0, 0, c + 0.48], 0.050);
    l.cilindro(mat, 0, 0, 0.125, c - 0.04, c + 0.46, 'personas', M, 14, 0.150); l.esfera(mat, 0, 0, c + 0.45, 0.150, 'personas', M, [1, 0.45, 1.25], 1);
    for (const d of [-1, 1]) {
      const h = [0, d * 0.185, c + 0.44];
      if (pose === 'pie') { const q = [0.02, d * 0.22, c + 0.16]; t(h, q, 0.042); t(q, [0.12, d * 0.20, c - 0.08], 0.036); }
      else { const q = [0.16, d * 0.24, c + 0.24]; t(h, q, 0.042); t(q, [0.38, d * 0.12, c + (pose === 'sofa' ? 0.10 : 0.26)], 0.036); }
      if (s) { t([0, d * 0.09, 0.88], [0.01, d * 0.10, 0.46], 0.068); t([0.01, d * 0.10, 0.46], [0, d * 0.10, 0.05], 0.050); t([-0.03, d * 0.10, 0.045], [0.16, d * 0.11, 0.04], 0.038); }
      else { t([0, d * 0.09, 0.07], [0.44, d * 0.11, 0.05], 0.070); t([0.44, d * 0.11, 0.05], [0.46, d * 0.11, -0.38], 0.050); }
    }
  };
  const fuera = 'blanco', dentro = 'telaTerra';
  persona(x1 + 0.55, 3.55, Z.fondo, 180, 'codos', dentro); persona(x1 + 1.30, 2.35, Z.fondo, 165, 'pie', dentro);
  persona(x2 - 0.25, 3.10, Z.banca, 180, 'sentado', dentro); persona(x2 - 0.25, 4.40, Z.banca, 195, 'sentado', dentro);
  persona(ALBERCA.barra[0] - 0.22, 2.65, 0.70, 0, 'sentado', fuera);
  persona(3.95, 3.45, 0, 8, 'pie', fuera); persona(2.95, 4.05, 0, 0, 'pie', fuera);
  persona(1.10, 5.10, 0.45, 0, 'sofa', fuera);
}

// ── Iluminación ──────────────────────────────────────────────────────────────
// Cada lámpara tiene dos mitades: el APARATO (va en el plafón, que cuelga del nivel de arriba)
// y la LUZ QUE CAE sobre piso y muros (va en su propio nivel, para verla al abrir ese piso).
const idem = p => p;
const mapear = f => ([x, y]) => { const r = f([x, y, x, y]); return [r[0], r[1]]; };
const LUZ = k => k === 'neutro' ? 'luzNeutra' : 'luz', HALO_DE = k => k === 'neutro' ? 'haloNeutro' : 'haloCalido';

function aparatos(l, plan, z, T = idem) {
  for (const f of plan) {
    if (f.t === 'foco') for (const p of f.p) { const [x, y] = T(p); l.caja(LUZ(f.k), x - 0.05, y - 0.05, x + 0.05, y + 0.05, z - 0.008, z + 0.002, 'luces'); }
    else if (f.t === 'riel' || f.t === 'cortinero') {
      const [x1, y1] = T(f.a), [x2, y2] = T(f.b), g = f.t === 'riel' ? 0.03 : 0.018;
      l.caja(LUZ(f.k), Math.min(x1, x2) - g, Math.min(y1, y2) - g, Math.max(x1, x2) + g, Math.max(y1, y2) + g, z - 0.008, z + 0.002, 'luces');
    }
  }
}
function caida(l, plan, techo, T = idem) {
  for (const f of plan) {
    const h = HALO_DE(f.k);
    if (f.t === 'foco') for (const p of f.p) { const [x, y] = T(p); l.charco(h, x, y, 0.036, f.r || 1.05); }
    else if (f.t === 'riel') {
      const [x1, y1] = T(f.a), [x2, y2] = T(f.b);
      l.charco(h, (x1 + x2) / 2, (y1 + y2) / 2, 0.036, Math.abs(x2 - x1) / 2 + 1.5, Math.abs(y2 - y1) / 2 + 1.5);
    } else if (f.t === 'cortinero') l.banio(h, T(f.a), T(f.b), techo - 0.01, 0.35);
    else if (f.t === 'cortesia') for (const p of f.p) {
      const [x, y] = T(p);
      l.caja('luz', x - 0.05, y - 0.05, x + 0.05, y + 0.05, 0.27, 0.32, 'luces'); l.charco(h, x, y, 0.036, 0.75);
    }
  }
}
// Retícula de focos de un nivel común, cuarto por cuarto
const planes = new Map();
function planDe(tipo) {
  if (planes.has(tipo)) return planes.get(tipo);
  const R = LUZ_NIVEL[tipo], plan = [...R.extra];
  for (const c of DATOS[tipo].cuartos) {
    if (R.sin.includes(c.id)) continue;
    const [x1, y1, x2, y2] = c.r, nx = Math.max(1, Math.round((x2 - x1) / R.paso)), ny = Math.max(1, Math.round((y2 - y1) / R.paso)), p = [];
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) p.push([x1 + (i + 0.5) * (x2 - x1) / nx, y1 + (j + 0.5) * (y2 - y1) / ny]);
    plan.push({ t: 'foco', p, k: R.neutro.includes(c.id) ? 'neutro' : 'calido', r: R.paso * 0.62 });
  }
  planes.set(tipo, plan);
  return plan;
}
// Puntos de luz de un plan (para tender su tubo): cada foco, y el arranque de cada riel o foseado
const puntosLuz = plan => plan.flatMap(f => (f.t === 'foco' || f.t === 'cortesia' ? f.p : f.a ? [f.a] : []));
const balizas = () => CUADRANTES.flatMap(q => PARQUE.cuadrante.filter(m => m.t === 'baliza').map(m => { const r = q.f([...m.c, ...m.c]); return [r[0], r[1], 0.30]; }));
// Logia: tres empotrados por vano en el plafón de madera y una tira de LED bajo el pasamanos
const focosLogia = () => VANOS.flatMap(([a, b]) => [1, 3, 5].map(i => [a + (b - a) * i / 6, 0.56]));

// Fachada de noche: la luz sube rasante por el ladrillo desde el zócalo, y el núcleo se vuelve linterna
function fachadaLuz(l, tipo, H, agua) {
  if (tipo === 'estacionamiento' || tipo === 'cisterna' || tipo === 'cubierta') return;
  const vo = E.volado, [ax1, ay1, ax2, ay2] = E.aleta, zb = -E.losa;
  if (tipo !== 'rooftop') l.lamina('haloFachada', [0.515, 11.0, zb], [0, P.cy - 11.0, 0], [0, 0, H - zb], HALO.charco, 'halos');   // celosía del núcleo, encendida por dentro
  if (tipo === 'lobby') {
    const z0 = 0.95, z1 = H + 1.6;
    for (const [a, b] of PILAS) {                                         // pilastras del portal
      l.caja('luz', (a + b) / 2 - 0.06, vo - 0.20, (a + b) / 2 + 0.06, vo - 0.08, 0.0, 0.035, 'luces');
      l.banio('haloFachada', [a - 0.25, vo - 0.04], [b + (b < P.cx ? 0.25 : 0), vo - 0.04], 0.55, z1);
    }
    l.banio('haloFachada', [ax1 - 0.15, ay1 - 0.06], [ax2 + 0.10, ay1 - 0.06], z0, z1 + 1.5);            // torreón de esquina, por el frente
    for (let i = 0; i < 2; i++) l.banio('haloFachada', [ax1 - 0.05, ay1 + i * 1.55], [ax1 - 0.05, ay1 + (i + 1) * 1.55], z0, z1 + 1.5);   // y por el costado
    for (let y = ay2 + 0.3; y < 10.6; y += 2.6) {                         // muro lateral: un proyector cada 2.6 m
      l.caja('luz', MX1 - 0.22, y + 0.94, MX1 - 0.10, y + 1.06, E.terreno + 0.15, E.terreno + 0.19, 'luces');
      l.banio('haloFachada', [MX1 - 0.05, y], [MX1 - 0.05, y + 2.0], z0, z1);
    }
  }
  if (tipo === 'depto' || tipo === 'amenidades' || tipo === 'parque') {   // torreones: cada cornisa esconde una línea de LED que sube rasante por el ladrillo
    l.caja('luz', ax1 - 0.035, ay1 + 0.10, ax1 - 0.02, ay2 - 0.10, 0.05, 0.062, 'luces');
    l.banio('haloFachada', [ax1 - 0.05, ay1 - 0.02], [ax1 - 0.05, ay2 + 0.02], 0.06, H + 0.4);
    l.banio('haloFachada', [ax1 - 0.10, ay1 - 0.06], [ax2 + 0.10, ay1 - 0.06], 0.06, H + 0.4);
  }
  if (tipo === 'depto') {                                                 // logias
    caida(l, [{ t: 'foco', p: focosLogia(), r: 0.95 }], H);
    for (const [a, b] of VANOS) {
      l.caja('luz', a + 0.03, vo + 0.018, b - 0.03, vo + 0.034, 1.075, 1.088, 'luces');
      l.charco('haloCalido', (a + b) / 2, vo + 0.30, 0.04, (b - a) / 2, 0.42);
    }
  }
  if (tipo === 'parque') {                                                // arquería del remate: luz rasante por dentro de cada arco
    for (const [a, b] of VANOS) l.banio('haloFachada', [a, vo + F.portal + 0.02], [b, vo + F.portal + 0.02], H - 0.35, 0.6);
    l.charco('haloCalle', 4.4, 5.6, 0.036, 4.4, 5.6);
  }
  if (tipo === 'rooftop') {                                               // pérgola con líneas de LED y luz de piso
    l.charco('haloCalido', 2.85, 4.2, 0.036, 3.4, 3.8);                  // el piso es claro: con la mitad de luz se ve igual
    for (const [x, b] of [[0.67, 6.90], [5.13, agua ? ALBERCA.pergola.y : 6.90]]) l.caja('luz', x - 0.012, 1.45, x + 0.012, b, H - 0.012, H - 0.002, 'luces');
    for (const x of [1.75, 2.85, 3.95]) for (let y = 1.7; y < 6.8; y += 0.62) { l.esfera('luz', x, y, H - 0.085, 0.032, 'luces'); l.cilindro('negro', x, y, 0.014, H - 0.055, H - 0.01, 'muebles', null, 10); }   // guirnalda de focos bajo la pérgola
    l.caja('luz', MX1 + 0.17, vo + 0.17, P.cx, vo + 0.185, 0.07, 0.085, 'luces'); l.caja('luz', MX1 + 0.17, vo + 0.17, MX1 + 0.185, P.cy, 0.07, 0.085, 'luces');   // tira al pie del pretil
  }
}

// ── Cisterna y cuarto de bombas: media planta, bajo el último estacionamiento ──
function cisterna(l, ctx) {
  const { H } = ctx, zl = -E.losa, D = CISTERNA;
  const foso = [E.cubos[0][0] - 0.10, E.cubos[0][1] - 0.10, E.cubos[0][2] + 0.10, FRENTE];          // el elevador del frente baja por su propio foso
  l.caja('concreto', 0.50, FRENTE, 16.35, 24.60, zl, 0); l.caja('concreto', ...foso, zl, 0);
  losa(l, [0.50, E.volado, 16.35, FRENTE], [foso], zl - 0.60, H, 'tierra');                          // la otra mitad no se excava
  const g = E.muroSotano - 0.20;                                                                     // el muro crece hacia afuera
  for (const r of [[0.50, FRENTE, foso[0], FRENTE + 0.20], [foso[2], FRENTE, 16.35, FRENTE + 0.20], [0.50 - g, FRENTE + 0.20, 0.70, 24.60 + g], [16.15, FRENTE + 0.20, 16.35 + g, 24.60 + g], [0.70, 24.40, 16.15, 24.60 + g]])
    l.caja('concreto', ...r, 0, H);
  muros(l, D.muros, H, 'concreto'); pisos(l, D.cuartos); muebles(l, D.muebles, ctx);
  for (const c of CELDAS) {
    const [x1, y1, x2, y2] = c.r, x = c.registro, y = y1 - 0.25;
    l.caja('blanco', x1, y1, x2, y2, 0, 0.015, 'pisos');                                             // vaso con recubrimiento sanitario
    l.caja('agua', x1 + 0.005, y1 + 0.005, x2 - 0.005, y2 - 0.005, 0.015, AGUA.tirante, 'agua');
    // Registro lateral, arriba del nivel del agua: se entra desde el cuarto de bombas, no desde el piso del estacionamiento
    l.caja('inox', x, y - 0.012, x + 0.70, y1 + 0.012, AGUA.tirante + 0.10, AGUA.tirante + 0.50, 'equipos');
    for (const u of [x + 0.12, x + 0.54]) l.caja('marco', u, y - 0.07, u + 0.04, y - 0.03, 0, AGUA.tirante + 0.10, 'equipos');
    for (let z = 0.30; z < AGUA.tirante; z += 0.30) l.caja('marco', x + 0.12, y - 0.065, x + 0.58, y - 0.035, z, z + 0.03, 'equipos');
  }
  aparatos(l, LUZ_CISTERNA, H - 0.05); caida(l, LUZ_CISTERNA, H);
  escalera(l, ctx.nv.h); cubos(l, 'cisterna', H, ctx); tubosCentro(l, 'cisterna', ctx);
  cablesCentro(l, 'cisterna', ctx, puntosLuz(LUZ_CISTERNA));
}

// ── Centro de un nivel (lo que no se espeja) ─────────────────────────────────
function centro(l, tipo, ctx) {
  const { H, primero, abajo } = ctx, zl = -losaDe(tipo), vo = E.volado, f = E.frente;
  const lat = tipo === 'rooftop' ? MX1 : MX2;
  const y0 = tipo === 'amenidades' ? f : vo;       // en amenidades el portal es un vacío de doble altura
  const planta = [lat, y0, 2 * P.cx - lat, 2 * P.cy - y0];
  const huecoEsc = [E.escalera.x0, E.escalera.y0 - 0.03, 16.08, E.escalera.y1 + 0.03];
  const huecos = primero ? [] : [...E.cubos, huecoEsc];

  if (tipo === 'cisterna') return cisterna(l, ctx);
  if (tipo === 'cubierta') {
    l.caja('losa', 0.50, 6.95, 16.35, 2 * P.cy - 6.95, -0.16, 0);
    l.caja('cantera', 0.42, 6.87, 16.43, 2 * P.cy - 6.87, -0.24, -0.16);
    // Azotea técnica: bombas de calor y tanques de agua caliente, sobre losa reforzada y detrás de una mampara
    const [a, b, c, d] = AZOTEA.mampara;
    l.caja('losa', a, b, c, d, -0.34, -0.16);
    muebles(l, AZOTEA.muebles, ctx);
    for (const [x, y] of [[a, b], [c - 0.08, b], [a, d - 0.08], [c - 0.08, d - 0.08], [(a + c) / 2, b], [(a + c) / 2, d - 0.08]]) l.caja('marco', x, y, x + 0.08, y + 0.08, 0, 2.80);
    for (let z = 0.12; z < 2.75; z += 0.17) for (const r of [[a, b + 0.02, c, b + 0.06], [a, d - 0.06, c, d - 0.02], [a + 0.02, b, a + 0.06, d], [c - 0.06, b, c - 0.02, d]]) l.caja('celosia', ...r, z, z + 0.11, 'fachada');
    tubosCentro(l, tipo, ctx);
    cablesCentro(l, tipo, ctx);
    return;
  }

  if (tipo === 'rooftop') {                        // podio de albercas, con plafón de madera hacia el parque
    // Dos losas delgadas y una cámara seca de 85 cm entre ellas: antes era un macizo de un metro. Los muretes caen sobre los muros
    // del parque y dejan pasos de 80 cm: se recorre completa, y cada tubo, filtro y bomba se ve y se cambia sin romper nada.
    const Q = E.podio, V = Q.vaso, suyas = CUADRANTES.filter(q => ROOFTOP.conAlberca.includes(q.id));
    const [ax, ay, bx, by] = ROOFTOP.alberca, yp = ALBERCA.pergola.y, vasos = suyas.map(q => q.f([ax - V, ay - V, bx + 0.075, by + V])), tapas = suyas.map(q => q.f(ROOFTOP.registro));
    losa(l, planta, huecos, -Q.tapa - Q.camara - Q.fondo, -Q.tapa - Q.camara);
    losa(l, planta, [...huecos, ...vasos, ...tapas], -Q.tapa, 0);
    const m = Q.murete, z0 = -Q.tapa - Q.camara, z1 = -Q.tapa, xb = ax - V;
    for (const q of CUADRANTES) {
      const agua = ROOFTOP.conAlberca.includes(q.id);
      for (const r of [[lat, vo, lat + m, P.cy], [lat + m, vo, P.cx, vo + m],                            // orilla
        [4.38, vo + m, 4.38 + m, 3.40], [4.38, 4.20, 4.38 + m, 6.96], [lat + m, 6.96, 2.20, 6.96 + m], [3.00, 6.96, agua ? xb : 8.35, 6.96 + m],
        [lat + m, 10.94, 5.90, 10.94 + m], [6.70, 10.94, 7.37, 10.94 + m],                               // núcleo
        [8.35, 6.96, P.cx, 8.60], [8.35, 9.24, P.cx, 9.34], ...(agua ? [] : [[8.35, vo + m, P.cx, 6.96]])]) l.caja('losa', ...q.f(r), z0, z1);
      if (!agua) continue;
      const [ex, ey] = q.f([7.95, 7.62, 7.95, 7.62]), [px, py] = q.f([7.35, 7.62, 7.35, 7.62]);           // equipo de la alberca: filtro de vidrio y bomba, bajo su registro
      l.cilindro('equipoAzul', ex, ey, 0.24, z0 + 0.04, z0 + 0.70, 'equipos'); l.caja('equipo', px - 0.22, py - 0.12, px + 0.22, py + 0.12, z0 + 0.04, z0 + 0.32, 'equipos');
      l.caja('marco', ...q.f(ROOFTOP.registro), 0, 0.022, 'pisos');
      for (const x of [0.62, 5.06]) l.caja('marco', ...q.f([x, yp, x + 0.14, yp + 0.14]), 0, H);           // postes de la pérgola recortada
    }
    losa(l, [MX2, vo, 2 * P.cx - MX2, 2 * P.cy - vo], huecos, -1.23, -1.20, 'plafonMadera');
    for (const r of ROOFTOP.bodegas) { l.caja('muroInt', r[0], r[1], r[0] + 0.05, r[3], 0, H); l.caja('roble', r[0] + 0.05, r[1], r[2], r[1] + 0.04, 0, PUERTA, 'muebles'); }
    for (const [x, y] of [[0.52, 6.97], [16.08, 6.97], [0.52, 2 * P.cy - 7.22], [16.08, 2 * P.cy - 7.22], [0.62, 1.42], [5.06, 1.42], [11.67, 1.42], [16.11, 1.42], [0.62, 2 * P.cy - 1.56], [5.06, 2 * P.cy - 1.56], [11.67, 2 * P.cy - 1.56], [16.11, 2 * P.cy - 1.56]])
      l.caja('marco', x, y, x + 0.14, y + 0.14, 0, H);
    for (const y of [vo - 0.12, 2 * P.cy - vo + 0.12]) l.disco('oro', P.cx, y, -0.62, 0.34, 0.06, 'v', 'fachada', null, 40);   // el sol: marca de la casa
    for (const y of [vo - 0.16, 2 * P.cy - vo + 0.16]) l.lamina('haloFachada', [P.cx - 1.5, y, -2.12], [3.0, 0, 0], [0, 0, 3.0], HALO.charco, 'halos');   // retroiluminado
  } else if (tipo === 'estacionamiento') {         // losa sola de 25 cm: aquí no hay tacones que callar
    losa(l, [0.70, 0.29, 16.15, 24.40], huecos, zl, 0, 'concreto');                                 // de paño a paño: el muro ya llega de losa a losa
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
    if (abajo === 'depto') {
      for (const q of CUADRANTES) aparatos(l, LUZ_DEPTO, z - PISO.plafon, mapear(q.f));
      aparatos(l, LUZ_NUCLEO, z - PISO.plafon);
    } else aparatos(l, planDe(abajo), z - PISO.plafon);
    if (tipo !== 'amenidades') {                   // plafón de madera de la logia (o del portal) de abajo, con sus empotrados
      for (const T of [r => r, espY]) l.caja('plafonMadera', ...T([MX2, vo + 0.08, 2 * P.cx - MX2, f]), zl - 0.03, zl);
      for (const q of CUADRANTES) aparatos(l, [{ t: 'foco', p: focosLogia() }], zl - 0.03, mapear(q.f));
    }
  }

  if (tipo !== 'rooftop') escalera(l, ctx.nv.h);
  cubos(l, tipo, H, ctx);
  tubosCentro(l, tipo, ctx);
  cablesCentro(l, tipo, ctx,
    tipo === 'depto' ? puntosLuz(LUZ_NUCLEO) : tipo === 'estacionamiento' ? puntosLuz(LUZ_ESTACIONAMIENTO) : tipo === 'parque' ? { bajas: balizas(), altas: puntosLuz(LUZ_PARQUE) } : tipo === 'rooftop' ? puntosLuz(LUZ_ROOFTOP) : LUZ_NIVEL[tipo] ? puntosLuz(planDe(tipo)) : [],
    DATOS[tipo] ? DATOS[tipo].cuartos : [], DATOS[tipo] ? DATOS[tipo].muros : []);

  if (tipo === 'depto') {                         // el muro entre vecinos va macizo, de 20 cm
    for (const r of [[P.cx - E.muroVecino / 2, f + 0.15, P.cx + E.muroVecino / 2, 9.24]]) { l.caja('muroInt', ...r, 0, H); l.caja('muroInt', ...espY(r), 0, H); }
    for (const r of [[MX2, 10.94, 5.80, 11.09], [6.70, 10.94, 10.15, 11.09], [11.05, 10.94, 2 * P.cx - MX2, 11.09]]) { l.caja('muroInt', ...r, 0, H); l.caja('muroInt', ...espY(r), 0, H); }
    muros(l, NUCLEO.muros, H); pisos(l, NUCLEO.cuartos); muebles(l, NUCLEO.muebles, ctx);
    caida(l, LUZ_NUCLEO, ctx.techo);
    return;
  }

  const D = DATOS[tipo];
  muros(l, D.muros, H, tipo === 'estacionamiento' ? 'concreto' : 'muroInt');
  pisos(l, tipo === 'rooftop' ? D.cuartos.slice(1) : D.cuartos, D.pisoGeneral);
  muebles(l, D.muebles, ctx);

  if (tipo === 'estacionamiento') {               // muros de contención y cajones pintados
    const g = E.muroSotano - 0.20;                // 60 cm: el paño de adentro no se mueve, crece hacia la tierra
    for (const r of [[0.50 - g, 0.09 - g, 0.70, 24.60 + g], [16.15, 0.09 - g, 16.35 + g, 24.60 + g], [0.70, 0.09 - g, 16.15, 0.29], [0.70, 24.40, 16.15, 24.60 + g]]) l.caja('concreto', ...r, zl, H);
    for (const [x1, y1, x2, y2] of D.cajones) {                    // rayas a los lados largos del cajón
      if (x2 - x1 > y2 - y1) { l.caja('pintura', x1, y1 - 0.05, x2, y1 + 0.05, 0.012, 0.02, 'pisos'); l.caja('pintura', x1, y2 - 0.05, x2, y2 + 0.05, 0.012, 0.02, 'pisos'); }
      else { l.caja('pintura', x1 - 0.05, y1, x1 + 0.05, y2, 0.012, 0.02, 'pisos'); l.caja('pintura', x2 - 0.05, y1, x2 + 0.05, y2, 0.012, 0.02, 'pisos'); }
    }
    for (const r of D.andador) l.caja('pinturaVerde', ...r, 0.012, 0.018, 'pisos');
    aparatos(l, LUZ_ESTACIONAMIENTO, H - 0.05); caida(l, LUZ_ESTACIONAMIENTO, H);
    for (const [x1, y1, x2, y2] of D.cajones) {                    // número del nivel en una franja de color al fondo de cada cajón
      const o = x1 < 6; l.caja('pinturaVerde', o ? x1 + 0.005 : x2 - 0.03, y1 + 0.15, o ? x1 + 0.03 : x2 - 0.005, y2 - 0.15, 1.05, 1.45, 'pisos');
    }
  }
  if (LUZ_NIVEL[tipo]) caida(l, planDe(tipo), ctx.techo);
  for (const [k, plan, z] of [['parque', LUZ_PARQUE, H - 0.03], ['rooftop', LUZ_ROOFTOP, ctx.nv.h - 0.16]]) if (tipo === k) { aparatos(l, plan, z); caida(l, plan, z); }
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
      } else muebles(l, DELANTE.get(x) || DELANTE.set(x, [{ ...x, cara: 'N' }]).get(x), ctx, bajar);
    }
  }
}

// ── Un cuadrante de un nivel ─────────────────────────────────────────────────
function cuadrante(l, tipo, ctx, id) {
  const conAgua = ROOFTOP.conAlberca.includes(id);
  envolvente(l, tipo, ctx.H, conAgua);
  fachadaLuz(l, tipo, ctx.H, conAgua);
  tubosCuadrante(l, tipo, ctx);
  cablesCuadrante(l, tipo, ctx);
  if (tipo === 'depto') {
    const D = DEPARTAMENTO;
    muros(l, D.muros, ctx.H); pisos(l, D.cuartos, 'madera', D.muebles); puertas(l, D.puertas, ctx.H);
    muebles(l, D.muebles, ctx); muebles(l, D.variantes[id].muebles, ctx);
    caida(l, LUZ_DEPTO, ctx.techo);
  } else if (tipo === 'parque') muebles(l, PARQUE.cuadrante, ctx);
  else if (tipo === 'rooftop') {
    const agua = conAgua, [ax, ay, bx, by] = ROOFTOP.alberca, k = ROOFTOP.corona;
    pisos(l, [{ ...ROOFTOP.cuartos[0], origen: [ax - k, ay - k], huecos: agua ? [[ax - k, ay - k, bx, by + k], ROOFTOP.registro] : [] }]);   // la retícula arranca en la corona: alrededor del agua todo es pieza entera
    muebles(l, ROOFTOP.cuadrante, ctx); muebles(l, agua ? ROOFTOP.alberquero : ROOFTOP.terraza, ctx);
    if (agua) { alberca(l); gente(l); }
  }
}

// Cuadros digitales: la obra no es parte del molde, es de quien vive ahí. Por eso no se espeja ni se repite:
// cada departamento (piso × letra) recibe sus propias portadas de la galería.
function arte(l, nv) {
  CUADRANTES.forEach((q, qi) => {
    const depto = (nv.piso - 1) * 4 + qi;                                // 0 … 43
    const Mq = new THREE.Matrix4().makeTranslation(q.sx < 0 ? 2 * P.cx : 0, 0, q.sz < 0 ? 2 * P.cy : 0).multiply(new THREE.Matrix4().makeScale(q.sx, 1, q.sz));
    [...DEPARTAMENTO.muebles, ...DEPARTAMENTO.variantes[q.id].muebles].filter(m => m.t === 'cuadro').forEach((m, j) => {
      const { M, L } = colocar(m), z0 = m.z0 || 1.25, z1 = m.z1 || 1.95;
      l.lamina('arte', [0.05, 0.034, z0 + 0.05], [L - 0.10, 0, 0], [0, 0, z1 - z0 - 0.10], galeria(depto * 13 + 5 + j * 19), 'muebles', M.premultiply(Mq));
    });
  });
}

// ── Mallas ───────────────────────────────────────────────────────────────────
export function instanciar(g, partes, mats) {
  for (const p of partes) {
    const mat = mats[p.mat];
    if (!mat) { console.warn('Material desconocido:', p.mat); continue; }
    const poner = (material, tapa) => {
      const o = new THREE.Mesh(p.geometry, material);
      o.userData.capa = p.capa; o.userData.tapa = tapa; o.userData.lejos = p.lejos; o.userData.mat = material; o.matrixAutoUpdate = false;
      o.updateMatrix();
      if (tapa) o.visible = false;
      else {
        if (mat.userData.halo) { o.userData.halo = true; o.renderOrder = 1; }
        o.castShadow = !mat.transparent && p.capa !== 'pisos' && p.capa !== 'luces' && p.capa !== 'luzMueble';
        o.receiveShadow = !mat.transparent && p.capa !== 'luces';
        if (mat.transparent && !mat.userData.halo) o.renderOrder = 2;
        o.userData.sombra = o.castShadow;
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
    const H = nv.h - (nv.tipo === 'parque' ? 1.20 : nv.tipo === 'rooftop' ? 0.34 : losaDe(lista[i + 1]?.tipo));   // el parque topa con el podio de albercas
    const ctx = { H, nv, primero: i === 0, abajo, hAbajo: i > 0 ? lista[i - 1].h : 0, techo: CON_PLAFON.has(nv.tipo) ? nv.h - E.losa - PISO.camara - PISO.plafon : H };

    // Un nivel = su centro + un cuadrante espejado cuatro veces, fundido en una malla por material
    const partes = memo(cache, `${nv.tipo}:${nv.h}:${H}:${i === 0}:${abajo}:${ctx.hAbajo}`, () => {
      const l = new Lote();
      centro(l, nv.tipo, ctx); anotarPlacas(l, ctx.techo);
      for (const q of CUADRANTES) {
        const variante = nv.tipo === 'depto' ? q.id : nv.tipo === 'rooftop' || nv.tipo === 'cubierta' ? String(ROOFTOP.conAlberca.includes(q.id)) : '';
        const lq = memo(lotes, `${nv.tipo}:${nv.h}:${H}:${variante}`, () => { const x = new Lote(); cuadrante(x, nv.tipo, ctx, q.id); anotarPlacas(x, ctx.techo); return x; });
        l.absorbe(lq, q.sx, q.sz, 2 * P.cx, 2 * P.cy);
      }
      return Object.assign(l.mallas(), { finos: l.finos });
    });
    instanciar(g, partes, mats); nv.finos = partes.finos; nv.cerca = false;

    if (nv.tipo === 'depto' || nv.tipo === 'parque') {                 // lo que no se repite de un piso a otro
      const l = new Lote();
      cortinas(l, nv, lista[i - 1].h);
      if (nv.tipo === 'depto') { celosias(l, nv); arte(l, nv); }
      if (nv.piso === E.pisos) { ventilas(l, nv.h); riegoCabezal(l, nv.h); }
      instanciar(g, l.mallas(), mats);
    }
    if (nv.id === 'E1') { const l = new Lote(); colectores(l); cablesMontacoches(l, H); instanciar(g, l.mallas(), mats); }      // lo que cuelga bajo la losa del lobby
    raiz.add(g);
  });
  for (const l of lotes.values()) for (const lista of l.partes.values()) lista.forEach(x => x.dispose());
  return { raiz, niveles: lista };
}

// ── De cerca ─────────────────────────────────────────────────────────────────
// Arma (una sola vez) la versión fina de lo que hay en un nivel y la cuelga de su grupo. Cada pieza se dibuja una vez y se
// comparte entre pisos y entre los cuatro departamentos: para los de enfrente basta un espejo. Devuelve true cuando ya está.
const armadas = new Map();
export function acercar(nv, mats, cupo = Infinity) {
  nv.porArmar ??= [...nv.finos];
  while (nv.porArmar.length && cupo-- > 0) {
    const { clave, dibujar, sx, sz } = nv.porArmar.shift();
    if (!armadas.has(clave)) { const l = new Lote(true); dibujar(l); armadas.set(clave, l.mallas()); }
    const antes = nv.grupo.children.length; instanciar(nv.grupo, armadas.get(clave), mats);
    const M = new THREE.Matrix4().makeTranslation(sx < 0 ? 2 * P.cx : 0, 0, sz < 0 ? 2 * P.cy : 0).multiply(new THREE.Matrix4().makeScale(sx, 1, sz));
    for (const o of nv.grupo.children.slice(antes)) { o.userData.fino = true; o.visible = false; o.matrix.copy(M); o.matrixWorldNeedsUpdate = true; }
  }
  return !nv.porArmar.length;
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
    for (const q of CUADRANTES) out.push({ ...ROOFTOP.cuartos[0], ...(ROOFTOP.conAlberca.includes(q.id) ? {} : ROOFTOP.sinAlberca), r: q.f(ROOFTOP.cuartos[0].r), unidad: q.id });
    out.push(...ROOFTOP.cuartos.slice(1));
  } else if (DATOS[nv.tipo]) out.push(...DATOS[nv.tipo].cuartos.map(c => ({ ...c, piso: c.piso ?? DATOS[nv.tipo].pisoGeneral })));
  return out;
}
