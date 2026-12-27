// Un Lote junta miles de cajas en pocas mallas (una por material y capa).
// Así 44 departamentos amueblados se dibujan con unos cientos de llamadas.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export class Lote {
  constructor() { this.partes = new Map(); }

  _agrega(mat, capa, g, M) {
    if (g.index) { const n = g.toNonIndexed(); g.dispose(); g = n; }
    g.deleteAttribute('uv');
    if (M) g.applyMatrix4(M);
    const k = mat + '|' + capa;
    if (!this.partes.has(k)) this.partes.set(k, []);
    this.partes.get(k).push(g);
  }

  // Caja en coordenadas de planta: x,y en planta; z0–z1 en altura
  caja(mat, x1, y1, x2, y2, z0, z1, capa = 'estructura', M = null) {
    const w = Math.abs(x2 - x1), d = Math.abs(y2 - y1), h = Math.abs(z1 - z0);
    if (w < 1e-4 || d < 1e-4 || h < 1e-4) return;
    const g = new THREE.BoxGeometry(w, h, d);
    g.translate((x1 + x2) / 2, (z0 + z1) / 2, (y1 + y2) / 2);
    this._agrega(mat, capa, g, M);
  }

  cilindro(mat, cx, cy, r, z0, z1, capa = 'muebles', M = null, seg = 18, rTop = r) {
    const g = new THREE.CylinderGeometry(rTop, r, z1 - z0, seg);
    g.translate(cx, (z0 + z1) / 2, cy);
    this._agrega(mat, capa, g, M);
  }

  esfera(mat, cx, cy, cz, r, capa = 'vegetacion', M = null, esc = [1, 1, 1]) {
    const g = new THREE.IcosahedronGeometry(r, 1);
    g.scale(esc[0], esc[1], esc[2]);
    g.translate(cx, cz, cy);
    this._agrega(mat, capa, g, M);
  }

  // Disco acostado (ruedas, rodillos): eje 'u' o 'v'
  disco(mat, cx, cy, cz, r, g, eje = 'u', capa = 'muebles', M = null) {
    const geo = new THREE.CylinderGeometry(r, r, g, 20);
    if (eje === 'u') geo.rotateZ(Math.PI / 2); else geo.rotateX(Math.PI / 2);
    geo.translate(cx, cz, cy);
    this._agrega(mat, capa, geo, M);
  }

  // Pluma: dibuja en coordenadas locales (u a lo largo, v al fondo) de un mueble ya colocado
  pluma(M, capa = 'muebles') {
    return {
      c: (mat, u1, v1, u2, v2, z0, z1) => this.caja(mat, u1, v1, u2, v2, z0, z1, capa, M),
      cil: (mat, u, v, r, z0, z1, seg, rTop) => this.cilindro(mat, u, v, r, z0, z1, capa, M, seg, rTop),
      esf: (mat, u, v, z, r, esc) => this.esfera(mat, u, v, z, r, capa, M, esc),
      disco: (mat, u, v, z, r, g, eje) => this.disco(mat, u, v, z, r, g, eje, capa, M),
      capa: (otra) => this.pluma(M, otra),
    };
  }

  // Devuelve [{ mat, capa, geometry }]
  mallas() {
    const out = [];
    for (const [k, lista] of this.partes) {
      const [mat, capa] = k.split('|');
      const geometry = lista.length === 1 ? lista[0] : mergeGeometries(lista, false);
      if (lista.length > 1) lista.forEach(g => g.dispose());
      geometry.computeBoundingSphere();
      out.push({ mat, capa, geometry });
    }
    this.partes.clear();
    return out;
  }
}

// Matriz de colocación de un mueble.
//  · { r:[x1,y1,x2,y2], cara:'N'|'S'|'E'|'O' } → respaldo contra ese lado
//  · { c:[x,y], tam:[largo,fondo], rot:grados } → centrado y girado
export function colocar(m) {
  const M = new THREE.Matrix4();
  let L, D;
  if (m.c) {
    [L, D] = m.tam;
    const R = new THREE.Matrix4().makeRotationY(-(m.rot || 0) * Math.PI / 180);
    M.makeTranslation(m.c[0], 0, m.c[1]).multiply(R).multiply(new THREE.Matrix4().makeTranslation(-L / 2, 0, -D / 2));
    return { M, L, D };
  }
  const [x1, y1, x2, y2] = m.r;
  const cara = m.cara || 'N';
  let ox, oy, rot;
  if (cara === 'N') { ox = x1; oy = y1; rot = 0; L = x2 - x1; D = y2 - y1; }
  else if (cara === 'S') { ox = x2; oy = y2; rot = 180; L = x2 - x1; D = y2 - y1; }
  else if (cara === 'E') { ox = x2; oy = y1; rot = 90; L = y2 - y1; D = x2 - x1; }
  else { ox = x1; oy = y2; rot = 270; L = y2 - y1; D = x2 - x1; }
  M.makeTranslation(ox, 0, oy).multiply(new THREE.Matrix4().makeRotationY(-rot * Math.PI / 180));
  return { M, L, D };
}
