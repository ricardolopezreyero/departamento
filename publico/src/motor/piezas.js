// ─────────────────────────────────────────────────────────────────────────────
//  PIEZAS · mobiliario y equipamiento hecho con cajas, cilindros y esferas
//  Cada pieza recibe (p, L, D, m, ctx):
//    p   → pluma para dibujar en coordenadas locales
//    L   → largo (a lo largo del muro)   u: 0 → L
//    D   → fondo (hacia el cuarto)       v: 0 → D   (v = 0 es el respaldo)
//    m   → el renglón de datos (por si trae opciones)
//    ctx → datos del nivel (H = alto de muros, techo = altura del plafón)
//  Para agregar un mueble nuevo: una función aquí y un renglón en los datos.
// ─────────────────────────────────────────────────────────────────────────────

import { HALO, galeria, escena, tablero } from './lote.js';
import { CUADRO } from './qr.js';
import { GYM_LEJOS } from './gimnasio.js';
import { MUEBLE, HERRAJE, modulosCloset } from '../datos/guardado.js';
import { ELEVADOR } from '../datos/elevador.js';
import { prenda, jala, jalaH, libro, botella, sillaFina, bancoFino, colganteFino, arbolFino, mataFina, tierraViva, taza } from './finas.js';

const patas = (p, mat, L, D, h, g = 0.04, m = 0.04) => {
  for (const [u, v] of [[m, m], [L - m - g, m], [m, D - m - g], [L - m - g, D - m - g]]) p.c(mat, u, v, u + g, v + g, 0, h);
};
const techo = ctx => (ctx && ctx.techo) || 3.0;


// ── Guardado ────────────────────────────────────────────────────────────────
// Todo mueble de guardar se arma con estas cuatro piezas. El frente se dibuja dos veces: cerrado (capa `puertas`)
// y abierto (capa `abierto`, con las bisagras y lo de adentro a la vista). La luz interior va en `luzMueble`:
// prende al abrir y tiene su propio botón.
const G = MUEBLE.tablero, ZO = MUEBLE.zoclo, MA = MUEBLE.maletero, TOPE = MUEBLE.tope;

// Puertas con bisagras, de u0 a u1 y de z0 a z1. Nunca menos de tres bisagras por hoja.
function hojas(p, u0, u1, D, z0, z1, mat, n = u1 - u0 > 0.42 ? 2 : 1) {
  if (p.fino) p.capa('puertas').c('negro', u0 + 0.001, D - 0.0235, u1 - 0.001, D - 0.0205, z0, z1, [0, 0, 0]);            // la sombra de la junta: entre dos puertas no se ve el blanco de adentro
  const w = (u1 - u0) / n, c = p.capa('puertas'), a = p.capa('abierto'), alto = z1 - z0, nb = HERRAJE.bisagras(alto);
  for (let i = 0; i < n; i++) {
    const a0 = u0 + i * w, a1 = a0 + w, izq = n === 2 ? i === 0 : true;                  // de qué lado cuelga
    c.c(mat, a0 + 0.002, D - 0.02, a1 - 0.002, D, z0 + 0.002, z1 - 0.002);
    const uj = izq ? a1 - 0.035 : a0 + 0.02;                                             // jaladera, a la altura de la mano
    const zj = z0 >= 1.2 ? [z0 + 0.03, z0 + 0.19] : z1 <= 1.0 ? [z1 - 0.19, z1 - 0.03] : [Math.max(z0 + 0.10, 0.95), Math.min(z1 - 0.10, 1.25)];
    if (p.fino) jala(c, uj + 0.0075, D, zj[0], zj[1]); else c.c('marco', uj, D, uj + 0.015, D + 0.022, zj[0], zj[1]);
    const ub = izq ? a0 : a1 - 0.02;                                                     // la hoja, abierta a 90°
    a.c(mat, ub, D, ub + 0.02, D + w - 0.004, z0 + 0.002, z1 - 0.002);
    for (let k = 0; k < nb; k++) {
      const z = z0 + 0.09 + k * (alto - 0.18) / (nb - 1);
      a.c('inox', izq ? a0 + 0.02 : a1 - 0.055, D - 0.05, izq ? a0 + 0.055 : a1 - 0.02, D + 0.012, z - 0.028, z + 0.028);
    }
  }
}
// Cajones apilados. Abiertos, uno sale completo: correderas de tres tramos.
function cajones(p, u0, u1, D, z0, z1, mat, n, saca = 1) {
  if (p.fino) p.capa('puertas').c('negro', u0 + 0.001, D - 0.0235, u1 - 0.001, D - 0.0205, z0, z1, [0, 0, 0]);
  const h = (z1 - z0) / n, c = p.capa('puertas'), a = p.capa('abierto'), m = (u0 + u1) / 2;
  for (let i = 0; i < n; i++) {
    const za = z0 + i * h + 0.002, zb = z0 + (i + 1) * h - 0.002, f = i === saca ? Math.min(0.40, D - 0.06) : 0;
    c.c(mat, u0 + 0.002, D - 0.02, u1 - 0.002, D, za, zb);
    if (p.fino) jalaH(c, m, D, zb - 0.042, 0.16); else c.c('marco', m - 0.08, D, m + 0.08, D + 0.016, zb - 0.05, zb - 0.035);
    a.c(mat, u0 + 0.002, D - 0.02 + f, u1 - 0.002, D + f, za, zb);
    a.c('marco', m - 0.08, D + f, m + 0.08, D + f + 0.016, zb - 0.05, zb - 0.035);
    if (!f) continue;
    a.c('blanco', u0 + 0.035, 0.05 + f, u1 - 0.035, D - 0.02 + f, za + 0.02, zb - 0.04);
    a.c(COLORES_ROPA[(i + n) % 6], u0 + 0.05, 0.08 + f, m - 0.01, D - 0.05 + f, zb - 0.04, zb - 0.025);
    a.c(COLORES_ROPA[(i + n + 2) % 6], m + 0.01, 0.08 + f, u1 - 0.05, D - 0.05 + f, zb - 0.04, zb - 0.02);
    for (const u of [u0 + G + 0.002, u1 - G - 0.014]) a.c('inox', u, 0.05, u + 0.012, D - 0.03 + f, za + 0.05, za + 0.085);
  }
}
// Lo de adentro de un módulo. `q` es la pluma de la capa donde va: `abierto` si tiene puertas, `muebles` si es un nicho.
function dentro(q, u0, u1, D, z0, z1, tipo, k = 0) {
  const a = u0 + G, b = u1 - G, f = D - 0.035, w = b - a, alto = z1 - z0;
  const repisa = z => q.c('blanco', a, G, b, f, z, z + G);
  const tubo = z => {
    q.c('inox', a, f / 2 - 0.012, b, f / 2 + 0.012, z - 0.014, z + 0.014);
    const n = HERRAJE.soportes(w);
    for (let i = 0; i < n; i++) { const u = a + 0.01 + i * (w - 0.04) / (n - 1); q.c('marco', u, f / 2 - 0.018, u + 0.02, f / 2 + 0.018, z + 0.014, z + 0.07); }
  };
  const ropa = (z, largo) => { for (let i = 0, u = a + 0.035; u < b - 0.07; i++, u += 0.075) { const za = z - largo - ((i * 37 + k) % 4) * 0.05, mat = COLORES_ROPA[(i * 5 + k) % 6]; q.fino ? prenda(q, mat, u + 0.025, 0.05, f - 0.02, za, z - 0.07, i + k) : q.c(mat, u, 0.05, u + 0.05, f - 0.02, za, z - 0.03); } };
  if (tipo === 'doble') {                                            // dos tubos: camisas arriba, pantalones abajo
    const zm = z0 + alto / 2;
    repisa(zm + 0.07); tubo(z1 - 0.14); ropa(z1 - 0.14, 0.62); tubo(zm - 0.10); ropa(zm - 0.10, 0.64);
  } else if (tipo === 'corto') {                                     // un tubo sobre la cajonera: sacos y camisas
    tubo(z1 - 0.14); ropa(z1 - 0.14, 0.80);
  } else if (tipo === 'abrigos') {                                   // poco fondo: los ganchos cuelgan de frente, en un riel que sale
    q.c('inox', (a + b) / 2 - 0.012, 0.04, (a + b) / 2 + 0.012, f - 0.02, z1 - 0.10, z1 - 0.076);
    for (let i = 0; i < 4; i++) q.c(['negro', 'telaTerra', 'telaGris', 'telaAzul'][(i + k) % 4], a + 0.06, 0.06 + i * 0.075, b - 0.06, 0.11 + i * 0.075, z1 - 1.10 - (i % 2) * 0.12, z1 - 0.12);
    for (let j = 0; j < 3; j++) {
      const z = z0 + j * 0.20; if (j) repisa(z - G);
      for (let i = 0; i * 0.26 + 0.24 < w; i++) q.c((i + j + k) % 2 ? 'nogal' : 'negro', a + 0.03 + i * 0.26, 0.05, a + 0.23 + i * 0.26, f - 0.02, z, z + 0.10);
    }
    repisa(z0 + 0.60 - G);
  } else if (tipo === 'largo') {
    tubo(z1 - 0.08); ropa(z1 - 0.08, 1.20);
    for (const z of [z0 + 0.20, z0 + 0.40]) repisa(z);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) q.c((i + j + k) % 2 ? 'nogal' : 'negro', a + 0.03 + i * w / 2, 0.08, a + w / 2 - 0.03 + i * w / 2, f - 0.06, z0 + j * 0.20 + (j ? G : 0), z0 + j * 0.20 + (j ? G : 0) + 0.10);
  } else if (tipo === 'zapatos') {
    for (let z = z0 + 0.20, j = 0; z < z1 - 0.12; z += 0.21, j++) {
      repisa(z);
      for (let i = 0; i * 0.26 + 0.24 < w; i++) q.c((i + j + k) % 3 ? ((i + j) % 2 ? 'nogal' : 'negro') : 'blanco', a + 0.03 + i * 0.26, 0.05, a + 0.23 + i * 0.26, f - 0.02, z + G, z + G + 0.10);
    }
  } else if (tipo === 'cajas') {
    const n = w > 0.75 ? 2 : 1;
    for (let i = 0; i < n; i++) q.c(['tela', 'roble', 'telaGris', 'telaAzul'][(i + k) % 4], a + 0.03 + i * w / n, 0.06, a + w / n - 0.03 + i * w / n, f - 0.04, z0, z0 + Math.min(alto - 0.10, 0.34 + ((k + i) % 3) * 0.08));
  } else if (tipo === 'limpieza') {
    repisa(z1 - 0.45);
    q.cil('inox', a + 0.07, f * 0.45, 0.012, z0, z0 + 1.35, 6); q.c('telaAzul', a + 0.02, f * 0.45 - 0.04, a + 0.12, f * 0.45 + 0.04, z0, z0 + 0.10);     // escoba
    q.cil('marco', b - 0.07, f * 0.45, 0.012, z0, z0 + 1.25, 6); q.c('tela', b - 0.13, f * 0.45 - 0.05, b - 0.01, f * 0.45 + 0.05, z0, z0 + 0.06);        // trapeador
    q.cil('telaAzul', (a + b) / 2, f * 0.55, 0.09, z0, z0 + 0.24, 10, 0.11);                                                                              // cubeta
    q.c('blanco', a + 0.03, 0.05, b - 0.03, f - 0.03, z1 - 0.45 + G, z1 - 0.25);
  } else {
    // entrepaños: ropa doblada, despensa, libros o blancos
    const paso = tipo === 'libros' ? 0.34 : tipo === 'despensa' ? 0.30 : 0.36, n = Math.max(1, Math.round(alto / paso));
    for (let j = 0; j < n; j++) {
      const z = z0 + j * alto / n + (j ? G : 0);
      if (j) repisa(z - G);
      if (tipo === 'libros') {
        for (let i = 0, u = a + 0.02; u < b - 0.09; i++) { const t = (j * 7 + i * 3 + k) % 11, e = 0.04 + (t % 4) * 0.012; if (t === 5) { u += 0.07; continue; } q.fino ? libro(q, LOMOS[t % 8], u, 0.05, u + e, f - 0.03, z, z + 0.19 + (t % 3) * 0.035, t) : q.c(LOMOS[t % 8], u, 0.05, u + e, f - 0.03, z, z + 0.19 + (t % 3) * 0.035); u += e + 0.004; }
      } else if (tipo === 'despensa') {
        for (let i = 0, u = a + 0.03; u < b - 0.10; i++, u += 0.105) {
          const t = (i + j * 2 + k) % 6;
          if (t % 2) q.cil(COLORES_PRODUCTO[t], u + 0.045, f / 2, 0.04, z, z + 0.14 + (t % 3) * 0.03, 8); else q.c(COLORES_PRODUCTO[t], u, 0.07, u + 0.085, f - 0.05, z, z + 0.16 + (t % 3) * 0.03);
        }
      } else {
        const col = tipo === 'blancos' ? ['blanco', 'tela', 'telaGris'] : COLORES_ROPA, m = w > 0.60 ? 2 : 1;
        for (let i = 0; i < m; i++) q.c(col[(i + j + k) % col.length], a + 0.03 + i * w / m, 0.06, a + w / m - 0.03 + i * w / m, f - 0.04, z, z + Math.min(alto / n - 0.09, 0.10 + ((i + j * 2 + k) % 3) * 0.05));
      }
    }
  }
}
// Luz interior: una tira arriba y otra vertical junto a las bisagras, y su resplandor sobre el respaldo
function led(p, u0, u1, D, z0, z1) {
  const q = p.capa('luzMueble'), a = u0 + G, b = u1 - G, f = D - 0.035;
  q.c('ledMueble', a, f - 0.014, b, f, z1 - 0.016, z1 - 0.004);
  q.c('ledMueble', a, f - 0.014, a + 0.012, f, z0 + 0.04, z1 - 0.02);
  q.lam('haloMueble', [a, G + 0.004, z0], [b - a, 0, 0], [0, 0, z1 - z0], HALO.charco);
}
// Cuerpo hueco de un mueble: respaldo, costados, piso y tapa
function cuerpo(p, u0, u1, D, z0, z1, mat) {
  p.c('blanco', u0, 0, u1, G, z0, z1);
  p.c(mat, u0, 0, u0 + G, D - 0.02, z0, z1); p.c(mat, u1 - G, 0, u1, D - 0.02, z0, z1);
  p.c('blanco', u0 + G, G, u1 - G, D - 0.02, z0, z0 + G); p.c(mat, u0, 0, u1, D - 0.02, z1 - G, z1);
}
// Casco de un mueble de piso a techo: zoclo, cuerpo y el entrepaño del maletero
function casco(p, L, D, mat) {
  p.c('negro', 0, 0.03, L, D - 0.07, 0, ZO);
  cuerpo(p, 0, L, D, ZO, TOPE, mat);
  p.c('blanco', G, G, L - G, D - 0.02, MA - G, MA);
  p.capa('luces').c('luz', 0.04, D - 0.085, L - 0.04, D - 0.07, ZO - 0.022, ZO - 0.008);                 // tira en el zoclo: luz de noche
  p.charco('haloCalido', L / 2, D + 0.10, 0.03, L / 2 + 0.10, 0.32);
}
// Un módulo con puertas de z0 a z1 y lo que lleve dentro
function modulo(p, a, b, D, z0, z1, mat, tipo, k, luz = true) {
  hojas(p, a, b, D, z0, z1, mat); dentro(p.capa('abierto'), a, b, D, z0, z1 - G, tipo, k);
  if (luz) led(p, a, b, D, z0, z1 - G);
}
// Una corrida de módulos de piso a techo. Cada módulo lleva lo que diga `plan`, y arriba su maletero.
function corrida(p, L, D, m, mat, planBase) {
  const ciego = m.ciego || 0, { n, w, plan } = modulosCloset({ ...m, plan: m.plan || planBase }, L), ab = p.capa('abierto');
  casco(p, L, D, mat);
  for (let i = 0; i < n; i++) {
    const a = i * w, b = a + w, t = plan[i];
    if (i) p.c('blanco', a - G / 2, G, a + G / 2, D - 0.02, ZO, TOPE);
    if (t === 'cajones' || t === 'comoda') {                         // cajonera abajo; arriba, un tubo o entrepaños
      cajones(p, a, b, D, ZO + G, 0.92, mat, 4, 2); p.c('blanco', a + G, G, b - G, D - 0.02, 0.92 - G, 0.92);
      modulo(p, a, b, D, 0.92, MA, mat, t === 'cajones' ? 'corto' : 'repisas', i);
    } else modulo(p, a, b, D, ZO + G, MA, mat, t, i);
    modulo(p, a, b, D, MA, TOPE, mat, 'cajas', i, false);
    if (m.espejo && i === 0) p.capa('puertas').c('espejo', a + 0.03, D, a + w / (w > 0.42 ? 2 : 1) - 0.05, D + 0.004, 0.30, 2.05);   // espejo de cuerpo entero en la puerta
  }
  if (ciego) {                                                       // rincón: no tiene puerta propia; se alcanza desde el módulo de al lado
    p.c('blanco', L - ciego - G / 2, G, L - ciego + G / 2, D - 0.02, MA, TOPE);
    dentro(ab, L - ciego, L, D, ZO + G, MA - G, 'largo', 3); dentro(ab, L - ciego, L, D, MA, TOPE - G, 'cajas', 2);
  }
}

// Silla. giro: 0 mira a −v, 1 mira a +v, 2 mira a −u, 3 mira a +u
function silla(p, u, v, mat = 'telaGris', giro = 0) {
  if (p.fino) return sillaFina(p, u, v, mat, giro);
  const s = 0.44, a = 0.45;
  p.c(mat, u - s / 2, v - s / 2, u + s / 2, v + s / 2, a - 0.06, a);
  p.c('nogal', u - s / 2 + 0.01, v - s / 2 + 0.01, u + s / 2 - 0.01, v + s / 2 - 0.01, a - 0.085, a - 0.06);
  for (const [du, dv] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) p.c('nogal', u + du * 0.19 - 0.015, v + dv * 0.19 - 0.015, u + du * 0.19 + 0.015, v + dv * 0.19 + 0.015, 0, a - 0.085);
  const r = [[u - s / 2, v + s / 2 - 0.04, u + s / 2, v + s / 2], [u - s / 2, v - s / 2, u + s / 2, v - s / 2 + 0.04],
    [u + s / 2 - 0.04, v - s / 2, u + s / 2, v + s / 2], [u - s / 2, v - s / 2, u - s / 2 + 0.04, v + s / 2]][giro];
  p.c(mat, r[0], r[1], r[2], r[3], a + 0.10, a + 0.42);
  p.c('nogal', r[0], r[1], r[2], r[3], a, a + 0.10);
}

function banco(p, u, v) {
  if (p.fino) return bancoFino(p, u, v);
  p.cil('marco', u, v, 0.15, 0, 0.02, 10);
  p.cil('marco', u, v, 0.022, 0.02, 0.64, 6);
  p.cil('telaTerra', u, v, 0.17, 0.64, 0.70, 12);
}

// Lámpara colgante: cable desde el plafón, pantalla y foco
function colgante(p, u, v, zTecho, zLuz, r = 0.13, mat = 'marco', zSup = 0.03, halo = 'haloCalido') {
  p.charco(halo, u, v, zSup, 0.42 + (zLuz - zSup) * 0.55);
  if (p.fino) return colganteFino(p, u, v, zTecho, zLuz, r, mat);
  p.c('negro', u - 0.004, v - 0.004, u + 0.004, v + 0.004, zLuz + 0.16, zTecho);
  p.cil(mat, u, v, r, zLuz, zLuz + 0.17, 10, r * 0.35);
  p.capa('luces').cil('luz', u, v, r * 0.72, zLuz - 0.012, zLuz + 0.004, 8);
}

// Árbol: tronco, dos ramas y una copa de varias masas en tres verdes
const MASAS = [[0, 0, 1.0, 1.0], [0.52, 0.18, 0.80, 0.66], [-0.46, -0.30, 0.92, 0.62], [0.12, -0.52, 0.84, 0.56], [-0.22, 0.50, 0.78, 0.60], [0.05, 0.08, 1.30, 0.50], [-0.50, 0.25, 0.70, 0.45]];
function arbol(p, u, v, z, alto = 2.2, copa = 0.85, k = 0) {
  if (p.fino) return arbolFino(p, u, v, z, alto, copa, k, MASAS);
  const q = p.capa('vegetacion'), h = alto * 0.72, r = 0.045 + copa * 0.045;
  q.cil('tronco', u, v, r, z, z + h, 8, r * 0.6);
  MASAS.forEach(([du, dv, dz, f], i) => q.esf(['hoja', 'hoja2', 'hoja', 'hoja3', 'hoja2', 'hoja2', 'hoja3'][(i + k) % 7], u + du * copa, v + dv * copa, z + alto * dz, copa * f, [1, 0.86, 1]));
}

// Asiento y respaldo de una banca cómoda: el asiento cae un poco hacia atrás y el respaldo se recuesta unos 15°
function asientoBanca(p, L, D) {
  const r = Math.min(0.16, D * 0.26), n = 5, a0 = r + 0.02, paso = (D - a0) / n;
  for (let i = 0; i < n; i++) { const z = 0.40 + i * 0.011 - (i === n - 1 ? 0.03 : 0); p.c('roble', 0.05, a0 + i * paso, L - 0.05, a0 + (i + 0.84) * paso, z, z + 0.035); }
  for (let j = 0; j < 5; j++) {
    const v = r * (1 - j / 4), z = 0.50 + j * 0.10;
    p.c('roble', 0.05, v, L - 0.05, v + 0.03, z, z + 0.08);
    for (const u of [0.06, L - 0.10]) p.c('marco', u, v - 0.03, u + 0.04, v, z - 0.02, z + 0.10);
  }
  for (const u of [0, L - 0.07]) p.c('roble', u, r * 0.55, u + 0.07, D - 0.02, 0.64, 0.675);     // descansabrazos
}

// Mata baja para jardineras y macetas
function mata(q, u, v, z, r, k = 0) {
  if (q.fino) return mataFina(q, u, v, z, r, k);
  q.esf(k % 3 === 0 ? 'hoja2' : k % 3 === 1 ? 'hoja' : 'hoja3', u, v, z + r * 0.55, r, [1, 0.8, 1]);
}

const COLORES_ROPA = ['telaAzul', 'tela', 'telaTerra', 'telaGris', 'blanco', 'telaVerde'];
const COLORES_PRODUCTO = ['telaTerra', 'hoja2', 'telaAzul', 'oro', 'blanco', 'telaVerde'];
const LOMOS = ['telaTerra', 'telaAzul', 'tela', 'telaVerde', 'nogal', 'blanco', 'telaGris', 'oro'];

export const PIEZAS = {
  ...GYM_LEJOS,
  bancoBarra(p) { banco(p, 0, 0); },
  // ── Recámara ──────────────────────────────────────────────────────────────
  cama(p, L, D, m) {
    p.c('nogal', -0.10, 0, L + 0.10, 0.05, 0, 1.18);                 // cabecera de madera
    p.c('tela', 0.03, 0.05, L - 0.03, 0.12, 0.44, 1.08);             // respaldo tapizado
    p.c('negro', 0.06, 0.14, L - 0.06, D - 0.04, 0, 0.05);           // zoclo remetido
    p.c('nogal', 0.02, 0.10, L - 0.02, D, 0.05, 0.28);               // base con cajones: lo que antes era aire bajo la cama
    for (const [u, du] of [[0.02, -0.014], [L - 0.02, 0.014]]) for (let i = 0; i < 2; i++) {
      const v0 = 0.45 + i * (D - 0.50) / 2, v1 = v0 + (D - 0.50) / 2 - 0.02;
      p.c('negro', Math.min(u, u + du * 0.3), v0 - 0.012, Math.max(u, u + du * 0.3), v0 - 0.008, 0.06, 0.27);
      p.c('marco', Math.min(u, u + du), (v0 + v1) / 2 - 0.09, Math.max(u, u + du), (v0 + v1) / 2 + 0.09, 0.20, 0.215);
    }
    p.c('marco', L / 2 - 0.10, D, L / 2 + 0.10, D + 0.014, 0.20, 0.215);                     // y uno más a los pies
    p.c('blanco', 0.04, 0.12, L - 0.04, D - 0.02, 0.28, 0.50);       // colchón
    p.c('blanco', 0.03, 0.50, L - 0.03, D - 0.01, 0.49, 0.555);      // sábana doblada
    p.c('tela', 0.005, D * 0.40, L - 0.005, D + 0.005, 0.30, 0.575); // edredón que cae a los lados
    p.c(m.manta || 'telaTerra', 0.0, D - 0.52, L, D - 0.16, 0.30, 0.595);   // pie de cama
    const n = L > 1.2 ? 2 : 1, w = (L - 0.14) / n;
    for (let i = 0; i < n; i++) {
      p.c('blanco', 0.09 + i * w, 0.14, 0.05 + (i + 1) * w, 0.50, 0.50, 0.63);                 // almohada
      p.c(i % 2 ? 'telaAzul' : 'telaVerde', 0.16 + i * w, 0.40, (i + 1) * w - 0.02, 0.56, 0.555, 0.80);   // cojín
    }
    p.capa('luces').c('luz', 0.0, 0.05, L, 0.065, 1.165, 1.18);        // tira de LED detrás de la cabecera
    p.banio('haloCalido', [-0.25, 0.004], [L + 0.25, 0.004], 1.18, 2.55);
    p.charco('haloCalido', L / 2, D / 2 + 0.1, 0.025, L / 2 + 0.45, D / 2 + 0.4);           // y bajo la cama
    for (const u of [0.02, L - 0.10]) {                                // lámparas de lectura en la cabecera
      p.c('marco', u, 0.05, u + 0.08, 0.09, 1.02, 1.10);
      p.capa('luces').c('luz', u + 0.01, 0.09, u + 0.07, 0.15, 1.035, 1.085);
    }
  },
  buro(p, L, D) {
    p.c('nogal', 0, 0, L, D, 0.12, 0.50);
    p.c('roble', -0.01, 0, L + 0.01, D + 0.01, 0.50, 0.525);
    patas(p, 'negro', L, D, 0.12, 0.03, 0.03);
    p.c('marco', L / 2 - 0.08, D, L / 2 + 0.08, D + 0.012, 0.30, 0.315);          // jaladera
    p.cil('marco', L / 2, D * 0.42, 0.07, 0.525, 0.545, 8);
    p.c('marco', L / 2 - 0.008, D * 0.42 - 0.008, L / 2 + 0.008, D * 0.42 + 0.008, 0.545, 0.80);
    p.capa('luces').cil('luz', L / 2, D * 0.42, 0.125, 0.78, 0.98, 10, 0.085);    // pantalla
    p.charco('haloCalido', L / 2, D * 0.42, 0.53, 0.42); p.charco('haloCalido', L / 2, D + 0.25, 0.03, 0.85);
    p.c('telaAzul', 0.05, D * 0.70, 0.26, D - 0.05, 0.525, 0.555);                // un libro
  },
  escritorio(p, L, D, m = {}) {
    p.c('roble', 0, 0, L, D, 0.72, 0.76);
    p.c('roble', 0.02, 0.02, 0.46, D - 0.04, 0.42, 0.72);                         // cajonera
    for (const z of [0.52, 0.62]) p.c('marco', 0.14, D - 0.04, 0.34, D - 0.03, z, z + 0.012);
    for (const [u, v] of [[L - 0.08, 0.04], [L - 0.08, D - 0.075], [0.04, 0.04], [0.04, D - 0.075]]) p.c('negro', u, v, u + 0.04, v + 0.04, 0, 0.72);
    p.c('inox', L / 2 - 0.20, 0.32, L / 2 + 0.20, 0.46, 0.76, 0.772);             // teclado
    if (m.monitores) {                                                            // tres de 27″ en un solo brazo, con sus tableros: tickets, edificio y negocio
      for (const u of [L / 2 - 0.62, L / 2 + 0.62]) { p.c('negro', u - 0.13, 0.05, u + 0.13, 0.21, 0.76, 0.772); p.c('negro', u - 0.02, 0.07, u + 0.02, 0.09, 0.772, 1.10); }
      p.c('negro', L / 2 - 0.80, 0.07, L / 2 + 0.80, 0.09, 1.06, 1.10);
      for (let i = 0; i < 3; i++) { const a = L / 2 - 0.935 + i * 0.63; p.c('negro', a, 0.10, a + 0.61, 0.13, 0.90, 1.255); p.lam('monitores', [a + 0.006, 0.1315, 0.909], [0.598, 0, 0], [0, 0, 0.3364], tablero(i)); }
      p.charco('haloTele', L / 2, 0.34, 0.765, 0.9, 0.28);
      return silla(p, L / 2, D + 0.30, 'telaGris', 0);
    }
    p.c('negro', L / 2 - 0.11, 0.08, L / 2 + 0.11, 0.22, 0.76, 0.775);            // monitor
    p.c('negro', L / 2 - 0.02, 0.13, L / 2 + 0.02, 0.17, 0.775, 0.90);
    p.c('pantalla', L / 2 - 0.30, 0.13, L / 2 + 0.30, 0.155, 0.88, 1.24);
    p.cil('marco', L - 0.20, 0.16, 0.06, 0.76, 0.775, 12);                        // lámpara de escritorio
    p.cil('marco', L - 0.20, 0.16, 0.010, 0.775, 1.12, 6);
    p.capa('luces').cil('luz', L - 0.20, 0.16, 0.09, 1.08, 1.17, 12, 0.05);
    p.charco('haloCalido', L - 0.25, 0.28, 0.765, 0.55);
    for (let i = 0; i < 3; i++) p.c(LOMOS[i * 2], 0.52 + i * 0.035, 0.05, 0.55 + i * 0.035, 0.22, 0.76, 0.96 - i * 0.02);   // libros
    silla(p, L / 2, D + 0.30, 'telaGris', 0);
  },
  librero(p, L, D, m) {
    const tele = m.tele !== undefined, t0 = L / 2 - 0.50, t1 = L / 2 + 0.50;      // con `tele`, el centro del librero es una pantalla
    p.c('nogal', 0, 0, L, 0.02, 0, 2.0);
    p.c('nogal', 0, 0, 0.03, D, 0, 2.0); p.c('nogal', L - 0.03, 0, L, D, 0, 2.0);
    for (let i = 0; i < 6; i++) p.c('nogal', 0.03, 0, L - 0.03, D, i * 0.394, i * 0.394 + 0.03);
    for (let i = 0; i < 5; i++) {
      const z = i * 0.394 + 0.03;
      let u = 0.06;
      for (let j = 0; u < L - 0.16; j++) {                      // los libros van en bloques de dos o tres lomos
        const k = (i * 7 + j * 3) % 11, w = 0.07 + (k % 4) * 0.022;
        if (tele && (i === 2 || i === 3) && u + w > t0 - 0.03 && u < t1 + 0.03) { u = t1 + 0.04; continue; }
        if (k === 9) { p.cil('cantera', u + 0.08, D / 2, 0.055, z, z + 0.16, 8, 0.035); u += 0.20; continue; }       // un florero
        if (k === 5) { u += 0.12; continue; }
        p.c(LOMOS[k % 8], u, 0.05, u + w, D - 0.03, z, z + 0.20 + (k % 3) * 0.045);
        u += w + 0.005;
      }
    }
    if (tele) {
      p.c('negro', t0, D - 0.03, t1, D + 0.014, 0.86, 1.50);
      p.lam('tele', [t0 + 0.02, D + 0.018, 0.88], [t1 - t0 - 0.04, 0, 0], [0, 0, 0.60], escena(m.tele));
      p.charco('haloTele', L / 2, D + 0.9, 0.03, 1.3, 1.0);
    }
    p.capa('luces').c('luz', 0.04, D - 0.03, L - 0.04, D - 0.015, 1.955, 1.97);           // tira de LED bajo la repisa alta
    p.banio('haloCalido', [0.04, D - 0.01], [L - 0.04, D - 0.01], 1.95, 1.25);
  },
  // Clóset de piso a techo, con puertas. `plan` dice qué lleva cada módulo: doble · largo · cajones · comoda · zapatos · repisas · abrigos · limpieza.
  // `ciego`: tramo del final que queda detrás de otro clóset (el rincón de una L); se alcanza desde el módulo de al lado.
  closet(p, L, D, m) { corrida(p, L, D, m, m.mat || 'roble', ['doble', 'cajones', 'largo']); },
  // Torre suelta: un clóset de un solo uso (limpieza, blancos, abrigos)
  torre(p, L, D, m) { corrida(p, L, D, m, m.mat || 'roble', ['repisas']); },
  // Puente: gabinetes colgados sobre la cabecera, del maletero al techo. Abajo llevan la luz de lectura.
  puente(p, L, D, m) {
    const mat = m.mat || 'nogal', n = Math.max(1, Math.round(L / 0.68)), w = L / n;
    cuerpo(p, 0, L, D, MA, TOPE, mat);
    for (let i = 0; i < n; i++) {
      if (i) p.c('blanco', i * w - G / 2, G, i * w + G / 2, D - 0.02, MA, TOPE);
      modulo(p, i * w, (i + 1) * w, D, MA, TOPE, mat, i % 2 ? 'cajas' : 'blancos', i, false);
    }
    p.c('inox', 0, 0, L, 0.012, MA - 0.05, MA + 0.02);                                       // riel continuo de acero: de ahí cuelga
    p.capa('luces').c('luz', 0.04, D - 0.05, L - 0.04, D - 0.035, MA - 0.012, MA);
  },
  // Gabinete de pared, de z0 a z1. Con `barra`, lleva abajo un tubo para tender camisas.
  gabinete(p, L, D, m) {
    const mat = m.mat || 'roble', z0 = m.z0 || 1.40, z1 = m.z1 || MA, n = Math.max(1, Math.round(L / 0.50)), w = L / n;
    cuerpo(p, 0, L, D, z0, z1, mat);
    for (let i = 0; i < n; i++) {
      if (i) p.c('blanco', i * w - G / 2, G, i * w + G / 2, D - 0.02, z0, z1);
      modulo(p, i * w, (i + 1) * w, D, z0, z1, mat, m.lleva || 'blancos', i, z1 - z0 > 0.6);
    }
    if (m.barra) {
      p.c('inox', 0.03, D - 0.07, L - 0.03, D - 0.046, z0 - 0.09, z0 - 0.066);
      for (let i = 0; i < 3; i++) p.c('marco', 0.03 + i * (L - 0.08) / 2, D - 0.068, 0.05 + i * (L - 0.08) / 2, D - 0.048, z0 - 0.066, z0);
      for (let i = 0; i < 3; i++) p.fino ? prenda(p, COLORES_ROPA[i * 2], 0.165 + i * 0.20, D - 0.28, D + 0.13, z0 - 0.84, z0 - 0.148, i) : p.c(COLORES_ROPA[i * 2], 0.14 + i * 0.20, D - 0.30, 0.19 + i * 0.20, D + 0.12, z0 - 0.80, z0 - 0.10);
    }
  },
  cuna(p, L, D) {
    for (const [u, v] of [[0, 0], [L - 0.05, 0], [0, D - 0.05], [L - 0.05, D - 0.05]]) p.c('roble', u, v, u + 0.05, v + 0.05, 0, 0.95);
    p.c('blanco', 0.03, 0.03, L - 0.03, D - 0.03, 0.38, 0.44);
    p.c('tela', 0.05, 0.05, L - 0.05, D - 0.05, 0.44, 0.52);
    p.c('telaVerde', 0.05, D * 0.45, L * 0.6, D - 0.05, 0.52, 0.535);
    for (let i = 1; i < 9; i++) { const u = i * L / 9; p.c('blanco', u, 0, u + 0.02, 0.03, 0.44, 0.92); p.c('blanco', u, D - 0.03, u + 0.02, D, 0.44, 0.92); }
    p.c('roble', 0, 0, L, 0.04, 0.90, 0.95); p.c('roble', 0, D - 0.04, L, D, 0.90, 0.95);
    p.c('blanco', 0, 0, 0.03, D, 0.44, 0.95); p.c('blanco', L - 0.03, 0, L, D, 0.44, 0.95);
  },
  comoda(p, L, D) {
    p.c('nogal', 0, 0, L, D, 0.08, 0.86); p.c('roble', -0.01, 0, L + 0.01, D + 0.01, 0.86, 0.89);
    patas(p, 'negro', L, D, 0.08, 0.04, 0.04);
    for (let i = 0; i < 3; i++) { p.c('negro', 0.02, D, L - 0.02, D + 0.004, 0.10 + i * 0.25, 0.105 + i * 0.25); p.c('marco', L / 2 - 0.12, D, L / 2 + 0.12, D + 0.014, 0.22 + i * 0.25, 0.235 + i * 0.25); }
    p.capa('luces').cil('luz', L - 0.22, D / 2, 0.11, 1.05, 1.23, 12, 0.07); p.cil('marco', L - 0.22, D / 2, 0.012, 0.89, 1.06, 6);
    p.charco('haloCalido', L - 0.22, D / 2, 0.895, 0.5);
  },

  // ── Baño ──────────────────────────────────────────────────────────────────
  regadera(p, L, D, m) {
    p.c('piedra', 0, 0, L, D, 0.0, 0.03);
    for (const r of [[0, 0, L, 0.012], [0, 0.012, 0.012, D], [L - 0.012, 0.012, L, D]]) p.c('azulejo', ...r, 0.03, 2.43, [0, 0, 0.03]);   // lambrín en los tres muros: seis hiladas enteras de 40 sobre el plato
    if (m && m.canal) { const u = m.canal === 'fin' ? L - 0.075 : 0.012; p.c('inox', u, 0.10, u + 0.063, D - 0.10, 0.03, 0.036); p.c('negro', u + 0.012, 0.12, u + 0.051, D - 0.12, 0.034, 0.038); }   // canal contra el muro técnico: el agua se va por el muro, no por la losa
    else p.c('negro', L / 2 - 0.30, D / 2 - 0.035, L / 2 + 0.30, D / 2 + 0.035, 0.03, 0.034);   // coladera lineal
    p.c('vidrio', 0, D - 0.015, L * 0.62, D - 0.005, 0.03, 2.05);
    p.c('marco', 0, D - 0.02, L * 0.62, D, 2.05, 2.08); p.c('marco', L * 0.62 - 0.02, D - 0.02, L * 0.62, D, 0.03, 2.05);
    p.c('marco', L / 2 - 0.012, 0.012, L / 2 + 0.012, 0.04, 1.0, 2.18);
    p.c('marco', L / 2 - 0.012, 0.012, L / 2 + 0.012, 0.30, 2.16, 2.18);
    p.cil('marco', L / 2, 0.30, 0.11, 2.13, 2.16, 16);                 // regadera de lluvia
    p.c('marco', L / 2 - 0.05, 0.012, L / 2 + 0.05, 0.03, 1.02, 1.12);
    p.c('cantera', 0.06, 0.012, 0.36, 0.09, 1.15, 1.19);               // repisa
    p.capa('luces').c('luz', 0.06, 0.012, 0.36, 0.022, 1.40, 1.412); p.banio('haloCalido', [0.0, 0.014], [0.42, 0.014], 1.40, 1.05);   // nicho iluminado
    p.charco('haloCalido', L / 2, D / 2, 0.035, 0.75);
    p.c('blanco', 0.10, 0.03, 0.15, 0.08, 1.19, 1.36); p.c('telaVerde', 0.19, 0.03, 0.24, 0.08, 1.19, 1.33);
  },
  lavabo(p, L, D) {
    p.c('nogal', 0.02, 0.02, L - 0.02, D - 0.03, 0.30, 0.80);
    p.c('negro', 0.02, D - 0.03, L - 0.02, D - 0.026, 0.55, 0.555);
    p.c('cuarzo', 0, 0, L, D, 0.80, 0.84);
    p.cil('blanco', L / 2, D * 0.55, 0.18, 0.84, 0.96, 12, 0.20);      // ovalín sobre cubierta
    p.cil('cuarzo', L / 2, D * 0.55, 0.165, 0.945, 0.962, 12);
    p.c('marco', L / 2 - 0.012, 0.05, L / 2 + 0.012, 0.075, 0.84, 1.10);   // monomando
    p.c('marco', L / 2 - 0.012, 0.05, L / 2 + 0.012, 0.22, 1.08, 1.10);
    {                                                                  // el espejo es la puerta de un botiquín de 13 cm
      const q = p.capa('puertas'), a = p.capa('abierto'), f = 0.13, n = L > 0.55 ? 2 : 1, w = (L - 0.06) / n;
      p.c('marco', 0.03, 0, L - 0.03, 0.015, 1.10, 1.95);
      p.c('blanco', 0.03, 0.015, 0.045, f, 1.10, 1.95); p.c('blanco', L - 0.045, 0.015, L - 0.03, f, 1.10, 1.95);
      p.c('blanco', 0.045, 0.015, L - 0.045, f, 1.10, 1.115); p.c('blanco', 0.045, 0.015, L - 0.045, f, 1.935, 1.95);
      q.c('marco', 0.03, f, L - 0.03, f + 0.004, 1.10, 1.95); q.c('espejo', 0.045, f + 0.004, L - 0.045, f + 0.010, 1.115, 1.935);
      for (let i = 0; i < n; i++) {
        const u = i === 0 ? 0.03 : L - 0.045;
        a.c('espejo', u, f, u + 0.015, f + w - 0.01, 1.10, 1.95);
        for (let k = 0; k < 3; k++) a.c('inox', i === 0 ? 0.045 : L - 0.07, f - 0.035, i === 0 ? 0.07 : L - 0.045, f + 0.008, 1.17 + k * 0.33, 1.21 + k * 0.33);
      }
      for (let j = 0; j < 3; j++) {
        const z = 1.115 + j * 0.275; if (j) a.c('blanco', 0.045, 0.015, L - 0.045, f - 0.01, z - 0.012, z);
        for (let i = 0, u = 0.07; u < L - 0.12; i++, u += 0.075) a.cil(COLORES_PRODUCTO[(i + j * 2) % 6], u + 0.02, 0.07, 0.022, z, z + 0.09 + ((i + j) % 3) * 0.035, 8);
      }
      p.capa('luzMueble').c('ledMueble', 0.05, f - 0.02, L - 0.05, f - 0.01, 1.92, 1.93);
    }
    p.capa('luces').c('luz', 0.05, 0.0, L - 0.05, 0.05, 1.96, 1.99);
    p.lam('haloCalido', [-0.20, 0.004, 0.95], [L + 0.40, 0, 0], [0, 0, 1.25], HALO.charco);   // espejo retroiluminado
    p.charco('haloCalido', L / 2, D / 2, 0.845, L / 2 + 0.1, D / 2 + 0.1);
    p.capa('luces').c('luz', 0.03, D - 0.045, L - 0.03, D - 0.03, 0.30, 0.315); p.charco('haloCalido', L / 2, D, 0.03, L / 2 + 0.1, 0.35);   // mueble flotado
    p.c('tela', L - 0.14, D - 0.02, L - 0.02, D + 0.01, 0.42, 0.78);   // toalla de manos
  },
  wc(p, L, D, m) {
    if (m && m.suspendido) {                                          // colgado: el tanque va dentro del muro y el piso queda libre para limpiar
      p.c('blanco', L / 2 - 0.17, 0, L / 2 + 0.17, D - 0.19, 0.10, 0.41);
      p.cil('blanco', L / 2, D - 0.19, 0.17, 0.10, 0.41, 12);
      p.cil('cuarzo', L / 2, D - 0.22, 0.18, 0.41, 0.435, 12);
      p.c('inox', L / 2 - 0.12, 0, L / 2 + 0.12, 0.012, 0.98, 1.13);   // placa de descarga: por aquí se le da servicio al tanque
      p.cil('marco', L / 2 + 0.30, 0.05, 0.05, 0.62, 0.74, 10);
      return;
    }
    p.c('blanco', L / 2 - 0.19, 0, L / 2 + 0.19, 0.17, 0.38, 0.82);
    p.c('marco', L / 2 - 0.04, 0.06, L / 2 + 0.04, 0.11, 0.82, 0.83);
    p.c('blanco', L / 2 - 0.16, 0.15, L / 2 + 0.16, D - 0.20, 0.06, 0.40);
    p.cil('blanco', L / 2, D - 0.21, 0.185, 0.06, 0.40, 12);
    p.cil('cuarzo', L / 2, D - 0.24, 0.195, 0.40, 0.43, 12);
    p.cil('marco', L / 2 + 0.30, 0.05, 0.05, 0.62, 0.74, 10);          // papel
  },

  // ── Cocina ────────────────────────────────────────────────────────────────
  // Despensa de piso a techo. La columna del final (60 cm) lleva el horno y el microondas empotrados; las demás, entrepaños.
  alacena(p, L, D, m) {
    const mat = m.mat || 'roble', ab = p.capa('abierto'), h = L - 0.60, n = Math.max(1, Math.round(h / 0.45)), w = h / n;
    casco(p, L, D, mat);
    for (let i = 0; i < n; i++) {
      const a = i * w, b = a + w;
      p.c('blanco', b - G / 2, G, b + G / 2, D - 0.02, ZO, TOPE);
      cajones(p, a, b, D, ZO + G, 0.50, mat, 1, 0); p.c('blanco', a + G, G, b - G, D - 0.02, 0.50 - G, 0.50);         // cajón hondo: garrafones y ollas
      modulo(p, a, b, D, 0.50, MA, mat, 'despensa', i);
      modulo(p, a, b, D, MA, TOPE, mat, 'cajas', i + 1, false);
    }
    // columna de hornos
    cajones(p, h, L, D, ZO + G, 0.56, mat, 1, -1);
    p.c('negro', h + G, G, L - G, D - 0.02, 0.56, 1.66);
    p.c('pantalla', h + 0.02, D - 0.02, L - 0.02, D - 0.004, 0.58, 1.17); p.c('inox', h + 0.05, D - 0.004, L - 0.05, D + 0.026, 1.085, 1.10);   // horno
    p.c('pantalla', h + 0.02, D - 0.02, L - 0.02, D - 0.004, 1.22, 1.62); p.c('inox', L - 0.07, D - 0.004, L - 0.055, D + 0.022, 1.27, 1.57);   // microondas
    modulo(p, h, L, D, 1.66, MA, mat, 'repisas', 2);
    modulo(p, h, L, D, MA, TOPE, mat, 'cajas', 0, false);
  },
  cocina(p, L, D, m, ctx) {
    const b = L - 0.62;                                        // tramo bajo; el resto es el refrigerador
    p.c('negro', 0, 0.06, b, D - 0.07, 0, 0.10);
    p.c('nogal', 0, 0.02, b, D - 0.03, 0.10, 0.86);
    const n = Math.max(2, Math.round(b / 0.5));
    for (let i = 0; i < n; i++) {                              // frentes: puertas y jaladeras de bronce
      if (i) p.c('negro', i * b / n - 0.003, D - 0.03, i * b / n + 0.003, D - 0.027, 0.10, 0.86);
      p.c('marco', (i + 0.5) * b / n - 0.10, D - 0.03, (i + 0.5) * b / n + 0.10, D - 0.014, 0.775, 0.79);
    }
    p.c('cuarzo', 0, 0, b, D, 0.86, 0.90);
    p.c('azulejo', 0, 0, b + 0.03, 0.012, 0.90, 1.50, [0, 0, 0.90]);  // salpicadero: pieza y media de 40, y la media sale de la misma pieza
    p.c('nogal', 0, 0, b, 0.34, 1.50, 2.30);                   // alacenas altas
    for (let i = 1; i < n; i++) p.c('negro', i * b / n - 0.003, 0.34, i * b / n + 0.003, 0.343, 1.50, 2.30);
    p.capa('luces').c('luz', 0.05, 0.05, b - 0.05, 0.10, 1.488, 1.50);   // luz bajo alacena
    p.banio('haloCalido', [0.05, 0.016], [b - 0.05, 0.016], 1.49, 0.90); p.charco('haloCalido', b / 2, 0.36, 0.905, b / 2, 0.34);
    p.capa('luces').c('luz', 0.05, D - 0.075, b - 0.05, D - 0.06, 0.10, 0.115);              // tira en el zoclo
    p.charco('haloCalido', b / 2, D + 0.05, 0.03, b / 2, 0.40);
    p.c('inox', 0.29, 0.14, 1.06, D - 0.12, 0.895, 0.906);     // tarja doble, toda dentro de su mueble: no invade el lavavajillas
    p.c('negro', 0.31, 0.16, 0.66, D - 0.14, 0.900, 0.908); p.c('negro', 0.69, 0.16, 1.04, D - 0.14, 0.900, 0.908);
    p.c('marco', 0.665, 0.06, 0.685, 0.085, 0.90, 1.20); p.c('marco', 0.665, 0.06, 0.685, 0.26, 1.18, 1.20);
    p.c('inox', b - 0.62, D - 0.035, b - 0.02, D - 0.02, 0.13, 0.85);  // lavavajillas
    p.cil('inox', b - 0.50, 0.22, 0.075, 0.90, 1.08, 14, 0.06); p.cil('negro', b - 0.50, 0.22, 0.03, 1.08, 1.11, 8);   // hervidor
    p.c('roble', b - 0.33, 0.10, b - 0.05, 0.14, 0.90, 1.18);  // tabla de picar recargada
    for (let i = 0; i < 3; i++) p.cil(['telaVerde', 'cantera', 'telaTerra'][i], 0.10 + i * 0.09, 0.14, 0.035, 0.90, 1.02 + i * 0.03, 10);   // frascos
    p.c('inox', b + 0.01, 0, L, D + 0.04, 0, 1.92);            // refrigerador
    p.c('negro', b + 0.30, D + 0.04, b + 0.315, D + 0.05, 0.10, 1.90);
    p.c('marco', b + 0.25, D + 0.04, b + 0.265, D + 0.075, 0.75, 1.45); p.c('marco', b + 0.35, D + 0.04, b + 0.365, D + 0.075, 0.75, 1.45);
    if (techo(ctx) > 2.6) {                                    // sobre el refrigerador, hasta el techo: charolas, tablas y lo que se usa poco
      const t = techo(ctx) - 0.01;
      cuerpo(p, b + 0.01, L, D, 1.95, t, 'nogal'); modulo(p, b + 0.01, L, D, 1.95, t, 'nogal', 'repisas', 1);
    }
  },
  isla(p, L, D, m, ctx) {
    p.c('nogal', 0, 0.14, L, D - 0.14, 0, 0.88);
    p.c('negro', 0.02, 0.16, L - 0.02, D - 0.16, 0, 0.07);
    p.c('cuarzo', -0.02, 0, L, D, 0.88, 0.93);
    p.c('pantalla', L / 2 - 0.10, D / 2 - 0.26, L / 2 + 0.66, D / 2 + 0.26, 0.93, 0.938);   // parrilla de inducción
    for (const [du, dv] of [[0.08, -0.12], [0.48, -0.12], [0.08, 0.12], [0.48, 0.12]]) p.cil('inox', L / 2 + du, D / 2 + dv, 0.085, 0.938, 0.942, 10);
    p.cil('cantera', 0.42, D / 2, 0.15, 0.93, 0.99, 12, 0.20);                              // frutero
    for (let i = 0; i < 5; i++) p.esf(['fuego', 'oro', 'hoja2', 'telaTerra', 'oro'][i], 0.42 + Math.cos(i * 1.26) * 0.08, D / 2 + Math.sin(i * 1.26) * 0.08, 1.02, 0.045, undefined, 0);
    for (const u of [0.42, 1.07, 1.72]) { if (u < L - 0.2) { banco(p, u, -0.26); banco(p, u, D + 0.26); } }
    const t = techo(ctx);
    for (const u of [L * 0.22, L * 0.5, L * 0.78]) colgante(p, u, D / 2, t, 1.78, 0.12, 'marco', 0.935);
    p.capa('luces').c('luz', 0.04, 0.145, L - 0.04, 0.16, 0.075, 0.09); p.capa('luces').c('luz', 0.04, D - 0.16, L - 0.04, D - 0.145, 0.075, 0.09);   // zoclo flotado
    p.charco('haloCalido', L / 2, D / 2, 0.03, L / 2 + 0.35, D / 2 + 0.45);
  },
  lavadoras(p, L, D) {
    for (const z of [0, 0.87]) {
      p.c('blanco', 0, 0, L, D, z, z + 0.85);
      p.disco('inox', L / 2, D + 0.005, z + 0.40, 0.20, 0.02, 'v');
      p.disco('pantalla', L / 2, D + 0.012, z + 0.40, 0.155, 0.02, 'v');
      p.c('pantalla', 0.06, D, L - 0.06, D + 0.008, z + 0.72, z + 0.80);
    }
    // encima de la torre, gabinete hasta el techo: detergentes a la mano y blancos arriba
    cuerpo(p, 0, L, D, 1.76, TOPE, 'roble'); p.c('blanco', G, G, L - G, D - 0.02, MA - G, MA);
    modulo(p, 0, L, D, 1.76, MA, 'roble', 'despensa', 1); modulo(p, 0, L, D, MA, TOPE, 'roble', 'blancos', 0, false);
  },

  // ── Estancia ──────────────────────────────────────────────────────────────
  tapete(p, L, D, m) {
    p.c(m.color || 'tela', 0, 0, L, D, 0.012, 0.020);
    if (!m.liso) { const o = m.orilla || 'telaGris'; p.c(o, 0.14, 0.14, L - 0.14, 0.19, 0.020, 0.023); p.c(o, 0.14, D - 0.19, L - 0.14, D - 0.14, 0.020, 0.023); p.c(o, 0.14, 0.19, 0.19, D - 0.19, 0.020, 0.023); p.c(o, L - 0.19, 0.19, L - 0.14, D - 0.19, 0.020, 0.023); }
  },
  sofa(p, L, D, m) {
    const t = m.tela || 'telaGris';
    p.c('nogal', 0.02, 0.02, L - 0.02, D - 0.02, 0.06, 0.12);
    patas(p, 'marco', L, D, 0.06, 0.05, 0.05);
    p.c(t, 0, 0, L, D, 0.12, 0.38);
    p.c(t, 0, 0, L, 0.20, 0.38, 0.82);
    p.c(t, 0, 0, 0.16, D, 0.38, 0.64); p.c(t, L - 0.16, 0, L, D, 0.38, 0.64);
    const n = Math.max(1, Math.round((L - 0.32) / 0.8)), w = (L - 0.36) / n;
    for (let i = 0; i < n; i++) {
      p.c('tela', 0.18 + i * w, 0.22, 0.16 + (i + 1) * w, D - 0.01, 0.38, 0.50);            // asiento
      p.c('tela', 0.20 + i * w, 0.20, 0.14 + (i + 1) * w, 0.37, 0.50, 0.80);                // respaldo
    }
    p.c('telaTerra', 0.20, 0.34, 0.58, 0.46, 0.50, 0.84);                                   // cojines
    p.c('telaVerde', L - 0.62, 0.34, L - 0.22, 0.46, 0.50, 0.82);
    if (n > 2) p.c('telaAzul', L / 2 - 0.18, 0.35, L / 2 + 0.18, 0.46, 0.50, 0.78);
    p.c('telaVerde', L - 0.17, 0.30, L + 0.005, D - 0.10, 0.50, 0.655);                     // manta sobre el brazo
  },
  sillon(p, L, D) {
    p.c('telaVerde', 0, 0, L, D, 0.16, 0.40);
    p.c('telaVerde', 0, 0, L, 0.16, 0.40, 0.80);
    p.c('nogal', 0, 0, 0.07, D, 0.16, 0.62); p.c('nogal', L - 0.07, 0, L, D, 0.16, 0.62);   // brazos de madera
    p.c('tela', 0.09, 0.18, L - 0.09, D - 0.02, 0.40, 0.48);
    p.c('tela', 0.12, 0.16, L - 0.12, 0.29, 0.48, 0.76);
    patas(p, 'nogal', L, D, 0.16, 0.05, 0.05);
  },
  mesaCentro(p, L, D) {
    p.c('roble', 0, 0, L, D, 0.36, 0.40);
    p.c('roble', 0.06, 0.06, L - 0.06, D - 0.06, 0.12, 0.14);
    patas(p, 'marco', L, D, 0.36, 0.03, 0.05);
    p.c('telaAzul', L * 0.16, D * 0.56, L * 0.56, D * 0.82, 0.40, 0.425); p.c('tela', L * 0.20, D * 0.60, L * 0.52, D * 0.80, 0.425, 0.445);
    p.cil('cantera', L * 0.70, D * 0.28, 0.06, 0.40, 0.58, 12, 0.04);                       // florero
    const q = p.capa('vegetacion'); q.esf('hoja2', L * 0.70, D * 0.28, 0.70, 0.12); q.esf('hoja3', L * 0.70 + 0.05, D * 0.28 - 0.04, 0.80, 0.08);
  },
  tv(p, L, D, m) {
    p.c('nogal', 0, 0, L, 0.40, 0.22, 0.52);                                                // credenza flotada
    for (let i = 1; i < 3; i++) p.c('negro', i * L / 3 - 0.003, 0.40, i * L / 3 + 0.003, 0.403, 0.22, 0.52);
    p.c('nogal', 0.04, 0, L - 0.04, 0.025, 0.60, 2.05);                                     // panel de madera
    p.c('pantalla', 0.08, 0.025, L - 0.08, 0.055, 0.95, 1.72);
    p.lam('tele', [0.095, 0.058, 0.965], [L - 0.19, 0, 0], [0, 0, 0.74], escena(m.escena || 0));    // la tele, encendida
    p.c('negro', L / 2 - 0.40, 0.10, L / 2 + 0.40, 0.19, 0.52, 0.60);                       // barra de sonido
    p.c('telaTerra', 0.10, 0.10, 0.32, 0.30, 0.52, 0.55); p.c('tela', 0.12, 0.12, 0.30, 0.28, 0.55, 0.575);
    p.cil('cantera', L - 0.18, 0.20, 0.07, 0.52, 0.72, 12, 0.05);
    p.capa('luces').c('luz', 0.06, 0.03, L - 0.06, 0.05, 0.535, 0.55);                       // tira de LED bajo la credenza
    p.charco('haloCalido', L / 2, 0.30, 0.03, L / 2 + 0.25, 0.55);
    p.charco('haloTele', L / 2, 1.5, 0.03, 1.7, 1.4);                                        // el resplandor de la pantalla en el piso
    p.lam('haloTele', [-0.45, 0.027, 0.45], [L + 0.9, 0, 0], [0, 0, 1.9], HALO.charco);      // y en el muro, detrás
  },
  // Muro de tele: un solo mueble de piso a techo. Al centro la pantalla, en su nicho; abajo cajones, arriba gabinetes
  // y a los lados torres. `torres: [a, b]` son los anchos de la torre de cada extremo; `libre: [bool, bool]`, si va abierta.
  muebleTele(p, L, D, m) {
    const mat = m.mat || 'nogal', [ta, tb] = m.torres || [0, 0], libre = m.libre || [], b0 = ta, b1 = L - tb, zc = 0.62, zn = 1.80;
    casco(p, L, D, mat);
    const torre = (a, b, abierta, k) => {
      if (b - a < 0.05) return;
      p.c(mat, a === 0 ? b - G : a, G, a === 0 ? b : a + G, D - 0.02, ZO, TOPE);
      if (abierta) {                                                   // columna abierta: libros y recuerdos, con su luz
        dentro(p, a, b, D, ZO + G, MA - G, 'libros', k);
        p.capa('luces').c('luz', a + G, D - 0.05, a + G + 0.012, D - 0.036, ZO + 0.06, MA - 0.04);
        p.lam('haloCalido', [a + G, G + 0.004, ZO], [b - a - 2 * G, 0, 0], [0, 0, MA - ZO], HALO.charco);
      } else {
        const n = Math.max(1, Math.round((b - a) / 0.45)), w = (b - a) / n;
        for (let i = 0; i < n; i++) {
          if (i) p.c('blanco', a + i * w - G / 2, G, a + i * w + G / 2, D - 0.02, ZO, MA);
          modulo(p, a + i * w, a + (i + 1) * w, D, ZO + G, MA, mat, (i + k) % 2 ? 'libros' : 'repisas', i + k);
        }
      }
      modulo(p, a, b, D, MA, TOPE, mat, 'cajas', k, false);
    };
    torre(0, ta, libre[0], 0); torre(b1, L, libre[1], 1);
    // bajo la pantalla: dos filas de cajones
    const n = Math.max(1, Math.round((b1 - b0) / 0.60)), w = (b1 - b0) / n, c = (b0 + b1) / 2;
    for (let i = 0; i < n; i++) cajones(p, b0 + i * w, b0 + (i + 1) * w, D, ZO + G, zc - 0.03, mat, 2, i === 0 ? 1 : -1);
    p.c('roble', b0, G, b1, D, zc - 0.03, zc);                                              // cubierta
    // el nicho de la pantalla, forrado de madera
    p.c(mat, b0, G, b1, G + 0.012, zc, zn); p.c(mat, b0, G, b1, D - 0.02, zn, zn + G);
    const tw = Math.min(b1 - b0 - 0.12, m.ancho || 1.30), th = tw * 0.5625, tz = (zc + zn) / 2 + 0.04 - th / 2;
    p.c('pantalla', c - tw / 2, G + 0.012, c + tw / 2, G + 0.045, tz, tz + th);
    p.lam('tele', [c - tw / 2 + 0.012, G + 0.048, tz + 0.012], [tw - 0.024, 0, 0], [0, 0, th - 0.024], escena(m.tele || 0));
    p.c('negro', c - tw * 0.32, 0.10, c + tw * 0.32, 0.19, zc, zc + 0.07);                   // barra de sonido
    p.cil('cantera', b0 + 0.09, D * 0.55, 0.045, zc, zc + 0.20, 10, 0.03);
    p.capa('luces').c('luz', b0 + 0.03, G + 0.014, b1 - 0.03, G + 0.028, zn - 0.014, zn);   // tira arriba del nicho
    p.lam('haloCalido', [b0, G + 0.014, zn], [b1 - b0, 0, 0], [0, 0, -0.55], HALO.cono);
    p.lam('haloTele', [b0, G + 0.016, zc], [b1 - b0, 0, 0], [0, 0, zn - zc], HALO.charco);
    p.charco('haloTele', c, D + 1.0, 0.03, 1.5, 1.2);
    // sobre la pantalla: gabinetes abatibles y maletero
    for (let i = 0; i < n; i++) {
      const a = b0 + i * w, b = a + w;
      if (i) for (const [z0, z1] of [[zn + G, TOPE]]) p.c('blanco', a - G / 2, G, a + G / 2, D - 0.02, z0, z1);
      modulo(p, a, b, D, zn + G, MA, mat, 'blancos', i, false); modulo(p, a, b, D, MA, TOPE, mat, 'cajas', i + 2, false);
    }
  },
  // Repisa de llegada: flotada, con un cajón para llaves y correo
  repisa(p, L, D) {
    p.c('nogal', 0, 0, L, D, 0.88, 1.00); p.c('negro', 0.01, D, L - 0.01, D + 0.002, 0.935, 0.94);
    p.c('marco', L / 2 - 0.08, D, L / 2 + 0.08, D + 0.014, 0.955, 0.97);
    p.cil('cantera', L - 0.16, D / 2, 0.06, 1.00, 1.025, 12);                               // charola de llaves
    p.capa('luces').c('luz', 0.03, 0.01, L - 0.03, 0.025, 0.868, 0.88); p.charco('haloCalido', L / 2, D + 0.15, 0.03, L / 2 + 0.2, 0.45);
  },
  // Tele colgada en el muro, sin mueble
  tvMuro(p, L, D, m) {
    const z0 = m.z0 || 1.05, h = L * 0.5625;
    p.c('pantalla', 0, 0, L, 0.04, z0, z0 + h);
    p.lam('tele', [0.015, 0.043, z0 + 0.015], [L - 0.03, 0, 0], [0, 0, h - 0.03], escena(m.escena || 0));
    p.charco('haloTele', L / 2, 1.1, 0.03, 1.4, 1.1);
    p.lam('haloTele', [-0.35, 0.006, z0 - 0.35], [L + 0.7, 0, 0], [0, 0, h + 0.7], HALO.charco);
  },
  consola(p, L, D) {
    p.c('roble', 0, 0, L, D, 0.80, 0.84);
    patas(p, 'marco', L, D, 0.80, 0.03, 0.02);
    p.c('marco', 0.06, 0, L - 0.06, 0.015, 1.05, 1.95); p.c('espejo', 0.08, 0.015, L - 0.08, 0.02, 1.07, 1.93);   // espejo de entrada
    p.c('roble', 0.10, 0.03, 0.45, D - 0.03, 0.84, 1.03);          // un paquete esperando
    p.cil('cantera', L - 0.22, D / 2, 0.09, 0.84, 0.87, 14);       // charola de llaves
    p.capa('luces').cil('luz', L - 0.52, D / 2, 0.08, 1.02, 1.16, 12, 0.05); p.cil('marco', L - 0.52, D / 2, 0.010, 0.84, 1.03, 6);
    p.charco('haloCalido', L - 0.52, D / 2, 0.845, 0.45); p.charco('haloCalido', L / 2, D + 0.3, 0.03, 0.9);
  },
  cortina(p, L, D, m) {
    const alto = m.alto || 2.82, n = m.pliegues || 6;
    p.c('marco', 0, 0.03, L, 0.05, alto, alto + 0.025);
    for (const lado of m.doble ? [0, 1] : [0]) for (let i = 0; i < n; i++) {
      const u = lado ? L - 0.03 - (i + 1) * 0.055 : 0.03 + i * 0.055;
      p.c(m.tela || 'tela', u, i % 2 ? 0.015 : 0.045, u + 0.05, i % 2 ? 0.055 : 0.085, 0.03, alto);
    }
  },
  // Cuadro digital: marco delgado y la obra. Si el renglón trae `obra`, es una casilla fija de la galería;
  // en los departamentos no la trae: construir.js le pone una distinta a cada uno.
  cuadro(p, L, D, m) {
    const z0 = m.z0 || 1.25, z1 = m.z1 || 1.95;
    p.c(m.marco || 'negro', 0, 0, L, 0.028, z0, z1);
    p.c('blanco', 0.018, 0.028, L - 0.018, 0.031, z0 + 0.018, z1 - 0.018);
    if (m.obra !== undefined) p.lam('arte', [0.05, 0.034, z0 + 0.05], [L - 0.10, 0, 0], [0, 0, z1 - z0 - 0.10], galeria(m.obra));
    p.banio('haloCalido', [-0.22, 0.006], [L + 0.22, 0.006], z1 + 0.60, z0 - 0.35);          // bañador desde el plafón: enciende el muro, no deslava la obra
  },
  // El cuadro con el código QR de verdad (motor/qr.js). Marco delgado, sin vidrio que refleje, y un bañador para leerlo de noche
  cuadroAyuda(p, L) {
    const z0 = CUADRO.centro - CUADRO.alto / 2, z1 = z0 + CUADRO.alto, e = 0.012;
    p.c('blanco', 0, 0, L, 0.018, z0, z1); for (const [a, b, c, d] of [[-e, z0 - e, L + e, z0], [-e, z1, L + e, z1 + e], [-e, z0, 0, z1], [L, z0, L + e, z1]]) p.c('negro', a, 0, c, 0.026, b, d);
    p.lam('ayuda', [0, 0.0195, z0], [L, 0, 0], [0, 0, z1 - z0], [0, 0, 1, 1]);
    p.banio('haloCalido', [-0.20, 0.006], [L + 0.20, 0.006], z1 + 0.55, z0 - 0.30);
  },
  planta(p, L, D, m) {
    const alto = m.alto || 1.45, r = Math.min(L, D) / 2;
    p.cil(m.maceta || 'cantera', L / 2, D / 2, r * 0.72, 0, 0.42, 16, r * 0.92);
    p.cil('tierra', L / 2, D / 2, r * 0.84, 0.40, 0.425, 14);
    const q = p.capa('vegetacion');
    q.cil('tronco', L / 2, D / 2, 0.018, 0.42, alto * 0.62, 6);
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05, rr = r * (0.9 + (i % 3) * 0.25);
      q.esf(i % 2 ? 'hoja' : 'hoja2', L / 2 + Math.cos(a) * rr * 0.75, D / 2 + Math.sin(a) * rr * 0.75, alto * (0.55 + (i % 3) * 0.16), r * 0.95, [1, 0.55, 1], 0);
    }
    q.esf('hoja2', L / 2, D / 2, alto, r * 0.8, [1, 0.7, 1]);
  },
  lamparaPie(p, L, D) {
    p.cil('marco', L / 2, D / 2, 0.14, 0, 0.025, 16);
    p.cil('marco', L / 2, D / 2, 0.012, 0.025, 1.50, 6);
    p.capa('luces').cil('luz', L / 2, D / 2, 0.19, 1.42, 1.72, 16, 0.13);
    p.charco('haloCalido', L / 2, D / 2, 0.03, 1.35);
  },
  espejo(p, L, D, m) {
    p.c('marco', 0, 0, L, 0.02, m.z0 || 0.25, m.z1 || 2.05);
    p.c('espejo', 0.025, 0.02, L - 0.025, 0.026, (m.z0 || 0.25) + 0.025, (m.z1 || 2.05) - 0.025);
  },

  // ── Terraza y exterior ────────────────────────────────────────────────────
  camastro(p, L, D) {
    p.c('nogal', 0.02, 0.02, L - 0.02, D - 0.02, 0.26, 0.30);
    p.c('tela', 0.04, 0.06, L - 0.04, D - 0.04, 0.30, 0.39);
    p.c('nogal', 0.02, 0, L - 0.02, 0.04, 0.30, 0.78);
    p.c('tela', 0.05, 0.04, L - 0.05, 0.12, 0.39, 0.74);
    p.c('telaTerra', L * 0.25, 0.10, L * 0.75, 0.20, 0.39, 0.66);
    p.c('nogal', 0.0, 0.04, 0.04, D - 0.04, 0.30, 0.56); p.c('nogal', L - 0.04, 0.04, L, D - 0.04, 0.30, 0.56);
    patas(p, 'nogal', L, D, 0.26, 0.04, 0.03);
  },
  mesaRedonda(p, L, D) {
    p.cil('marco', L / 2, D / 2, L * 0.3, 0, 0.02, 10);
    p.cil('marco', L / 2, D / 2, 0.025, 0.02, 0.52, 6);
    p.cil('roble', L / 2, D / 2, L / 2, 0.52, 0.55, 16);
    p.cil('blanco', L / 2 + 0.08, D / 2 - 0.05, 0.04, 0.55, 0.64, 10);
  },
  bebedero(p, L, D) {
    p.c('inox', 0, 0, L, D, 0, 0.16);
    p.c('agua', 0.03, 0.03, L - 0.03, D - 0.03, 0.16, 0.165);
  },
  maceta(p, L, D) {
    p.cil('cantera', L / 2, D / 2, L * 0.36, 0, 0.48, 16, L * 0.46);
    const q = p.capa('vegetacion');
    q.esf('hoja', L / 2, D / 2, 0.82, L * 0.62, [1, 1.15, 1]);
    q.esf('hoja2', L / 2 + 0.12, D / 2 - 0.08, 1.05, L * 0.42);
    q.esf('hoja3', L / 2 - 0.10, D / 2 + 0.08, 1.12, L * 0.30);
  },
  jardinera(p, L, D, m) {
    const h = m.alto || 0.45;
    p.c('cantera', 0, 0, L, D, 0, h - 0.06);
    p.c('tierra', 0.06, 0.06, L - 0.06, D - 0.06, h - 0.06, h - 0.02);
    if (p.fino) { tierraViva(p, 0.07, 0.07, L - 0.07, D - 0.07, h - 0.022, Math.round(L * 7 + D * 3)); for (const r of [[-0.02, -0.02, L + 0.02, 0.06], [-0.02, D - 0.06, L + 0.02, D + 0.02], [-0.02, 0.06, 0.06, D - 0.06], [L - 0.06, 0.06, L + 0.02, D - 0.06]]) p.c('cantera', ...r, h - 0.055, h); }          // remate con vuelo
    const q = p.capa('vegetacion');
    const largo = Math.max(L, D), alLargo = L >= D, n = Math.max(1, Math.floor(largo / 0.5));
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, r = 0.22 + ((i * 53) % 7) * 0.024, lado = Math.min(L, D);
      const u = alLargo ? t * L : lado / 2 + ((i % 2) - 0.5) * lado * 0.25, v = alLargo ? lado / 2 + ((i % 2) - 0.5) * lado * 0.25 : t * D;
      mata(q, u, v, h - 0.04, r, i);
    }
    if (m.arbol) {
      arbol(p, L / 2, D / 2, h - 0.02, 2.2 * m.arbol, 0.85, Math.round(L * 7 + D * 3));
      p.capa('luces').cil('luz', L / 2 + 0.22, D / 2, 0.05, h - 0.03, h + 0.02, 8);          // proyector al pie: enciende la copa desde abajo
      p.charco('haloFachada', L / 2, D / 2, h + 1.45, 1.25); p.charco('haloCalido', L / 2, D / 2, h + 0.01, 0.7);
    }
    p.capa('luces').c('luz', 0.02, D, L - 0.02, D + 0.012, h - 0.11, h - 0.095);              // tira bajo el remate de la jardinera
    p.charco('haloCalido', L / 2, D + 0.25, 0.03, L / 2 + 0.2, 0.5);
  },
  arbol(p, L, D, m) {
    arbol(p, L / 2, D / 2, 0, m.alto || 5.5, m.copa || 2.0, m.k || 0);
    if (m.luz) {                                                                             // proyector enterrado
      p.capa('luces').cil('luz', L / 2 + 0.5, D / 2, 0.08, 0, 0.03, 8);
      p.charco('haloFachada', L / 2, D / 2, (m.alto || 5.5) * 0.62, (m.copa || 2.0) * 0.8); p.charco('haloCalle', L / 2 + 0.3, D / 2, 0.04, 1.3);
    }
  },
  seto(p, L, D, m) {
    const h = m.alto || 1.5, q = p.capa('vegetacion');
    q.c('hoja', 0, 0, L, D, 0, h);
    const n = Math.max(1, Math.round(Math.max(L, D) / 1.1));
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; q.esf(i % 2 ? 'hoja2' : 'hoja', L >= D ? t * L : L / 2, L >= D ? D / 2 : t * D, h - 0.05, Math.min(L, D) * 0.62, [1.5, 0.55, 1.5]); }
  },
  farola(p, L, D, m) {
    const h = m.alto || 3.4;
    p.cil('marco', L / 2, D / 2, 0.07, 0, 0.30, 10); p.cil('marco', L / 2, D / 2, 0.035, 0.30, h, 8);
    p.cil('marco', L / 2, D / 2, 0.16, h, h + 0.05, 14, 0.05);
    p.capa('luces').cil('luz', L / 2, D / 2, 0.11, h - 0.16, h, 12, 0.14);
    p.charco('haloCalle', L / 2, D / 2, 0.03, h * 1.15);
  },
  // Baliza baja de jardín: alumbra el andador sin deslumbrar
  baliza(p, L, D, m) {
    const h = m.alto || 0.75;
    p.cil('marco', L / 2, D / 2, 0.05, 0, h, 8);
    p.capa('luces').cil('luz', L / 2, D / 2, 0.052, h - 0.16, h - 0.04, 8);
    p.charco('haloCalle', L / 2, D / 2, 0.03, 1.5);
  },
  // Proyector enterrado que alumbra un árbol o un muro desde abajo
  proyector(p, L, D, m) {
    p.capa('luces').cil('luz', L / 2, D / 2, 0.07, 0.0, 0.03, 8);
    p.charco('haloCalido', L / 2, D / 2, 0.035, 0.9);
    if (m.arbol) p.charco('haloCalido', L / 2, D / 2, m.arbol, 2.4);                         // la copa, encendida por debajo
  },
  // Luminaria de calle con brazo
  farolaCalle(p, L, D, m) {
    const h = m.alto || 7.5;
    p.cil('concreto', L / 2, D / 2, 0.11, 0, h, 8, 0.07);
    p.c('concreto', L / 2 - 0.04, D / 2, L / 2 + 0.04, D / 2 + 1.7, h - 0.10, h);
    p.c('negro', L / 2 - 0.14, D / 2 + 1.25, L / 2 + 0.14, D / 2 + 1.85, h - 0.16, h - 0.08);
    p.capa('luces').c('luzNeutra', L / 2 - 0.11, D / 2 + 1.30, L / 2 + 0.11, D / 2 + 1.80, h - 0.19, h - 0.16);
    p.charco('haloCalle', L / 2, D / 2 + 2.2, 0.04, 8.5);
  },
  banca(p, L, D) {                                                     // banca de parque: respaldo recostado, descansabrazos y luz bajo el asiento
    asientoBanca(p, L, D);
    const r = Math.min(0.16, D * 0.26);
    for (const u of [0.06, L - 0.10]) { p.c('marco', u, r - 0.01, u + 0.04, r + 0.04, 0, 0.50); p.c('marco', u, D - 0.09, u + 0.04, D - 0.04, 0, 0.64); p.c('marco', u, r, u + 0.04, D - 0.04, 0.36, 0.40); }
    p.capa('luces').c('luz', 0.16, D - 0.06, L - 0.16, D - 0.045, 0.37, 0.385); p.charco('haloCalido', L / 2, D / 2 + 0.1, 0.03, L / 2 + 0.25, 0.55);   // tira bajo el asiento
  },
  columpio(p, L, D, m, ctx) {                                          // la misma banca, colgada del techo: se mece viendo salir o caer el sol
    asientoBanca(p, L, D);
    const r = Math.min(0.16, D * 0.26), H = techo(ctx);
    for (const u of [0.03, L - 0.03]) for (const v of [r + 0.06, D - 0.07]) p.cil('inox', u, v, 0.009, 0.66, H - 0.06, 6);
    for (const v of [r + 0.06, D - 0.07]) p.c('marco', -0.06, v - 0.03, L + 0.06, v + 0.03, H - 0.06, H);
    for (const u of [0.0, L - 0.06]) p.c('marco', u, r, u + 0.06, D - 0.04, 0.36, 0.40);
    p.capa('luces').c('luz', 0.16, D - 0.06, L - 0.16, D - 0.045, 0.37, 0.385); p.charco('haloCalido', L / 2, D / 2 + 0.1, 0.03, L / 2 + 0.25, 0.55);
  },
  tarima(p, L, D, m) {                                                 // grada de madera: la segunda fila ve por encima de la primera, y el escalón le sirve de descansapiés
    const h = m.alto || 0.38, e = 0.34;
    p.c('roble', 0, 0, L, D - e, 0, h); p.c('roble', 0, D - e, L, D, 0, h / 2);
    const q = p.capa('luces');
    q.c('luz', 0.06, D - e, L - 0.06, D - e + 0.012, h - 0.045, h - 0.03); q.c('luz', 0.06, D, L - 0.06, D + 0.012, h / 2 - 0.045, h / 2 - 0.03);
    p.charco('haloCalido', L / 2, D + 0.25, 0.03, L / 2, 0.5);
  },
  tumbona(p, L, D) {
    p.c('nogal', 0, 0, L, D, 0.22, 0.27);
    p.c('tela', 0.03, 0.55, L - 0.03, D - 0.03, 0.27, 0.35);
    p.c('tela', 0.03, 0.02, L - 0.03, 0.55, 0.27, 0.52);
    p.c('telaAzul', 0.06, D - 0.55, L - 0.06, D - 0.20, 0.35, 0.39);   // toalla
    p.c('blanco', 0.12, 0.08, L - 0.12, 0.30, 0.52, 0.60);
    patas(p, 'nogal', L, D, 0.22, 0.05, 0.05);
  },
  sombrilla(p, L, D) {
    p.cil('cantera', L / 2, D / 2, 0.24, 0, 0.10, 16); p.cil('nogal', L / 2, D / 2, 0.03, 0.10, 2.55, 8);
    p.cil('tela', L / 2, D / 2, Math.max(L, D) / 2, 2.25, 2.62, 8, 0.04);
    p.capa('luces').cil('luz', L / 2, D / 2, 0.05, 2.12, 2.20, 8); p.charco('haloCalido', L / 2, D / 2, 0.03, 1.9);   // luz bajo la sombrilla
  },
  mesaComedor(p, L, D) {
    p.c('nogal', 0, 0, L, D, 0.72, 0.77);
    patas(p, 'marco', L, D, 0.72, 0.06, 0.12);
    const n = Math.max(2, Math.round(L / 0.85));
    for (let i = 0; i < n; i++) { const u = (i + 0.5) * L / n; silla(p, u, -0.24, 'tela', 1); silla(p, u, D + 0.24, 'tela', 0); p.cil('blanco', u, 0.20, 0.12, 0.77, 0.78, 14); p.cil('blanco', u, D - 0.20, 0.12, 0.77, 0.78, 14); }
    silla(p, -0.24, D / 2, 'tela', 3); silla(p, L + 0.24, D / 2, 'tela', 2);
    p.c('telaVerde', L * 0.2, D / 2 - 0.12, L * 0.8, D / 2 + 0.12, 0.77, 0.775);
    p.cil('cantera', L / 2, D / 2, 0.08, 0.775, 0.95, 12, 0.05); p.capa('vegetacion').esf('hoja2', L / 2, D / 2, 1.06, 0.16);
    for (const u of [L * 0.3, L * 0.7]) p.capa('luces').cil('luz', u, D / 2, 0.035, 0.775, 0.87, 8);                 // velas
    p.charco('haloCalido', L / 2, D / 2, 0.778, L / 2 + 0.2, D / 2 + 0.25); p.charco('haloCalido', L / 2, D / 2, 0.03, L / 2 + 0.7, D / 2 + 0.7);
  },
  asador(p, L, D) {
    p.c('ladrillo', 0, 0, L, D, 0, 0.86);
    p.c('cantera', -0.03, -0.03, L + 0.03, D + 0.03, 0.86, 0.90);
    p.c('negro', 0.08, 0.08, L - 0.08, D - 0.08, 0.90, 0.93);
    for (let i = 0; i < 6; i++) p.c('inox', 0.10 + i * (L - 0.2) / 6, 0.09, 0.12 + i * (L - 0.2) / 6, D - 0.09, 0.93, 0.94);
    p.c('inox', 0.04, 0.04, L - 0.04, D - 0.04, 1.75, 2.05);       // campana
    p.c('ladrillo', L / 2 - 0.2, D / 2 - 0.2, L / 2 + 0.2, D / 2 + 0.2, 2.05, 3.40);   // chimenea
    p.c('cantera', L / 2 - 0.24, D / 2 - 0.24, L / 2 + 0.24, D / 2 + 0.24, 3.40, 3.48);
  },
  barra(p, L, D, m) {
    p.c('nogal', 0, 0, L, D - 0.06, 0, 1.04);
    p.c('negro', 0, D - 0.06, L, D - 0.05, 0, 0.10);
    p.c('cuarzo', -0.03, -0.02, L + 0.03, D + 0.03, 1.04, 1.09);
    p.c('oro', 0, D - 0.06, L, D - 0.052, 0.96, 0.985);
    p.capa('luces').c('luz', 0.02, D - 0.05, L - 0.02, D - 0.04, 1.02, 1.035); p.charco('haloCalido', L / 2, D + 0.2, 0.03, L / 2 + 0.2, 0.5);
    if (m.bancos) { const n = Math.max(2, Math.floor(L / 0.7)); for (let i = 0; i < n; i++) banco(p, (i + 0.5) * L / n, D + 0.30); }
    if (m.cafe) {                                                  // máquinas de espresso y vitrina de pan
      p.c('inox', 0.15, 0.06, 0.75, 0.42, 1.09, 1.45); p.c('negro', 0.20, 0.42, 0.70, 0.43, 1.14, 1.30);
      for (let i = 0; i < 3; i++) p.cil('blanco', 0.25 + i * 0.20, 0.24, 0.04, 1.45, 1.51, 10);
      p.c('vidrio', L - 0.90, 0.06, L - 0.15, 0.44, 1.09, 1.42); p.c('roble', L - 0.88, 0.08, L - 0.17, 0.42, 1.22, 1.235);
      for (let i = 0; i < 4; i++) p.cil('roble', L - 0.80 + i * 0.18, 0.25, 0.06, 1.235, 1.28, 10);
    }
  },
  refri(p, L, D) {
    p.c('inox', 0, 0, L, D, 0, 1.95);
    p.c('vidrio', 0.04, D, L - 0.04, D + 0.01, 0.12, 1.85);
    for (let i = 0; i < 4; i++) p.c(COLORES_PRODUCTO[i], 0.10, D - 0.10, L - 0.10, D - 0.03, 0.30 + i * 0.40, 0.48 + i * 0.40);
  },

  // ── Lobby y amenidades ────────────────────────────────────────────────────
  estante(p, L, D, m) {
    const h = m.doble ? 1.55 : 2.0;
    p.c('roble', 0, m.doble ? D / 2 - 0.015 : 0, L, m.doble ? D / 2 + 0.015 : 0.03, 0, h);
    p.capa('luces').c('luz', 0, D - 0.02, L, D - 0.008, h - 0.03, h - 0.015); p.charco('haloCalido', L / 2, D + 0.2, 0.03, L / 2 + 0.2, 0.55);
    for (let i = 0; i < 5; i++) {
      const z = 0.12 + i * (h - 0.25) / 4;
      p.c('roble', 0, 0, L, D, z, z + 0.025);
      const n = Math.floor(L / 0.24);
      for (let j = 0; j < n; j++) {
        if ((i + j) % 9 === 8) continue;
        p.c(COLORES_PRODUCTO[(i * 7 + j * 3) % 6], 0.03 + j * 0.24, 0.04, 0.21 + j * 0.24, D - 0.04, z + 0.025, z + 0.14 + ((i + j) % 3) * 0.035);
      }
    }
  },
  mostrador(p, L, D, m, ctx) {
    p.c('nogal', 0, 0, L, D, 0, 1.02);
    for (let i = 0; i < Math.round(L / 0.12); i++) p.c('roble', i * 0.12, D, i * 0.12 + 0.06, D + 0.02, 0.10, 1.02);   // frente de listones
    p.c('cuarzo', -0.03, -0.03, L + 0.03, D + 0.05, 1.02, 1.07);
    p.c('oro', 0, D, L, D + 0.022, 0.04, 0.10);
    p.c('pantalla', L / 2 - 0.22, 0.10, L / 2 + 0.22, 0.13, 1.07, 1.40);
    p.cil('cantera', L - 0.28, D / 2, 0.08, 1.07, 1.30, 12, 0.05); p.capa('vegetacion').esf('hoja2', L - 0.28, D / 2, 1.42, 0.18);
    if (ctx) for (const u of [L * 0.3, L * 0.7]) colgante(p, u, D / 2, techo(ctx), 1.95, 0.16, 'oro', 1.075);
    p.capa('luces').c('luz', 0.02, D + 0.022, L - 0.02, D + 0.03, 0.975, 0.99); p.charco('haloCalido', L / 2, D + 0.25, 0.03, L / 2 + 0.2, 0.55);   // tira bajo la cubierta
  },
  mesaCafe(p, L, D) {
    p.cil('marco', L / 2, D / 2, 0.22, 0, 0.02);
    p.cil('marco', L / 2, D / 2, 0.035, 0.02, 0.72, 8);
    p.c('cuarzo', 0, 0, L, D, 0.72, 0.75);
    p.cil('blanco', L / 2 - 0.15, D / 2, 0.04, 0.75, 0.81, 10); p.cil('blanco', L / 2 + 0.15, D / 2 + 0.1, 0.04, 0.75, 0.81, 10);
    silla(p, L / 2, -0.20, 'telaTerra', 1); silla(p, L / 2, D + 0.20, 'telaTerra', 0);
    silla(p, -0.20, D / 2, 'telaVerde', 3); silla(p, L + 0.20, D / 2, 'telaVerde', 2);
  },
  mesaJuntas(p, L, D, m, ctx) {
    p.c('nogal', 0, 0, L, D, 0.72, 0.76);
    p.c('marco', 0.3, D / 2 - 0.2, L - 0.3, D / 2 + 0.2, 0, 0.72);
    p.c('negro', L / 2 - 0.25, D / 2 - 0.06, L / 2 + 0.25, D / 2 + 0.06, 0.76, 0.775);
    const n = Math.max(2, Math.round(L / 0.75));
    for (let i = 0; i < n; i++) { const u = (i + 0.5) * L / n; silla(p, u, -0.26, 'telaGris', 1); silla(p, u, D + 0.26, 'telaGris', 0); p.c('blanco', u - 0.10, 0.08, u + 0.10, 0.36, 0.76, 0.765); p.c('blanco', u - 0.10, D - 0.36, u + 0.10, D - 0.08, 0.76, 0.765); }
    if (ctx) colgante(p, L / 2, D / 2, techo(ctx), 1.85, 0.30, 'marco', 0.765);
  },
  bancaTrabajo(p, L, D, m, ctx) {
    p.c('roble', 0, 0, L, D, 0.72, 0.75);
    for (const u of [0.05, L / 2 - 0.03, L - 0.11]) p.c('marco', u, 0.08, u + 0.06, D - 0.08, 0, 0.72);
    p.c('telaVerde', 0, D / 2 - 0.015, L, D / 2 + 0.015, 0.75, 1.15);
    const n = Math.max(2, Math.round(L / 1.1));
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) * L / n;
      silla(p, u, -0.28, 'telaGris', 1); silla(p, u, D + 0.28, 'telaGris', 0);
      p.c('pantalla', u - 0.26, D / 2 - 0.14, u + 0.26, D / 2 - 0.12, 0.82, 1.14);
      p.c('pantalla', u - 0.26, D / 2 + 0.12, u + 0.26, D / 2 + 0.14, 0.82, 1.14);
      p.c('inox', u - 0.18, 0.16, u + 0.18, 0.30, 0.75, 0.76); p.c('inox', u - 0.18, D - 0.30, u + 0.18, D - 0.16, 0.75, 0.76);
    }
    if (ctx) for (let i = 0; i < n; i++) colgante(p, (i + 0.5) * L / n, D / 2, techo(ctx), 2.05, 0.14, 'negro', 0.755, 'haloNeutro');
  },
  pantallaCine(p, L, D, m) {
    p.c('negro', 0, 0, L, 0.04, 0.55, 2.35);
    p.c('blanco', 0.05, 0.04, L - 0.05, 0.05, 0.60, 2.30);
    p.lam('tele', [0.07, 0.053, 0.62], [L - 0.14, 0, 0], [0, 0, 1.66], escena(m.escena === undefined ? 2 : m.escena));
    p.charco('haloTele', L / 2, 1.8, 0.03, 2.4, 2.0);
  },
  butacas(p, L, D, m) {
    const filas = m.filas || 2, n = Math.floor(L / 0.62);
    for (let f = 0; f < filas; f++) {
      const v0 = f * (D / filas), z = f * 0.18;
      if (z) p.c('nogal', 0, v0, L, v0 + D / filas, 0, z);
      for (let i = 0; i < n; i++) {
        const u = (L - n * 0.62) / 2 + i * 0.62;
        p.c('telaTerra', u + 0.04, v0 + 0.10, u + 0.58, v0 + 0.62, z + 0.20, z + 0.44);
        p.c('telaTerra', u + 0.04, v0 + 0.54, u + 0.58, v0 + 0.68, z + 0.44, z + 1.02);
        p.c('negro', u, v0 + 0.10, u + 0.05, v0 + 0.66, z + 0.20, z + 0.60); p.c('negro', u + 0.57, v0 + 0.10, u + 0.62, v0 + 0.66, z + 0.20, z + 0.60);
      }
    }
  },
  caminadora(p, L, D) {                                                // v = 0: la consola; la banda corre hacia el pasillo
    p.c('negro', 0.08, 0.10, L - 0.08, D, 0.06, 0.15); p.c('caucho', 0.15, 0.36, L - 0.15, D - 0.04, 0.15, 0.158); p.c('negro', 0.10, 0.08, L - 0.10, 0.36, 0.15, 0.24);
    for (const u of [0.05, L - 0.10]) { p.c('pintado', u, 0.10, u + 0.05, 0.18, 0.15, 1.18); p.c('goma', u, 0.14, u + 0.05, 0.70, 1.00, 1.04); }
    p.c('negro', 0.05, 0.08, L - 0.05, 0.24, 1.14, 1.20); p.c('pantalla', 0.12, 0.09, L - 0.12, 0.13, 1.22, 1.58);
  },
  maquinaGym(p, L, D, m) {                                              // v = 0: la torre de placas; la persona queda hacia el pasillo
    const c = L / 2; for (const s of [-1, 1]) p.c('pintado', c + s * 0.205 - 0.025, 0.09, c + s * 0.205 + 0.025, 0.15, 0, 1.74);
    p.c('pintado', c - 0.23, 0.09, c + 0.23, 0.15, 1.68, 1.75); p.c('negro', c - 0.15, 0.06, c + 0.15, 0.18, 0.13, 0.74); p.c('pintado', c - 0.035, 0.12, c + 0.035, D - 0.10, 0.01, 0.07);
    p.c('tapiz', c - 0.18, 0.92, c + 0.18, 1.28, 0.44, 0.51); p.c('pintado', c - 0.03, 1.07, c + 0.03, 1.13, 0.07, 0.44); if (m.k !== 5) p.c('tapiz', c - 0.15, 0.76, c + 0.15, 0.84, 0.56, 1.18);
    if (m.k === 0) p.c('cromo', c - 0.42, 0.80, c + 0.42, 0.83, 1.78, 1.81);
  },
  rackPesas(p, L, D) {
    for (const u of [0.04, L - 0.10]) p.c('negro', u, 0.04, u + 0.06, D - 0.04, 0, 1.0);
    for (let f = 0; f < 3; f++) {
      const z = 0.22 + f * 0.30;
      p.c('negro', 0, 0.10, L, D - 0.06, z, z + 0.03);
      for (let i = 0; i < Math.floor(L / 0.30); i++) { const u = 0.16 + i * 0.30; p.disco('negro', u, D / 2 - 0.10, z + 0.11, 0.07 + f * 0.012, 0.06, 'v', 12); p.disco('negro', u, D / 2 + 0.10, z + 0.11, 0.07 + f * 0.012, 0.06, 'v', 12); p.disco('inox', u, D / 2, z + 0.11, 0.018, 0.16, 'v', 8); }
    }
  },
  biciFija(p, L, D) {
    p.c('negro', 0.04, 0.05, L - 0.04, 0.13, 0, 0.06); p.c('negro', 0.04, D - 0.13, L - 0.04, D - 0.05, 0, 0.06);
    p.c('negro', L / 2 - 0.03, 0.10, L / 2 + 0.03, D - 0.10, 0.06, 0.14);
    p.disco('inox', L / 2, 0.30, 0.34, 0.23, 0.05, 'u');
    p.c('negro', L / 2 - 0.02, 0.26, L / 2 + 0.02, 0.32, 0.14, 1.02);
    p.c('negro', L / 2 - 0.20, 0.22, L / 2 + 0.20, 0.27, 1.00, 1.05);
    p.c('pantalla', L / 2 - 0.10, 0.17, L / 2 + 0.10, 0.20, 1.05, 1.20);
    p.c('negro', L / 2 - 0.02, 0.72, L / 2 + 0.02, 0.78, 0.14, 0.88);
    p.c('telaTerra', L / 2 - 0.09, 0.66, L / 2 + 0.09, 0.90, 0.88, 0.94);
  },
  candil(p, L, D, m, ctx) {                                            // candil de aros para el lobby
    const t = techo(ctx), z = m.z || 2.45;
    for (const [du, dv, dz, r] of [[0, 0, 0, 0.55], [0.35, 0.2, 0.22, 0.38], [-0.3, -0.25, 0.36, 0.30]]) {
      p.cil('oro', L / 2 + du, D / 2 + dv, r, z + dz, z + dz + 0.04, 28);
      p.capa('luces').cil('luz', L / 2 + du, D / 2 + dv, r * 0.9, z + dz - 0.012, z + dz, 24);
      p.c('negro', L / 2 + du - 0.004, D / 2 + dv - 0.004, L / 2 + du + 0.004, D / 2 + dv + 0.004, z + dz + 0.04, t);
    }
    p.charco('haloCalido', L / 2, D / 2, 0.03, 2.6);
  },

  // ── Núcleo y estacionamiento ──────────────────────────────────────────────
  bicis(p, L, D) {
    const n = Math.floor(L / 0.4);
    for (let i = 0; i < n; i++) {
      const u = 0.2 + i * 0.4;
      p.c('inox', u - 0.19, 0, u - 0.17, D, 0, 1.05);
      p.disco('negro', u, 0.24, 0.33, 0.31, 0.035, 'u'); p.disco('negro', u, D - 0.10, 0.33, 0.31, 0.035, 'u');
      p.disco('inox', u, 0.24, 0.33, 0.25, 0.037, 'u', 12); p.disco('inox', u, D - 0.10, 0.33, 0.25, 0.037, 'u', 12);
      p.c(COLORES_PRODUCTO[i % 6], u - 0.015, 0.24, u + 0.015, D - 0.10, 0.50, 0.55);
      p.c('negro', u - 0.015, 0.50, u + 0.015, 0.54, 0.55, 0.82);
      p.c('negro', u - 0.06, 0.44, u + 0.06, 0.60, 0.82, 0.86);
    }
  },
  // ── Instalaciones: lo que se ve de ellas dentro del departamento y del núcleo ──
  premuro(p, L, D) {                                                   // murete técnico a media altura, con repisa
    p.c('muroInt', 0, 0, L, D, 0, 1.15); p.c('cuarzo', -0.005, 0, L + 0.005, D + 0.012, 1.15, 1.18);
    p.capa('luces').c('luz', 0.04, D + 0.004, L - 0.04, D + 0.012, 1.135, 1.15);
    p.charco('haloCalido', L / 2, D + 0.25, 0.03, L / 2, 0.40);
  },
  colector(p, L, D) {                                                  // gabinete del departamento: una llave por mueble, fría abajo y caliente arriba
    const q = p.capa('equipos');
    q.c('blanco', 0, 0, L, 0.015, 0.92, 1.58); q.c('inox', -0.012, 0, 0, D, 0.92, 1.58); q.c('inox', L, 0, L + 0.012, D, 0.92, 1.58);
    q.c('inox', -0.012, 0, L + 0.012, D, 1.58, 1.592); q.c('inox', -0.012, 0, L + 0.012, D, 0.908, 0.92);
    q.disco('aguaFria', L / 2, D * 0.5, 1.10, 0.022, L - 0.10, 'u', 8); q.disco('aguaCaliente', L / 2, D * 0.5, 1.38, 0.022, L - 0.10, 'u', 8);
    for (let i = 0; i < 6; i++) { const u = 0.09 + i * (L - 0.18) / 5; q.cil('aguaFria', u, D * 0.5, 0.014, 1.10, 1.24, 6); if (i % 3 !== 1) q.cil('aguaCaliente', u + 0.03, D * 0.5, 0.014, 1.38, 1.52, 6); }
  },
  medidores(p, L, D) {                                                 // nicho del piso: reductora de presión y un medidor de fría y otro de caliente por departamento
    const q = p.capa('equipos');
    q.c('blanco', 0, 0, L, 0.012, 0.55, 2.05);
    q.disco('aguaFria', L / 2, D * 0.55, 1.70, 0.028, L - 0.06, 'u', 8); q.disco('aguaCaliente', L / 2, D * 0.55, 1.90, 0.024, L - 0.06, 'u', 8);
    q.cil('inox', L - 0.07, D * 0.55, 0.045, 1.62, 1.78, 10); q.cil('inox', L - 0.07, D * 0.55, 0.04, 1.83, 1.97, 10);            // reductoras
    for (let i = 0; i < 4; i++) { const u = 0.09 + i * 0.16;
      q.cil('aguaFria', u, D * 0.55, 0.012, 1.30, 1.70, 6); q.disco('equipoAzul', u, D * 0.55, 1.38, 0.04, 0.05, 'v', 10);
      q.cil('aguaCaliente', u + 0.06, D * 0.55, 0.012, 1.05, 1.90, 6); q.disco('fuego', u + 0.06, D * 0.55, 1.13, 0.04, 0.05, 'v', 10); }
  },

  // ── Cuarto de bombas y azotea técnica ─────────────────────────────────────
  hidro(p, L, D) {                                                     // equipo de presión: tres bombas verticales con variador (dos trabajan, una descansa)
    const q = p.capa('equipos');
    q.c('negro', 0, 0.10, L, D - 0.10, 0.03, 0.11);
    for (let i = 0; i < 3; i++) { const u = 0.45 + i * 0.62;
      q.cil('inox', u, D / 2, 0.10, 0.11, 0.80, 12); q.cil('equipoAzul', u, D / 2, 0.13, 0.80, 1.30, 12); q.cil('negro', u, D / 2, 0.14, 1.30, 1.34, 12); }
    q.disco('inox', 1.07, 0.20, 0.40, 0.06, 1.90, 'u', 10); q.disco('inox', 1.07, D - 0.20, 0.60, 0.05, 1.90, 'u', 10);            // cabezales de succión y descarga
    for (let i = 0; i < 3; i++) { const u = 0.45 + i * 0.62; q.disco('inox', u, D / 2 - 0.17, 0.40, 0.035, 0.30, 'v', 8); q.disco('inox', u, D / 2 + 0.17, 0.60, 0.03, 0.30, 'v', 8); }
    q.cil('equipoAzul', L - 0.80, D / 2, 0.24, 0.11, 1.22, 14); q.cil('equipoAzul', L - 0.80, D / 2, 0.24, 1.22, 1.34, 14, 0.09);   // tanque de membrana
    q.c('equipo', L - 0.38, 0.14, L - 0.04, 0.42, 0.65, 1.80); q.c('pantalla', L - 0.31, 0.42, L - 0.11, 0.43, 1.40, 1.62);        // tablero con variadores
    p.capa('luces').c('luzVerde', L - 0.30, 0.42, L - 0.12, 0.428, 1.30, 1.33);
  },
  filtro(p, L, D) {                                                    // filtro de lecho profundo: detiene arena y sedimento antes del suavizador
    const q = p.capa('equipos'), r = Math.min(L, D) / 2 - 0.03;
    q.cil('equipoAzul', L / 2, D / 2, r, 0.05, 1.60, 14); q.cil('equipoAzul', L / 2, D / 2, r, 1.60, 1.76, 14, r * 0.45);
    q.c('negro', L / 2 - 0.10, D / 2 - 0.10, L / 2 + 0.10, D / 2 + 0.10, 1.76, 1.95);
  },
  suavizador(p, L, D) {                                                // suavizador doble (uno trabaja mientras el otro se regenera) y su tanque de sal
    const q = p.capa('equipos'), r = D / 2 - 0.05;
    for (const u of [r + 0.05, 3 * r + 0.15]) { q.cil('equipo', u, D / 2, r, 0.05, 1.70, 14); q.cil('equipo', u, D / 2, r, 1.70, 1.86, 14, r * 0.45); q.c('negro', u - 0.10, D / 2 - 0.10, u + 0.10, D / 2 + 0.10, 1.86, 2.04); }
    q.cil('blanco', L - r - 0.02, D / 2, r, 0.03, 1.05, 14); q.cil('negro', L - r - 0.02, D / 2, r + 0.01, 1.05, 1.09, 14);
  },
  bombaIncendio(p, L, D) {                                             // bomba principal, bomba jockey que mantiene la presión y su tablero
    const q = p.capa('equipos');
    q.c('negro', 0.10, 0.15, L - 0.75, D - 0.15, 0.03, 0.14);
    q.disco('incendio', 0.50, D / 2, 0.42, 0.20, 0.55, 'u', 14); q.disco('incendio', 1.15, D / 2, 0.42, 0.24, 0.70, 'u', 14);
    q.cil('incendio', 0.50, D / 2, 0.07, 0.42, 0.80, 10);
    q.cil('incendio', L - 0.55, D - 0.25, 0.08, 0.03, 0.85, 10);
    q.c('incendio', L - 0.40, 0.05, L - 0.02, 0.30, 0.55, 1.75); q.c('pantalla', L - 0.32, 0.30, L - 0.10, 0.31, 1.35, 1.58);
    p.capa('luces').c('luzVerde', L - 0.30, 0.30, L - 0.12, 0.308, 1.24, 1.27);
  },
  carcamo(p, L, D) {                                                   // cárcamo: aquí llega lo poco que escurre en los sótanos; dos bombas sumergidas lo suben a la calle
    const q = p.capa('equipos');
    for (const [a, b, c, d] of [[0, 0, L, 0.12], [0, D - 0.12, L, D], [0, 0.12, 0.12, D - 0.12], [L - 0.12, 0.12, L, D - 0.12]]) q.c('concreto', a, b, c, d, 0, 0.10);
    q.c('negro', 0.12, 0.12, L - 0.12, D - 0.12, 0.0, 0.03);
    for (let i = 1; i < 9; i++) q.c('inox', 0.12 + i * (L - 0.24) / 9 - 0.015, 0.12, 0.12 + i * (L - 0.24) / 9 + 0.015, D - 0.12, 0.03, 0.06);   // rejilla
    for (const u of [L * 0.35, L * 0.65]) q.cil('equipoAzul', u, D * 0.6, 0.09, 0.06, 0.34, 10);
  },
  tablero(p, L, D) {
    const q = p.capa('equipos'), n = Math.max(1, Math.round(L / 0.8));
    q.c('equipo', 0, 0, L, D, 0.10, 2.05); q.c('negro', 0, 0.02, L, D - 0.02, 0, 0.10);
    for (let i = 1; i < n; i++) q.c('negro', i * L / n - 0.004, D, i * L / n + 0.004, D + 0.004, 0.10, 2.05);
    for (let i = 0; i < n; i++) { q.c('pantalla', (i + 0.5) * L / n - 0.12, D, (i + 0.5) * L / n + 0.12, D + 0.006, 1.45, 1.65); p.capa('luces').c('luzVerde', (i + 0.5) * L / n - 0.10, D, (i + 0.5) * L / n - 0.06, D + 0.008, 1.30, 1.34); }
  },
  bombaCalor(p, L, D) {                                                // bomba de calor aire-agua: saca el calor del aire, no quema nada
    const q = p.capa('equipos');
    q.c('negro', 0.08, 0.04, 0.20, D - 0.04, 0.10, 0.18); q.c('negro', L - 0.20, 0.04, L - 0.08, D - 0.04, 0.10, 0.18);
    q.c('equipo', 0, 0, L, D, 0.18, 1.45);
    q.disco('negro', L * 0.36, D + 0.004, 0.82, 0.34, 0.02, 'v', 18); q.disco('equipo', L * 0.36, D + 0.012, 0.82, 0.07, 0.02, 'v', 10);
    q.c('negro', L * 0.72, D, L - 0.08, D + 0.006, 0.40, 1.25);
  },
  tanqueACS(p, L, D) {                                                 // tanque de agua caliente, forrado: guarda el calor del día para la noche
    const q = p.capa('equipos'), r = Math.min(L, D) / 2 - 0.02;
    for (const [du, dv] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) q.c('negro', L / 2 + du * r * 0.6 - 0.04, D / 2 + dv * r * 0.6 - 0.04, L / 2 + du * r * 0.6 + 0.04, D / 2 + dv * r * 0.6 + 0.04, 0, 0.16);
    q.cil('inox', L / 2, D / 2, r, 0.16, 2.30, 18); q.cil('inox', L / 2, D / 2, r, 2.30, 2.46, 18, r * 0.5);
    q.cil('negro', L / 2, D / 2, r + 0.006, 0.60, 0.64, 18); q.cil('negro', L / 2, D / 2, r + 0.006, 1.80, 1.84, 18);
  },

  evaporadora(p, L, D) {                                               // unidad interior del clima, colgada sobre una puerta
    p.c('blanco', 0, 0, L, D, 2.44, 2.75); p.c('negro', 0.04, D - 0.09, L - 0.04, D - 0.01, 2.437, 2.445); p.c('telaGris', 0.02, D, L - 0.02, D + 0.002, 2.52, 2.523);
  },
  condensadora(p, L, D) {                                              // unidad exterior del clima: una por departamento, sobre la repisa del costado
    const q = p.capa('equipos');
    q.c('negro', 0.08, 0.04, 0.16, D - 0.04, 0, 0.07); q.c('negro', L - 0.16, 0.04, L - 0.08, D - 0.04, 0, 0.07);
    q.c('equipo', 0, 0, L, D, 0.07, 0.86);
    q.disco('negro', L * 0.38, D + 0.004, 0.47, 0.27, 0.02, 'v', 16); q.disco('equipo', L * 0.38, D + 0.012, 0.47, 0.06, 0.02, 'v', 8);
    q.c('negro', L * 0.76, D, L - 0.06, D + 0.006, 0.20, 0.74);
  },
  tanqueRiego(p, L, D) {                                               // tanque de riego: agua de alberca ya sin cloro, lista para bajar a las jardineras
    const q = p.capa('equipos'), r = Math.min(L, D) / 2 - 0.02;
    q.c('concreto', 0, 0, L, D, 0, 0.10);
    q.cil('negro', L / 2, D / 2, r, 0.10, 1.22, 18); q.cil('negro', L / 2, D / 2, r, 1.22, 1.40, 18, r * 0.4);
  },
  tarja(p, L, D) { p.c('inox', 0, 0, L, D, 0.3, 0.85); p.c('negro', 0.05, 0.05, L - 0.05, D - 0.05, 0.85, 0.855); p.c('inox', L / 2 - 0.012, 0.03, L / 2 + 0.012, 0.06, 0.85, 1.10); },
  extintor(p, L) { p.cil('fuego', L / 2, 0.09, 0.07, 0.85, 1.35, 12); p.c('negro', L / 2 - 0.02, 0.07, L / 2 + 0.02, 0.11, 1.35, 1.44); },
  auto(p, L, D, m) {
    const c = m.color || 'autoA';
    p.c(c, 0.03, 0.10, L - 0.03, D - 0.08, 0.28, 0.80);                // carrocería
    p.c(c, 0.06, 0.02, L - 0.06, 0.12, 0.34, 0.70); p.c(c, 0.06, D - 0.10, L - 0.06, D - 0.02, 0.36, 0.76);   // defensas
    p.c(c, 0.10, D * 0.30, L - 0.10, D * 0.84, 0.80, 0.90);
    p.c('pantalla', 0.13, D * 0.27, L - 0.13, D * 0.86, 0.90, 1.34);   // cabina de cristal
    p.c(c, 0.16, D * 0.33, L - 0.16, D * 0.80, 1.34, 1.40);            // toldo
    p.c(c, 0.10, D * 0.27, 0.15, D * 0.86, 0.90, 1.36); p.c(c, L - 0.15, D * 0.27, L - 0.10, D * 0.86, 0.90, 1.36);
    for (const v of [0.82, D - 0.85]) for (const u of [0.11, L - 0.11]) { p.disco('negro', u, v, 0.33, 0.33, 0.22, 'u'); p.disco('inox', u, v, 0.33, 0.19, 0.225, 'u', 12); }
    const q = p.capa('luces');
    q.c('luz', 0.15, 0.01, 0.50, 0.03, 0.55, 0.66); q.c('luz', L - 0.50, 0.01, L - 0.15, 0.03, 0.55, 0.66);
    if (m.faros) p.charco('haloCalle', L / 2, -3.2, 0.04, 2.2, 3.6);
    p.c('fuego', 0.15, D - 0.03, 0.50, D - 0.01, 0.60, 0.70); p.c('fuego', L - 0.50, D - 0.03, L - 0.15, D - 0.01, 0.60, 0.70);
    p.c('negro', -0.06, D * 0.34, 0.03, D * 0.38, 0.90, 0.98); p.c('negro', L - 0.03, D * 0.34, L + 0.06, D * 0.38, 0.90, 0.98);   // espejos
    p.c('negro', 0.30, 0.01, L - 0.30, 0.025, 0.40, 0.52);             // parrilla
  },
  bodega(p, L, D) {
    p.c('inox', 0, 0, L, D, 0, 2.20);
    p.c('negro', L / 2 - 0.004, D, L / 2 + 0.004, D + 0.006, 0, 2.20);
    p.c('linea', L / 2 - 0.12, D, L / 2 + 0.12, D + 0.006, 1.60, 1.72);
  },
  cargador(p, L, D) {                                                  // cargador para auto eléctrico
    p.c('blanco', 0, 0, L, D, 0.75, 1.35); p.c('negro', L / 2 - 0.06, D, L / 2 + 0.06, D + 0.01, 0.95, 1.20);
    p.capa('luces').c('luzVerde', 0.03, D, L - 0.03, D + 0.008, 1.26, 1.30);
  },
  montacoches(p, L, D) {                                                  // plataforma de 2.60 × 5.40 m; la puerta da al pasillo
    p.c('inox', 0.05, 0.05, L - 0.05, D - 0.05, 0.02, 0.10);
    for (const v of [0.45, D - 0.60]) p.c('negro', 0.30, v, L - 0.30, v + 0.15, 0.10, 0.115);   // guías de las llantas
    for (const [u, v] of [[0, 0], [L - 0.14, 0], [0, D - 0.14], [L - 0.14, D - 0.14]]) p.c('linea', u, v, u + 0.14, v + 0.14, 0.02, 2.90);
    p.c('linea', 0, 0, 0.14, D, 2.76, 2.90); p.c('linea', L - 0.14, 0, L, D, 2.76, 2.90);
    for (let i = 0; i < 8; i++) p.c(i % 2 ? 'negro' : 'linea', 0, i * D / 8, 0.20, (i + 1) * D / 8, 0.10, 0.106);   // franja de aviso en la puerta
    const q = p.capa('luces');
    q.c('luzNeutra', 0.16, 0.02, L - 0.16, 0.05, 2.70, 2.74); q.c('luzNeutra', 0.16, D - 0.05, L - 0.16, D - 0.02, 2.70, 2.74);   // líneas de LED
    p.charco('haloNeutro', L / 2, D / 2, 0.11, L / 2 + 0.3, D / 2 + 0.3);
    q.c('luzVerde', 0.0, D / 2 - 0.12, 0.02, D / 2 + 0.12, 2.30, 2.42);                     // semáforo: libre
  },
  tope(p, L, D) { p.c('linea', 0, 0, L, D, 0.012, 0.11); },
  columna(p, L, D, m, ctx) {
    const q = p.capa('estructura'); q.c('concreto', 0, 0, L, D, 0, ctx.H);
    for (let i = 0; i < 4; i++) p.c(i % 2 ? 'negro' : 'linea', -0.005, -0.005, L + 0.005, D + 0.005, 0.10 + i * 0.22, 0.32 + i * 0.22);
  },

  // ── Barrio ────────────────────────────────────────────────────────────────
  // Casa del vecindario: uno o dos niveles, azotea plana, ventanas (algunas encendidas de noche) y tinaco
  casa(p, L, D, m) {
    const k = m.k || 0, c = 'casa' + 'ABCDE'[k % 5], h = m.alto || (k % 3 === 1 ? 6.3 : 3.4), dos = h > 5;
    const q = p.capa('entorno'), luz = (i) => ((k * 7 + i * 5) % 5 < 2 ? 'ventanaLuz' : 'ventana');
    q.c(c, 0, 0.8, L, D, 0, dos ? 3.2 : h);
    if (dos) q.c(c, L * 0.18, 0.8, L, D, 3.2, h);
    q.c('cantera', -0.06, 0.74, L + 0.06, D + 0.06, (dos ? 3.2 : h), (dos ? 3.2 : h) + 0.12);
    if (dos) q.c('cantera', L * 0.18 - 0.06, 0.74, L + 0.06, D + 0.06, h, h + 0.12);
    q.c('nogal', L * 0.14, 0.76, L * 0.14 + 1.0, 0.82, 0, 2.15);                                // puerta
    const nv = Math.max(1, Math.floor((L * 0.72) / 2.3));
    for (let i = 0; i < nv; i++) { const u = L * 0.14 + 1.6 + i * 2.3; if (u + 1.4 > L - 0.3) break; q.c(luz(i), u, 0.77, u + 1.4, 0.81, 0.95, 2.2); }
    if (dos) for (let i = 0; i < nv; i++) { const u = L * 0.18 + 0.7 + i * 2.3; if (u + 1.4 > L - 0.3) break; q.c(luz(i + 3), u, 0.77, u + 1.4, 0.81, 4.1, 5.4); }
    q.c('concreto', 0, 0, L, 0.14, 0, 1.5);                                                     // barda al frente
    q.c('negro', L * 0.14 - 0.1, -0.01, L * 0.14 + 1.1, 0.15, 0, 1.6);                         // reja
    q.cil('negro', L * 0.75, D * 0.6, 0.55, h + 0.12, h + 1.5, 10);                             // tinaco
    if (k % 2 === 0) arbol(p, L * 0.82, 0.45, 0, 4.2, 1.4, k);
  },
  // Fuente del parque: brocal redondo, agua y chorro
  fuente(p, L, D) {
    const r = L / 2, q = p.capa('entorno');
    q.cil('cantera', r, r, r, 0, 0.5, 28); q.cil('basalto', r, r, r - 0.3, 0.5, 0.505, 28);
    p.capa('agua').cil('espejoAgua', r, r, r - 0.32, 0.30, 0.44, 28);
    q.cil('cantera', r, r, 0.45, 0.3, 1.2, 12, 0.3); q.cil('cantera', r, r, 0.9, 1.2, 1.3, 16, 0.5);
    p.capa('agua').cil('agua', r, r, 0.08, 1.3, 2.3, 8, 0.02);
    p.capa('luces').cil('luz', r, r, r - 0.4, 0.29, 0.30, 20);
    p.charco('haloAgua', r, r, 0.46, r + 1.2);
  },
  // Juegos del parque: columpios y resbaladilla
  juegos(p, L, D) {
    const q = p.capa('entorno');
    q.c('caucho2', 0, 0, L, D, 0, 0.04);
    for (const u of [0.6, 3.4]) { q.c('telaAzul', u, 1.0, u + 0.1, 1.1, 0, 2.3); q.c('telaAzul', u, 2.3, u + 0.1, 2.4, 0, 2.3); }
    q.c('telaAzul', 0.6, 1.65, 3.5, 1.75, 2.25, 2.35);
    for (const u of [1.3, 2.6]) { q.c('negro', u, 1.69, u + 0.02, 1.71, 0.6, 2.25); q.c('negro', u + 0.4, 1.69, u + 0.42, 1.71, 0.6, 2.25); q.c('telaTerra', u - 0.03, 1.55, u + 0.45, 1.85, 0.55, 0.6); }
    q.c('fuego', L - 2.6, D - 2.2, L - 1.6, D - 1.2, 0, 1.6); q.c('linea', L - 2.7, D - 2.3, L - 1.5, D - 1.1, 1.6, 1.7);
    for (let i = 0; i < 8; i++) q.c('linea', L - 1.6 + i * 0.28, D - 2.0, L - 1.32 + i * 0.28, D - 1.4, 1.5 - (i + 1) * 0.18, 1.6 - (i + 1) * 0.18);
  },
  // ── Elevador ──────────────────────────────────────────────────────────────
  // Cabina de paso. u corre de puerta a puerta. v = 0 es el muro de la banca y el espejo; v = D, el del teclado y los ganchos
  cabina(p, L, D, m) {
    const X = ELEVADOR.detalles, H = ELEVADOR.cabina.alto, G = 0.03, hp = ELEVADOR.puerta.alto, a = (D - (ELEVADOR.puerta.y[1] - ELEVADOR.puerta.y[0])) / 2, O = 'oro', LED = 'ledMueble';
    // Caja: piso como el del lobby con su cenefa, nogal en los muros y plafón de madera con luz en la orilla
    p.c('marco', 0, 0, L, D, -0.02, 0); p.c('cenefa', 0, 0, L, D, 0, 0.010); p.c('porcelanato', 0.10, 0.10, L - 0.10, D - 0.10, 0.010, 0.013);
    p.c('nogal', 0, -G, L, 0, 0, H); p.c('nogal', 0, D, L, D + G, 0, H);
    for (const v of [[0, 0.006], [D - 0.006, D]]) { p.c(O, 0, v[0], L, v[1], 0, 0.09); for (const u of [L / 3, 2 * L / 3]) p.c('marco', u - 0.002, v[0], u + 0.002, v[1] - 0.003, 0.09, H - 0.02); }   // zoclo de latón y juntas
    p.c('marco', 0, 0, L, D, H, H + 0.03); p.c('plafonMadera', 0.09, 0.09, L - 0.09, D - 0.09, H - 0.03, H);
    for (const [u1, v1, u2, v2] of [[0.03, 0.03, L - 0.03, 0.055], [0.03, D - 0.055, L - 0.03, D - 0.03], [0.03, 0.055, 0.055, D - 0.055], [L - 0.055, 0.055, L - 0.03, D - 0.055]]) p.c(LED, u1, v1, u2, v2, H - 0.012, H);
    // Los dos lados con puerta
    for (const [lado, u, s] of [['O', 0, -1], ['E', L, 1]]) {
      const [u1, u2] = s < 0 ? [u - G, u] : [u, u + G], real = m.cara === 'S' ? (lado === 'O' ? 'E' : 'O') : lado;
      p.c('marco', u1, 0, u2, a, 0, H); p.c('marco', u1, D - a, u2, D, 0, H); p.c('marco', u1, a, u2, D - a, hp, H);
      if (m.abierta !== real) { p.c('inox', u1 + 0.006, a, u2 - 0.012, D / 2, 0.01, hp); p.c('inox', u1 + 0.012, D / 2, u2 - 0.006, D - a, 0.01, hp); }
    }
    // Banca que se dobla sola, con cojín, y luz abajo para ver dónde pisas
    const { ancho, fondo, alto } = X.banca, b0 = (L - ancho) / 2, b1 = b0 + ancho;
    for (let i = 0; i < 4; i++) p.c('roble', b0, 0.03 + i * (fondo - 0.03) / 4, b1, 0.022 + (i + 1) * (fondo - 0.03) / 4, alto - 0.055, alto - 0.030);
    p.c('telaTerra', b0 + 0.015, 0.045, b1 - 0.015, fondo - 0.015, alto - 0.030, alto); p.c(O, b0, fondo - 0.008, b1, fondo, alto - 0.055, alto - 0.030);
    for (const u of [b0 + 0.10, b1 - 0.12]) { p.c(O, u, 0, u + 0.02, fondo - 0.05, alto - 0.075, alto - 0.055); p.c(O, u, 0, u + 0.02, 0.02, alto - 0.24, alto - 0.055); }
    p.c(LED, b0 + 0.16, 0.05, b1 - 0.16, 0.062, alto - 0.066, alto - 0.056);
    // Espejo, con la luz a los lados de la cara, y pasamanos
    const [e0, e1] = X.espejo;
    p.c(O, 0.155, 0, L - 0.155, 0.006, e0 - 0.008, e1 + 0.008); p.c('espejo', 0.163, 0.006, L - 0.163, 0.012, e0, e1);
    for (const u of [0.105, L - 0.130]) { p.c('marco', u - 0.004, 0, u + 0.029, 0.012, e0, e1); p.c(LED, u, 0.012, u + 0.025, 0.024, e0 + 0.03, e1 - 0.03); }
    p.c(O, 0.10, 0.045, L - 0.10, 0.070, 0.845, 0.870); for (const u of [0.16, L / 2, L - 0.16]) p.c(O, u - 0.008, 0, u + 0.008, 0.050, 0.850, 0.865);
    // Muro del teclado. `s` se mide desde la izquierda de quien lo ve de frente
    const U = (s) => L - s, gancho = (s, z, sale, sube) => { const u = U(s); p.disco(O, u, D - 0.004, z, 0.017, 0.008, 'v'); p.c(O, u - 0.006, D - sale, u + 0.006, D, z - 0.006, z + 0.006); p.c(O, u - 0.006, D - sale - 0.006, u + 0.006, D - sale + 0.006, z - 0.006, z + sube); };
    for (const s of [0.13, 0.29, 0.45]) gancho(s, X.ganchos, 0.055, 0.028);
    gancho(0.13, X.correa, 0.045, 0.024); gancho(1.13, X.alto, 0.115, 0.040);
    p.c('roble', U(0.51), D - 0.125, U(0.07), D, X.repisa, X.repisa + 0.018); p.c(O, U(0.51), D - 0.128, U(0.07), D - 0.122, X.repisa, X.repisa + 0.032);
    const [t0, t1] = X.teclado, tw = (t1 - t0) * 0.30, s0 = 0.70 - tw / 2;
    p.c(O, U(s0 + tw + 0.006), D - 0.014, U(s0 - 0.006), D, t0 - 0.006, t1 + 0.006);
    p.lam('panel', [U(s0), D - 0.0155, t0], [-tw, 0, 0], [0, 0, t1 - t0]);
    // Para comprobar que todo cabe (capa «personas»): un vestido en su funda, una bolsa y un café
    const q = p.capa('personas'), hu = U(1.13), hv = D - 0.115;
    q.c('negro', hu - 0.20, hv - 0.006, hu + 0.20, hv + 0.006, X.alto - 0.10, X.alto - 0.085); q.c('negro', hu - 0.004, hv - 0.004, hu + 0.004, hv + 0.004, X.alto - 0.09, X.alto + 0.01);
    q.c('tela', hu - 0.22, hv - 0.045, hu + 0.22, hv + 0.045, 0.62, X.alto - 0.11); q.c('marco', hu - 0.003, hv - 0.049, hu + 0.003, hv - 0.045, 0.66, X.alto - 0.14);
    q.c('telaVerde', U(0.42), D - 0.17, U(0.16), D - 0.05, 0.68, 0.96); for (const s of [0.22, 0.36]) q.c('telaVerde', U(s) - 0.008, D - 0.062, U(s) + 0.008, D - 0.050, 0.96, X.ganchos + 0.01); q.c('telaVerde', U(0.368), D - 0.062, U(0.212), D - 0.050, X.ganchos + 0.006, X.ganchos + 0.018);
    q.cil('blanco', U(0.40), D - 0.065, 0.030, X.repisa + 0.018, X.repisa + 0.120, 18, 0.038); q.cil('nogal', U(0.40), D - 0.065, 0.040, X.repisa + 0.120, X.repisa + 0.130, 18);
  },
  // Botón para pedir el elevador sin salir de casa. El aro prende mientras viene en camino
  botonElevador(p, L, D) {
    const z = ELEVADOR.boton.alto, u = L / 2;
    p.c('oro', 0, 0, L, D * 0.60, z - L * 0.75, z + L * 0.75);
    p.disco('ledMueble', u, D * 0.55, z, L * 0.40, D * 0.4, 'v', 40); p.disco('oro', u, D * 0.60, z, L * 0.35, D * 0.5, 'v', 40); p.disco('blanco', u, D * 0.65, z, L * 0.29, D * 0.6, 'v', 40);
  },
  cebra(p, L, D) { const n = Math.floor(L / 0.9); for (let i = 0; i < n; i++) p.capa('entorno').c('pintura', (i + 0.25) * L / n, 0, (i + 0.75) * L / n, D, 0.02, 0.03); },
};
