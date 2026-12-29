// ─────────────────────────────────────────────────────────────────────────────
//  SUELTO · una sola pieza del edificio, fuera de su lugar y con el respaldo hacia atrás
//  Lo usan la foto de catálogo (herramientas/productos) y el 3D de cada producto. Cada elemento de la lista es
//    { t: 'sofa', r | c, … }   una pieza del molde, con los mismos datos que en datos/    ·    { muestra: 'tablero', mat }   una de muestras.js
// ─────────────────────────────────────────────────────────────────────────────
import * as THREE from 'three';
import { Lote, colocar } from './lote.js';
import { PIEZAS } from './piezas.js';
import { FINAS } from './finas.js';
import { MUESTRAS } from './muestras.js';
const FUERA = new Set(['halos', 'cables', 'personas']);

export function suelto(lista, { abierto = false, sin = [], hasta } = {}) {
  const l = new Lote(true), ctx = { H: 3.2, techo: 3.0, nv: { tipo: 'depto', h: 3.53 } }; let u = 0;
  for (const m of lista) {
    const M = new THREE.Matrix4();
    if (m.muestra) { const p = l.pluma(M.makeTranslation(m.en?.[0] ?? u, m.en?.[2] ?? 0, m.en?.[1] ?? 0), 'muebles'); p.tubo = (mat, a, b, r) => l.tubo(mat, a, b, r, 'muebles', M, r > 0.02 ? 28 : 14); p.ruta = (mat, q, r) => l.ruta(mat, q, r, 'muebles', M); MUESTRAS[m.muestra](p, m); continue; }
    const { L, D } = colocar(m), f = PIEZAS[m.t], x = { ...m, r: [0, 0, L, D], cara: 'N' }; delete x.c; delete x.tam; delete x.rot; M.makeTranslation(m.en?.[0] ?? u, m.en?.[2] ?? m.z ?? 0, m.en?.[1] ?? 0); if (!m.en) u += L + 0.25;
    (FINAS[m.t] || f)(l.pluma(M, 'muebles'), L, D, x, ctx, f);
  }
  const van = l.mallas().filter((p) => !FUERA.has(p.capa) && !p.mat.startsWith('halo') && !sin.includes(p.mat) && p.capa !== (abierto ? 'puertas' : 'abierto'));
  return hasta ? van.map((p) => ({ ...p, geometry: corta(p.geometry, hasta) })).filter((p) => p.geometry.attributes.position.count) : van;
}
// quita lo que arranca más arriba de `z`: lámparas, chimeneas, el gabinete de encima
function corta(g, z) {
  const P = g.attributes.position, van = []; for (let i = 0; i < P.count; i += 3) if (Math.min(P.getY(i), P.getY(i + 1), P.getY(i + 2)) < z) van.push(i);
  if (van.length * 3 === P.count) return g; const q = new THREE.BufferGeometry();
  for (const [k, a] of Object.entries(g.attributes)) { const s = a.itemSize, o = new a.array.constructor(van.length * 3 * s); van.forEach((i, j) => o.set(a.array.subarray(i * s, (i + 3) * s), j * 3 * s)); q.setAttribute(k, new THREE.BufferAttribute(o, s, a.normalized)); }
  return q;
}
