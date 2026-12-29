// ─────────────────────────────────────────────────────────────────────────────
//  GRABADORA · corre el mismo constructor del molde 3D, pero en lugar de mallas
//  apunta cada pieza con sus medidas. De aquí salen todos los planos: si una
//  medida cambia en publico/src/datos, el plano cambia con ella.
//
//  Cada pieza queda en metros, marco de la planta (x, y) y altura z:
//    caja  { p: [4 esquinas], z0, z1 }     cil  { c, r, z0, z1 }     esf { c, z, r: [rx, rz] }
//    tubo  { a, b, r }                     forma { p: contorno, z0, z1 }
// ─────────────────────────────────────────────────────────────────────────────
import * as THREE from 'three';
import { Lote, colocar } from '../../publico/src/motor/lote.js';
import { construir } from '../../publico/src/motor/construir.js';
import { PIEZAS } from '../../publico/src/motor/piezas.js';

const V = new THREE.Vector3(), pt = (M, x, z, y) => { V.set(x, z, y); if (M) V.applyMatrix4(M); return [V.x, V.z, V.y]; };   // → [x, y, z]
const P = Lote.prototype;
const apunta = (l, r) => { (l.rec ??= []).push(l.marca ? { ...r, m: l.marca } : r); };

P.caja = function (mat, x1, y1, x2, y2, z0, z1, capa = 'estructura', M = null) {
  if (Math.abs(x2 - x1) < 1e-4 || Math.abs(y2 - y1) < 1e-4 || Math.abs(z1 - z0) < 1e-4) return;
  const p = [[x1, y1], [x2, y1], [x2, y2], [x1, y2]].map(([x, y]) => pt(M, x, 0, y).slice(0, 2)), dz = pt(M, 0, 0, 0)[2];
  apunta(this, { k: 'caja', mat, capa, p, z0: Math.min(z0, z1) + dz, z1: Math.max(z0, z1) + dz });
};
P.cilindro = function (mat, cx, cy, r, z0, z1, capa = 'muebles', M = null, seg, rTop = r) {
  const c = pt(M, cx, 0, cy); apunta(this, { k: 'cil', mat, capa, c: c.slice(0, 2), r: Math.max(r, rTop), r0: r, r1: rTop, z0: z0 + c[2], z1: z1 + c[2] });
};
P.esfera = function (mat, cx, cy, cz, r, capa = 'vegetacion', M = null, esc = [1, 1, 1]) {
  const c = pt(M, cx, cz, cy); apunta(this, { k: 'esf', mat, capa, c: c.slice(0, 2), z: c[2], r: r * Math.max(esc[0], esc[2]), rz: r * esc[1] });
};
P.tubo = function (mat, a, b, r, capa = 'instalaciones', M = null) { apunta(this, { k: 'tubo', mat, capa, a: pt(M, a[0], a[2], a[1]), b: pt(M, b[0], b[2], b[1]), r }); };
P.ruta = function (mat, pts, r, capa = 'instalaciones', M = null) { for (let i = 0; i < pts.length - 1; i++) this.tubo(mat, pts[i], pts[i + 1], r, capa, M); };
P.disco = function (mat, cx, cy, cz, r, g, eje = 'u', capa = 'muebles', M = null) {
  const d = eje === 'u' ? [g / 2, 0] : [0, g / 2]; apunta(this, { k: 'disco', mat, capa, a: pt(M, cx - d[0], cz, cy - d[1]), b: pt(M, cx + d[0], cz, cy + d[1]), r });
};
P.forma = function (mat, perfil, d0, d1, eje = 'x', capa = 'estructura', M = null) {
  const q = perfil.getPoints(8).map(v => [v.x, v.y]), f = (d) => q.map(([t, z]) => (eje === 'x' ? pt(M, t, z, d) : pt(M, d, z, t)));
  apunta(this, { k: 'forma', mat, capa, f0: f(d0), f1: f(d1) });
};
P.rosca = function () {}; P.hojas = function () {}; P.lamina = function (mat, o, a, b, uv, capa = 'muebles') { if (mat === 'arte' || mat === 'tele') return; };
P.charco = function () {}; P.banio = function () {};
P.absorbe = function (otro, sx = 1, sz = 1, ancho = 0, largo = 0) {
  const f = ([x, y, ...z]) => [sx < 0 ? ancho - x : x, sz < 0 ? largo - y : y, ...z];
  for (const r of otro.rec || []) {
    const n = { ...r }; for (const k of ['c', 'a', 'b']) if (n[k]) n[k] = f(n[k]);
    for (const k of ['p', 'f0', 'f1']) if (n[k]) n[k] = n[k].map(f);
    (this.rec ??= []).push(n);
  }
};
P.mallas = function () { const g = new THREE.BufferGeometry(); g.userData.rec = this.rec || []; this.rec = []; return [{ mat: 'x', capa: 'x', geometry: g }]; };
P.pluma = function (M, capa = 'muebles') {
  return {
    c: (mat, u1, v1, u2, v2, z0, z1) => this.caja(mat, u1, v1, u2, v2, z0, z1, capa, M),
    cil: (mat, u, v, r, z0, z1, seg, rTop) => this.cilindro(mat, u, v, r, z0, z1, capa, M, seg, rTop),
    esf: (mat, u, v, z, r, esc = [1, 1, 1]) => this.esfera(mat, u, v, z, r, capa, M, esc),
    disco: (mat, u, v, z, r, g, eje) => this.disco(mat, u, v, z, r, g, eje, capa, M),
    lam: () => {}, charco: () => {}, banio: () => {}, capa: (otra) => this.pluma(M, otra),
  };
};

// Todo el edificio: [{ nivel, rec }]
export function edificio() {
  const mat = new THREE.MeshBasicMaterial(), mats = new Proxy({}, { get: () => mat });
  const { niveles } = construir(mats);
  return niveles.map(nv => ({ nivel: nv, rec: nv.grupo.children.filter(o => !o.userData.tapa).flatMap(o => o.geometry.userData.rec || []) }));
}
// Un mueble solo, de frente: u a lo largo, v del respaldo al frente, z la altura
export function pieza(m, ctx = { H: 3.0, techo: 3.0 }) {
  const { L, D } = colocar(m), l = new Lote(); PIEZAS[m.t](l.pluma(null), L, D, m, ctx);
  return { L, D, rec: l.rec || [] };
}
