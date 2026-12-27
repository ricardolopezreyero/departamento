// Un Lote junta miles de cajas en pocas mallas (una por material y capa).
// Así 44 departamentos amueblados se dibujan con unos cientos de llamadas.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const EJE_Y = new THREE.Vector3(0, 1, 0);

// Coordenadas de textura en metros reales, proyectadas según hacia dónde mira cada cara
// `o` = punto donde arranca la primera pieza [x, y, z] (planta y altura): así las juntas caen a escuadra con el cuarto
function uvCaja(g, [ox, oy, oz] = [0, 0, 0]) {
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    if (ay >= ax && ay >= az) { uv[2 * i] = p.getX(i) - ox; uv[2 * i + 1] = p.getZ(i) - oy; }
    else if (ax >= az) { uv[2 * i] = p.getZ(i) - oy; uv[2 * i + 1] = p.getY(i) - oz; }
    else { uv[2 * i] = p.getX(i) - ox; uv[2 * i + 1] = p.getY(i) - oz; }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

// Invierte el sentido de los triángulos (hace falta después de un espejo)
function voltear(g) {
  for (const nombre of ['position', 'normal', 'uv']) {
    const a = g.attributes[nombre]; if (!a) continue;
    const v = a.array, k = a.itemSize;
    for (let i = 0; i < v.length; i += 3 * k) for (let j = 0; j < k; j++) { const t = v[i + k + j]; v[i + k + j] = v[i + 2 * k + j]; v[i + 2 * k + j] = t; }
  }
}

// Casillas de las imágenes compartidas
export const HALO = { charco: [0.004, 0.004, 0.496, 0.996], cono: [0.504, 0.004, 0.996, 0.996] };   // la textura de halos trae dos dibujos
export const galeria = i => { const c = ((i % 48) + 48) % 48, x = c % 8, y = Math.floor(c / 8); return [(x + 0.02) / 8, 1 - (y + 0.97) / 6, (x + 0.98) / 8, 1 - (y + 0.03) / 6]; };   // 8 × 6 portadas
export const escena = i => [0.004, 1 - (i + 0.995) / 3, 0.996, 1 - (i + 0.005) / 3];                    // 3 escenas de tele, una sobre otra

export class Lote {
  constructor() { this.partes = new Map(); }

  _agrega(mat, capa, g, M, uvPropia = false) {
    if (g.index) { const n = g.toNonIndexed(); g.dispose(); g = n; }
    for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal' && !(uvPropia && a === 'uv')) g.deleteAttribute(a);
    if (M) g.applyMatrix4(M);
    if (!uvPropia) uvCaja(g);
    const k = mat + '|' + capa;
    if (!this.partes.has(k)) this.partes.set(k, []);
    this.partes.get(k).push(g);
  }

  // Caja en coordenadas de planta: x,y en planta; z0–z1 en altura. Con `origen`, la textura arranca en ese punto.
  caja(mat, x1, y1, x2, y2, z0, z1, capa = 'estructura', M = null, origen = null) {
    const w = Math.abs(x2 - x1), d = Math.abs(y2 - y1), h = Math.abs(z1 - z0);
    if (w < 1e-4 || d < 1e-4 || h < 1e-4) return;
    const g = new THREE.BoxGeometry(w, h, d);
    g.translate((x1 + x2) / 2, (z0 + z1) / 2, (y1 + y2) / 2);
    if (origen) uvCaja(g, origen);
    this._agrega(mat, capa, g, M, !!origen);
  }

  cilindro(mat, cx, cy, r, z0, z1, capa = 'muebles', M = null, seg = 18, rTop = r) {
    const g = new THREE.CylinderGeometry(rTop, r, z1 - z0, seg);
    g.translate(cx, (z0 + z1) / 2, cy);
    this._agrega(mat, capa, g, M);
  }

  esfera(mat, cx, cy, cz, r, capa = 'vegetacion', M = null, esc = [1, 1, 1], detalle = 1) {
    const g = new THREE.IcosahedronGeometry(r, detalle);
    g.scale(esc[0], esc[1], esc[2]);
    g.translate(cx, cz, cy);
    this._agrega(mat, capa, g, M);
  }

  // Tubo entre dos puntos [x, y, z] (planta + altura)
  tubo(mat, a, b, r, capa = 'instalaciones', M = null, seg = r < 0.03 ? 6 : 8) {
    const A = new THREE.Vector3(a[0], a[2], a[1]), d = new THREE.Vector3(b[0], b[2], b[1]).sub(A), largo = d.length();
    if (largo < 1e-4) return;
    const g = new THREE.CylinderGeometry(r, r, largo, seg, 1, true);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(EJE_Y, d.clone().normalize()));
    g.translate(A.x + d.x / 2, A.y + d.y / 2, A.z + d.z / 2);
    this._agrega(mat, capa, g, M);
  }
  // Tubería: una ruta de puntos, con un codo en cada quiebre
  ruta(mat, pts, r, capa = 'instalaciones', M = null) {
    for (let i = 0; i < pts.length - 1; i++) this.tubo(mat, pts[i], pts[i + 1], r, capa, M);
    if (r >= 0.02) for (const p of pts.slice(1, -1)) this.esfera(mat, p[0], p[1], p[2], r * 1.1, capa, M, [1, 1, 1], 0);
  }

  // Disco acostado (ruedas, rodillos): eje 'u' o 'v'
  disco(mat, cx, cy, cz, r, g, eje = 'u', capa = 'muebles', M = null, seg = 20) {
    const geo = new THREE.CylinderGeometry(r, r, g, seg);
    if (eje === 'u') geo.rotateZ(Math.PI / 2); else geo.rotateX(Math.PI / 2);
    geo.translate(cx, cz, cy);
    this._agrega(mat, capa, geo, M);
  }

  // Perfil extruido (arcos). El perfil se dibuja en (t, altura):
  //   eje 'x' → t corre a lo ancho (x) y se extruye en y, de d0 a d1
  //   eje 'y' → t corre a lo largo (y) y se extruye en x, de d0 a d1
  forma(mat, perfil, d0, d1, eje = 'x', capa = 'estructura', M = null) {
    const g0 = new THREE.ExtrudeGeometry(perfil, { depth: d1 - d0, bevelEnabled: false, curveSegments: 14 });
    const g = g0.index ? g0.toNonIndexed() : g0;
    if (eje === 'x') g.translate(0, 0, d0);
    else {
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const t = p.getX(i); p.setX(i, d0 + p.getZ(i)); p.setZ(i, t); }
      voltear(g);
    }
    g.computeVertexNormals();
    this._agrega(mat, capa, g, M);
  }

  // Lámina: un rectángulo plano con su propia imagen (cuadros, pantallas, halos de luz).
  //   o = esquina [x, y, z]; a y b = sus dos lados [dx, dy, dz]; uv = [u0, v0, u1, v1] de la imagen
  lamina(mat, o, a, b, uv = [0, 0, 1, 1], capa = 'muebles', M = null) {
    const P = (i, j) => [o[0] + a[0] * i + b[0] * j, o[2] + a[2] * i + b[2] * j, o[1] + a[1] * i + b[1] * j];
    const T = (i, j) => [uv[0] + (uv[2] - uv[0]) * i, uv[1] + (uv[3] - uv[1]) * j];
    const g = new THREE.BufferGeometry(), q = [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]];
    g.setAttribute('position', new THREE.Float32BufferAttribute(q.flatMap(([i, j]) => P(i, j)), 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(q.flatMap(([i, j]) => T(i, j)), 2));
    g.computeVertexNormals();
    this._agrega(mat, capa, g, M, true);
  }
  // Charco de luz en el piso (o en una cubierta): disco difuso de radio r a la altura z
  charco(mat, x, y, z, r, ry = r, capa = 'halos', M = null) { this.lamina(mat, [x - r, y - ry, z], [2 * r, 0, 0], [0, 2 * ry, 0], HALO.charco, capa, M); }
  // Baño de luz sobre un muro: del punto a al punto b (en planta), de z0 (donde está la lámpara) a z1 (donde se apaga)
  banio(mat, a, b, z0, z1, capa = 'halos', M = null) { this.lamina(mat, [a[0], a[1], z0], [b[0] - a[0], b[1] - a[1], 0], [0, 0, z1 - z0], HALO.cono, capa, M); }

  // Pluma: dibuja en coordenadas locales (u a lo largo, v al fondo) de un mueble ya colocado
  // Hojas sueltas de una enredadera: cada una es un rombo de dos triángulos.
  //   lista = [[x, y, z, tamaño, giro, vuelo], …] · giro: hacia dónde mira en planta · vuelo: cuánto se despega de la vertical
  hojas(mat, lista, capa = 'vegetacion', M = null) {
    if (!lista.length) return;
    const pos = [];
    for (const [x, y, z, t, giro, vuelo] of lista) {
      const c = Math.cos(giro), s = Math.sin(giro), cv = Math.cos(vuelo), sv = Math.sin(vuelo);
      const p = (u, v) => [x + (-s * u + c * sv * v) * t, z - cv * v * t, y + (c * u + s * sv * v) * t];
      const a = p(0, 0.10), b = p(-0.30, 0), c2 = p(-0.52, 0.34), d = p(0.52, 0.34), f = p(0.30, 0), e = p(0, 1.12);   // forma de corazón
      pos.push(...a, ...b, ...c2, ...a, ...c2, ...d, ...a, ...d, ...f, ...c2, ...e, ...d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    this._agrega(mat, capa, g, M);
  }

  pluma(M, capa = 'muebles') {
    return {
      c: (mat, u1, v1, u2, v2, z0, z1, origen) => this.caja(mat, u1, v1, u2, v2, z0, z1, capa, M, origen),
      cil: (mat, u, v, r, z0, z1, seg, rTop) => this.cilindro(mat, u, v, r, z0, z1, capa, M, seg, rTop),
      esf: (mat, u, v, z, r, esc, detalle) => this.esfera(mat, u, v, z, r, capa, M, esc, detalle),
      disco: (mat, u, v, z, r, g, eje, seg) => this.disco(mat, u, v, z, r, g, eje, capa, M, seg),
      lam: (mat, o, a, b, uv) => this.lamina(mat, o, a, b, uv, capa, M),
      charco: (mat, u, v, z, r, rv = r) => this.charco(mat, u, v, z, r, rv, 'halos', M),
      banio: (mat, a, b, z0, z1) => this.banio(mat, a, b, z0, z1, 'halos', M),
      capa: (otra) => this.pluma(M, otra),
    };
  }

  // Suma otro lote, espejado si hace falta (sx, sz = ±1 alrededor de los ejes 2·cx, 2·cz)
  absorbe(otro, sx = 1, sz = 1, ancho = 0, largo = 0) {
    const M = new THREE.Matrix4().makeTranslation(sx < 0 ? ancho : 0, 0, sz < 0 ? largo : 0).multiply(new THREE.Matrix4().makeScale(sx, 1, sz));
    for (const [k, lista] of otro.partes) {
      if (!this.partes.has(k)) this.partes.set(k, []);
      for (const g0 of lista) {
        const g = g0.clone();
        if (sx < 0 || sz < 0) { g.applyMatrix4(M); if (sx * sz < 0) voltear(g); }
        this.partes.get(k).push(g);
      }
    }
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
    M.makeTranslation(m.c[0], m.z || 0, m.c[1]).multiply(R).multiply(new THREE.Matrix4().makeTranslation(-L / 2, 0, -D / 2));
    return { M, L, D };
  }
  const [x1, y1, x2, y2] = m.r;
  const cara = m.cara || 'N';
  let ox, oy, rot;
  if (cara === 'N') { ox = x1; oy = y1; rot = 0; L = x2 - x1; D = y2 - y1; }
  else if (cara === 'S') { ox = x2; oy = y2; rot = 180; L = x2 - x1; D = y2 - y1; }
  else if (cara === 'E') { ox = x2; oy = y1; rot = 90; L = y2 - y1; D = x2 - x1; }
  else { ox = x1; oy = y2; rot = 270; L = y2 - y1; D = x2 - x1; }
  M.makeTranslation(ox, m.z || 0, oy).multiply(new THREE.Matrix4().makeRotationY(-rot * Math.PI / 180));
  return { M, L, D };
}
