// ─────────────────────────────────────────────────────────────────────────────
//  FINO · la versión de cerca de cada pieza
//  La misma pieza se dibuja dos veces: de lejos con cajas simples; de cerca con
//  esta pluma, que convierte sola cada caja en madera de canto matado, cada tela
//  en un cojín con volumen y cada bola verde en un ramo de hojas.
//  Se arma hasta que alguien se acerca, un piso a la vez (ver visor/cerca.js).
// ─────────────────────────────────────────────────────────────────────────────
import * as THREE from 'three';
import { vetear } from './materia.js';

const TELA = /^tela/, MADERA = /^(nogal|roble|pergola|celosia)$/, VERDE = /^hoja/;
const LISO = /^(luz|led|vidrio|agua|espejoAgua|espejo|halo)/;                            // lo que brilla o es transparente se queda de una pieza
const azar = (s) => () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
const TELEFONO = typeof matchMedia !== 'undefined' && matchMedia('(max-width: 800px)').matches;
const semilla = (...n) => Math.abs(Math.round(n.reduce((a, b) => a * 31.7 + b * 1013.3, 7))) >>> 0;

const geo = (pos, nor, uv) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
};

// Caja con el canto matado: seis caras, doce chaflanes y ocho esquinas. La normal es la de cada cara, así el canto recoge la luz como si fuera redondo.
const SIG = [-1, 1];
export function bisel(w, h, d, r) {
  const X = w / 2, Y = h / 2, Z = d / 2, pos = [], nor = [];
  const V = (sx, sy, sz, e) => [sx * (X - (e === 0 ? 0 : r)), sy * (Y - (e === 1 ? 0 : r)), sz * (Z - (e === 2 ? 0 : r))], N = (sx, sy, sz, e) => (e === 0 ? [sx, 0, 0] : e === 1 ? [0, sy, 0] : [0, 0, sz]);
  const tri = (a, b, c) => {
    const [p, q, s] = [a, b, c].map((v) => V(...v)), u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], v = [s[0] - p[0], s[1] - p[1], s[2] - p[2]], n = N(...a);
    const n2 = N(...b), n3 = N(...c), m = [n[0] + n2[0] + n3[0], n[1] + n2[1] + n3[1], n[2] + n2[2] + n3[2]];
    const giro = (u[1] * v[2] - u[2] * v[1]) * m[0] + (u[2] * v[0] - u[0] * v[2]) * m[1] + (u[0] * v[1] - u[1] * v[0]) * m[2];
    for (const k of giro > 0 ? [a, b, c] : [a, c, b]) { pos.push(...V(...k)); nor.push(...N(...k)); }
  };
  const cara = (a, b, c, e) => { tri(a, b, c); tri(a, c, e); };
  for (const s of SIG) { cara([s, -1, -1, 0], [s, 1, -1, 0], [s, 1, 1, 0], [s, -1, 1, 0]); cara([-1, s, -1, 1], [1, s, -1, 1], [1, s, 1, 1], [-1, s, 1, 1]); cara([-1, -1, s, 2], [1, -1, s, 2], [1, 1, s, 2], [-1, 1, s, 2]); }
  for (const a of SIG) for (const b of SIG) {
    cara([a, b, -1, 0], [a, b, 1, 0], [a, b, 1, 1], [a, b, -1, 1]); cara([a, -1, b, 0], [a, 1, b, 0], [a, 1, b, 2], [a, -1, b, 2]); cara([-1, a, b, 1], [1, a, b, 1], [1, a, b, 2], [-1, a, b, 2]);
    for (const c of SIG) tri([a, b, c, 0], [a, b, c, 1], [a, b, c, 2]);
  }
  return geo(pos, nor);
}

// Cojín: caja subdividida, de esquinas muy redondas y panza. `panza` = cuánto se infla cada cara; `arruga` = ondas suaves de la tela.
export function cojin(w, h, d, { radio = 0.32, panza = 0.10, arruga = 0.0025, paso = 0.07, tope = 14, k = 1 } = {}) {
  const dim = [w, h, d], m = Math.min(w, h, d), r = m * radio, n = dim.map((v) => Math.max(3, Math.min(TELEFONO ? Math.min(10, tope) : tope, Math.round(v / (TELEFONO ? paso * 1.5 : paso)) + 2)));
  const g0 = new THREE.BoxGeometry(w, h, d, n[0], n[1], n[2]), p = g0.attributes.position, R = azar(semilla(w, h, d, k)), f = [R() * 6, R() * 6, R() * 6];
  const v = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    // los puntos se aprietan hacia las orillas: ahí es donde la tela se curva
    v.x = Math.sin(v.x / w * Math.PI) * w / 2 * 0.55 + v.x * 0.45; v.y = Math.sin(v.y / h * Math.PI) * h / 2 * 0.55 + v.y * 0.45; v.z = Math.sin(v.z / d * Math.PI) * d / 2 * 0.55 + v.z * 0.45;
    c.set(THREE.MathUtils.clamp(v.x, -w / 2 + r, w / 2 - r), THREE.MathUtils.clamp(v.y, -h / 2 + r, h / 2 - r), THREE.MathUtils.clamp(v.z, -d / 2 + r, d / 2 - r));
    v.sub(c); if (v.lengthSq() > 1e-12) v.normalize().multiplyScalar(r); v.add(c);
    const u = [v.x / (w / 2), v.y / (h / 2), v.z / (d / 2)], menor = dim.indexOf(m);
    const o = [0, 1, 2].filter((q) => q !== menor), lleno = (1 - u[o[0]] ** 2) * (1 - u[o[1]] ** 2);
    const eje = ['x', 'y', 'z'][menor]; v[eje] *= 1 - panza * 0.9 + panza * 2.2 * Math.max(0, lleno);                    // se adelgaza en la costura y se infla al centro
    v[eje] += arruga * Math.sin(v.x * 31 + f[0]) * Math.sin(v.y * 27 + f[1] + v.z * 23) * Math.sign(v[eje]) + arruga * 0.7 * Math.sin((v.x + v.z) * 17 + f[2]);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  return suave(g0);
}
// Normales suaves por posición (une las seis caras de la caja)
export function suave(g) {
  const g1 = g.index ? g : g, p = g1.attributes.position, idx = g1.index ? g1.index.array : null, mapa = new Map(), clave = (i) => Math.round(p.getX(i) * 2e4) + ',' + Math.round(p.getY(i) * 2e4) + ',' + Math.round(p.getZ(i) * 2e4);
  const suma = [], de = new Int32Array(p.count);
  for (let i = 0; i < p.count; i++) { const k = clave(i); let j = mapa.get(k); if (j === undefined) { j = suma.length; suma.push(new THREE.Vector3()); mapa.set(k, j); } de[i] = j; }
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), nT = idx ? idx.length : p.count;
  for (let t = 0; t < nT; t += 3) { const [i, j, k] = idx ? [idx[t], idx[t + 1], idx[t + 2]] : [t, t + 1, t + 2]; a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, j).sub(a); c.fromBufferAttribute(p, k).sub(a); b.cross(c); suma[de[i]].add(b); suma[de[j]].add(b); suma[de[k]].add(b); }
  suma.forEach((v) => v.normalize());
  const n = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) suma[de[i]].toArray(n, i * 3);
  g1.setAttribute('normal', new THREE.BufferAttribute(n, 3)); return g1;
}

// Curva por puntos [u, v, z], redonda en cada quiebre: mangos, tubos, cables, asas
export const curva = (pts, r, seg = 8, tension = 0.5, pasos = 0) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([u, v, z]) => new THREE.Vector3(u, z, v)), false, 'catmullrom', tension), pasos || Math.max(6, pts.length * 6), r, seg, false);
// Torno: perfil [[radio, z], …] que da la vuelta. Tazas, floreros, pesas, macetas
export const torno = (perfil, seg = 28) => new THREE.LatheGeometry(perfil.map(([r, z]) => new THREE.Vector2(Math.max(r, 1e-4), z)), seg);

// Voltea lo que haya quedado con el sentido al revés (volumen negativo)
function alDerecho(g) {
  const p = g.attributes.position.array; let v = 0;
  for (let i = 0; i < p.length; i += 9) v += p[i] * (p[i + 4] * p[i + 8] - p[i + 5] * p[i + 7]) - p[i + 1] * (p[i + 3] * p[i + 8] - p[i + 5] * p[i + 6]) + p[i + 2] * (p[i + 3] * p[i + 7] - p[i + 4] * p[i + 6]);
  if (v < 0) for (let i = 0; i < p.length; i += 9) for (let k = 0; k < 3; k++) { const t = p[i + 3 + k]; p[i + 3 + k] = p[i + 6 + k]; p[i + 6 + k] = t; }
  return g;
}
// Cuerpo por secciones [t, a, b, ra, rb]: óvalos (e = 2) que se van volviendo caja (e = 8). Tazas de baño, asientos, cofres, brazos.
// eje 'z': (a, b) = (u, v) y t es la altura · 'v': (a, b) = (u, z) · 'u': (a, b) = (v, z)
export function loft(secs, { eje = 'z', seg = 32, e = 2, plano = false } = {}) {
  const pos = [], pt = (s, i) => { const [t, a, b, ra, rb] = s, w = (i + (plano ? 0.5 : 0)) / seg * Math.PI * 2, c = Math.cos(w), n = Math.sin(w), x = a + ra * Math.sign(c) * Math.abs(c) ** (2 / e), y = b + rb * Math.sign(n) * Math.abs(n) ** (2 / e); return eje === 'z' ? [x, t, y] : eje === 'v' ? [x, y, t] : [t, y, x]; };
  for (let k = 0; k < secs.length - 1; k++) for (let i = 0; i < seg; i++) { const A = pt(secs[k], i), B = pt(secs[k], i + 1), C = pt(secs[k + 1], i + 1), D = pt(secs[k + 1], i); pos.push(...A, ...B, ...C, ...A, ...C, ...D); }
  const tapa = (s, inv) => { const o = eje === 'z' ? [s[1], s[0], s[2]] : eje === 'v' ? [s[1], s[2], s[0]] : [s[0], s[2], s[1]]; for (let i = 0; i < seg; i++) { const A = pt(s, i), B = pt(s, i + 1); pos.push(...o, ...(inv ? B : A), ...(inv ? A : B)); } };
  const nt = pos.length; tapa(secs[0], true); tapa(secs.at(-1), false);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); alDerecho(g);
  if (plano) { g.computeVertexNormals(); return g; }
  // los lados van suaves; las tapas, planas: así el canto se ve
  suave(g); const p = g.attributes.position.array, n = g.attributes.normal.array;
  for (let i = nt; i < p.length; i += 9) { const u = [p[i + 3] - p[i], p[i + 4] - p[i + 1], p[i + 5] - p[i + 2]], v = [p[i + 6] - p[i], p[i + 7] - p[i + 1], p[i + 8] - p[i + 2]], m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...m) || 1; for (let k = 0; k < 3; k++) for (let q = 0; q < 3; q++) n[i + 3 * k + q] = m[q] / l; }
  return g;
}
// Superficie de dos caras sobre una rejilla f(i/n, j/m) → [x, y, z]; `g` = grueso
function hoja2(n, m, f, grueso) {
  const P = []; for (let i = 0; i <= n; i++) { P[i] = []; for (let j = 0; j <= m; j++) P[i][j] = new THREE.Vector3(...f(i / n, j / m)); }
  const N = P.map((c, i) => c.map((_, j) => { const a = P[Math.min(n, i + 1)][j].clone().sub(P[Math.max(0, i - 1)][j]), b = P[i][Math.min(m, j + 1)].clone().sub(P[i][Math.max(0, j - 1)]); return a.cross(b).normalize(); }));
  const pos = [], nor = [], v = (i, j, s) => { const q = P[i][j], w = N[i][j]; pos.push(q.x + w.x * s * grueso / 2, q.y + w.y * s * grueso / 2, q.z + w.z * s * grueso / 2); nor.push(w.x * s, w.y * s, w.z * s); };
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) v(i + a, j + b, 1); for (const [a, b] of [[0, 0], [1, 1], [1, 0], [0, 0], [0, 1], [1, 1]]) v(i + a, j + b, -1); }
  return geo(pos, nor);
}
// Tela que cae siguiendo un perfil [[v, z], …], de u0 a u1; la onda crece conforme cuelga
export function pano(perfil, u0, u1, { onda = 0.004, n = 16, g = 0.006 } = {}) {
  const c = new THREE.CatmullRomCurve3(perfil.map(([v, z]) => new THREE.Vector3(0, z, v)), false, 'catmullrom', 0.4), m = Math.max(4, perfil.length * 3), alto = Math.max(...perfil.map(q => q[1]));
  return hoja2(n, m, (i, j) => { const q = c.getPoint(j), d = Math.min(1, (alto - q.y) * 5 + 0.15), w = Math.sin(i * 19 + 1) * 0.6 + Math.sin(i * 41 + j * 2) * 0.4; return [u0 + (u1 - u0) * i + Math.sin(j * 9) * onda * 0.6, q.y + w * onda * 0.4 * (1 - d), q.z + w * onda * d]; }, g);
}

// ── Hojas ────────────────────────────────────────────────────────────────────
// Un ramo es un cuadro con una rama pintada y recortada (texturas.js → _follaje). Cuatro dibujos en la misma hoja.
//   0 árbol de sombra · 1 hoja ancha de interior · 2 arbusto de hoja chica · 3 mata de tiras (pasto ornamental)
const CASILLA = [[0, 0.5, 0.5, 1], [0.5, 0.5, 1, 1], [0, 0, 0.5, 0.5], [0.5, 0, 1, 0.5]];
// lista de ramos: { c:[x,y,z] centro (planta, planta, altura), n:[x,y,z] hacia dónde crece, t: tamaño, g: giro }
export function ramos(lista, dibujo) {
  const pos = [], nor = [], uv = [], [u0, v0, u1, v1] = CASILLA[dibujo], N = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), q = new THREE.Vector3(), aux = new THREE.Vector3();
  for (const { c, n, luz, t, g = 0, doble } of lista) {
    N.set(n[0], n[2], n[1]).normalize(); aux.set(Math.abs(N.y) > 0.9 ? 1 : 0, Math.abs(N.y) > 0.9 ? 0 : 1, 0);
    const L = luz ? [luz[0], luz[2], luz[1]] : [N.x, N.y, N.z];
    for (let k = 0; k < (doble ? 2 : 1); k++) {                                            // cruzados: se ven desde cualquier lado
      A.crossVectors(aux, N).normalize().applyAxisAngle(N, g + k * Math.PI / 2);
      B.copy(N);
      for (const [i, j] of [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 0], [0.5, 1], [-0.5, 1]]) {
        q.set(c[0], c[2], c[1]).addScaledVector(A, i * t).addScaledVector(B, (j - 0.08) * t);
        pos.push(q.x, q.y, q.z); nor.push(L[0], L[1], L[2]); uv.push(u0 + (u1 - u0) * (i + 0.5), v0 + (v1 - v0) * j);
      }
    }
  }
  return geo(pos, nor, uv);
}
// Una masa de follaje: ramos repartidos sobre un elipsoide, y adentro una sombra oscura para que no se vea hueca
export function masa(l, mat, x, y, z, r, esc, M, capa, { dibujo = 0, tam = 0.42, cuantos = 26, k = 1, nucleo = 0.70, abre = 0.75 } = {}) {
  const R = azar(semilla(x, y, z, k)), lista = [], [ex, ez, ey] = esc;
  for (let i = 0; i < cuantos; i++) {
    const t = (i + 0.5) / cuantos, cz = 1 - 2 * t * 0.93, s = Math.sqrt(1 - cz * cz), a = i * 2.39996 + k, n = [Math.cos(a) * s, Math.sin(a) * s, cz];
    const j = [n[0] + (R() - 0.5) * abre, n[1] + (R() - 0.5) * abre, n[2] + (R() - 0.35) * abre], f = 0.62 + R() * 0.22;
    lista.push({ c: [x + n[0] * r * ex * f, y + n[1] * r * ey * f, z + n[2] * r * ez * f], n: j, luz: [n[0] * 0.8, n[1] * 0.8, n[2] * 0.8 + 0.45], t: tam * (0.8 + R() * 0.45), g: R() * 6.28 });
  }
  l._agrega('fronda' + (mat.slice(4) || '1'), capa, ramos(lista, dibujo), M, true);
  if (nucleo) l.esfera('sombraVerde', x, y, z, r * nucleo, capa, M, esc, 1);
}

// ── La pluma ─────────────────────────────────────────────────────────────────
export function plumaFina(l, M, capa = 'muebles') {
  const barata = capa === 'abierto';                                                        // la ropa y lo guardado: volumen, sin gastar de más
  const pon = (mat, g, uvPropia) => l._agrega(mat, capa, g, M, uvPropia);
  // La veta corre a lo largo de la pieza, y cada tabla sale de otra parte del tronco
  const familia = M ? M.elements[12] * 3.1 + M.elements[14] : 0, veta = (g, w, h, d, x = 0, y = 0, z = 0) => vetear(g.index ? g.toNonIndexed() : g, { off: [x, y, z], familia });
  const P = {
    fino: true, lote: l, M,
    c(mat, u1, v1, u2, v2, z0, z1, origen) {
      const w = Math.abs(u2 - u1), d = Math.abs(v2 - v1), h = Math.abs(z1 - z0), m = Math.min(w, d, h);
      if (m < 1e-4) return;
      const cx = (u1 + u2) / 2, cy = (z0 + z1) / 2, cz = (v1 + v2) / 2;
      if (origen || LISO.test(mat) || m < 0.004) return l.caja(mat, u1, v1, u2, v2, z0, z1, capa, M, origen);
      let g;
      if (VERDE.test(mat)) { g = bisel(w, h, d, Math.min(0.02, m * 0.3)); return pon('sombraVerde', g.translate(cx, cy, cz)); }
      if (TELA.test(mat) && m >= 0.035 && Math.max(w, h, d) < 2.6) { g = cojin(w, h, d, { k: cx + cz, ...(barata ? { paso: 0.16, tope: 6 } : {}) }); return pon(mat, g.translate(cx, cy, cz)); }
      const medio = [w, h, d].sort((a, b) => a - b)[1];
      g = m < 0.007 || medio < 0.012 ? new THREE.BoxGeometry(w, h, d) : bisel(w, h, d, Math.min(MADERA.test(mat) ? 0.003 : 0.0045, m * 0.22));
      if (MADERA.test(mat)) return pon(mat, veta(g, w, h, d, cx, cy, cz).translate(cx, cy, cz), true);
      pon(mat, g.translate(cx, cy, cz));
    },
    cil(mat, u, v, r, z0, z1, seg = 18, rTop = r) {
      const n = r < 0.012 ? 8 : r < 0.05 ? 16 : r < 0.12 ? 24 : 36, h = z1 - z0;
      if (LISO.test(mat) || h < 0.004) return l.cilindro(mat, u, v, r, z0, z1, capa, M, n, rTop);
      if (TELA.test(mat)) { const e = Math.min(h * 0.45, 0.03), pf = [[1e-4, z0], [r * 0.94, z0], [r, z0 + e * 0.6], [r * 1.01, (z0 + z1) / 2], [rTop, z1 - e * 0.6], [rTop * 0.9, z1 - e * 0.05], [rTop * 0.5, z1 + e * 0.12], [1e-4, z1 + e * 0.16]]; return pon(mat, torno(pf, n).translate(u, 0, v)); }
      const b = Math.min(0.003, h * 0.2, r * 0.2);
      pon(mat, torno([[1e-4, z0], [r - b, z0], [r, z0 + b], [rTop, z1 - b], [rTop - b, z1], [1e-4, z1]].flatMap((q, i, a) => (i && i < a.length - 1 ? [q, [q[0], q[1] + 1e-5]] : [q])), n).translate(u, 0, v));
    },
    esf(mat, u, v, z, r, esc = [1, 1, 1], detalle = 2) {
      if (!VERDE.test(mat)) return l.esfera(mat, u, v, z, r, capa, M, esc, Math.max(2, detalle));
      const chica = r < 0.24;                                                           // una bola verde se vuelve follaje
      masa(l, mat, u, v, z, r, esc, M, capa, { dibujo: 2, tam: chica ? r * 1.25 : 0.30, cuantos: chica ? 16 : Math.min(90, Math.round(30 + r * 60)), k: u * 3 + v, nucleo: 0.62 });
    },
    disco: (mat, u, v, z, r, g, eje, seg) => l.disco(mat, u, v, z, r, g, eje, capa, M, Math.max(seg || 20, 32)),
    lam: (mat, o, a, b, uv) => l.lamina(mat, o, a, b, uv, capa, M),
    charco: (mat, u, v, z, r, rv = r) => l.charco(mat, u, v, z, r, rv, 'halos', M),
    banio: (mat, a, b, z0, z1) => l.banio(mat, a, b, z0, z1, 'halos', M),
    capa: (otra) => plumaFina(l, M, otra),
    // Lo que solo existe de cerca
    cojin(mat, u1, v1, u2, v2, z0, z1, o) { pon(mat, cojin(u2 - u1, z1 - z0, v2 - v1, { k: u1 + v1, ...o }).translate((u1 + u2) / 2, (z0 + z1) / 2, (v1 + v2) / 2)); },
    // un cojín suelto, recargado: gira alrededor de su base
    recargado(mat, u, v, z, w, h, g, inclina = 0.25, vuelta = 0) { const q = cojin(w, h, g, { panza: 0.34, radio: 0.22, k: u * 7 + v }); q.translate(0, h / 2, 0).rotateX(-inclina).rotateY(vuelta).translate(u, z, v); pon(mat, q); },
    curva: (mat, pts, r, seg, tension, pasos) => pon(mat, curva(pts, r, seg, tension, pasos)),
    torno: (mat, u, v, perfil, seg) => pon(mat, torno(perfil, seg).translate(u, 0, v)),
    // torno acostado: el eje corre en 'u' o en 'v'
    rodillo(mat, u, v, z, perfil, eje = 'u', seg = 28) { const g = torno(perfil, seg); if (eje === 'u') g.rotateZ(-Math.PI / 2); else g.rotateX(Math.PI / 2); pon(mat, g.translate(u, z, v)); },
    toro(mat, u, v, z, R, r, eje = 'z', arco = Math.PI * 2, a0 = 0) { const g = new THREE.TorusGeometry(R, r, 10, Math.max(12, Math.round(40 * arco / 6.28)), arco); g.rotateZ(a0); if (eje === 'z') g.rotateX(Math.PI / 2); else if (eje === 'u') g.rotateY(Math.PI / 2); pon(mat, g.translate(u, z, v)); },
    // caja girada: [ancho, fondo, alto] alrededor de su centro; `gira` = [en planta, inclinación a lo largo, ladeo]
    girada(mat, u, v, z, [w, d, h], [ry = 0, rx = 0, rz = 0] = [], r) {
      let g = bisel(w, h, d, Math.min(r || 0.004, Math.min(w, d, h) * 0.24)); const uvP = MADERA.test(mat); if (uvP) g = veta(g, w, h, d, u, v, z);
      g.rotateZ(rz).rotateX(rx).rotateY(ry).translate(u, z, v); pon(mat, g, uvP);
    },
    loft(mat, secs, { veta: conVeta, ...o } = {}) { let g = loft(secs, o); if (conVeta || MADERA.test(mat)) { g.computeBoundingBox(); const b = g.boundingBox, t = b.getSize(new THREE.Vector3()), q = b.getCenter(new THREE.Vector3()); g.translate(-q.x, -q.y, -q.z); veta(g, t.x, t.y, t.z, q.x, q.y, q.z); return pon(mat, g.translate(q.x, q.y, q.z), true); } pon(mat, g); },
    // viga de sección cuadrada entre dos puntos [u, v, z]
    viga(mat, a, b, w, d) {
      const A = new THREE.Vector3(a[0], a[2], a[1]), B = new THREE.Vector3(b[0], b[2], b[1]), dir = B.clone().sub(A), h = dir.length(); let g = bisel(w, h, d, Math.min(0.006, Math.min(w, d) * 0.18)); const mad = MADERA.test(mat); if (mad) g = veta(g, w, h, d, a[0], a[1], b[2]);
      dir.normalize(); const q = Math.abs(dir.y) < 0.35 ? new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(...(() => { const x = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize(), z = new THREE.Vector3().crossVectors(x, dir); return [x, dir, z]; })())) : new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      g.applyQuaternion(q); g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); pon(mat, g, mad);
    },
    rodilloA(mat, a, b, r, seg = 14) { const A = new THREE.Vector3(a[0], a[2], a[1]), B = new THREE.Vector3(b[0], b[2], b[1]), dir = B.clone().sub(A), h = dir.length(), g = new THREE.CylinderGeometry(r, r, h, seg); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize())); g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); pon(mat, g); },
    // cojín firme y girado: [ancho, fondo, alto]
    acojinada(mat, u, v, z, [w, d, h], [ry = 0, rx = 0] = [], o) { pon(mat, cojin(w, h, d, { arruga: 0.0006, paso: 0.05, k: u + v, ...o }).rotateX(rx).rotateY(ry).translate(u, z, v)); },
    pano(mat, perfil, u0, u1, o = {}) {
      pon(mat, pano(perfil, u0, u1, o));
      if (o.flecos) { const [v, z] = perfil.at(-1), n = Math.round((u1 - u0) / 0.016); for (let i = 0; i < n; i++) { const u = u0 + (i + 0.5) * (u1 - u0) / n; P.rodilloA(mat, [u, v, z + 0.004], [u + ((i * 13) % 7 - 3) * 0.0015, v + 0.001, z - o.flecos * (0.85 + ((i * 7) % 5) * 0.05)], 0.0022, 5); } }
    },
    // cortina: n pliegues redondos que se abren un poco hacia abajo
    cae(mat, u0, u1, v, z0, z1, n, amp) { pon(mat, hoja2(n * 10, 8, (i, j) => { const t = i * n * Math.PI * 2, a = amp * (0.62 + 0.38 * (1 - j)) * (0.88 + 0.12 * Math.sin(i * 23)); return [u0 + (u1 - u0) * i + Math.sin(t * 2) * a * 0.22, z0 + (z1 - z0) * j, v + Math.cos(t + Math.sin(j * 3 + i * 9) * 0.25) * a]; }, 0.0016)); },
    paraguas(mat, u, v, z0, z1, R, n) { pon(mat, hoja2(n * 6, 8, (i, j) => { const a = i * Math.PI * 2, gajo = Math.abs(Math.sin(a * n / 2)), r = R * (0.02 + 0.98 * j) * (1 - 0.045 * gajo * j); return [u + Math.cos(a) * r, z1 - (z1 - z0) * j ** 1.15 - 0.045 * gajo * j * (1 - j * 0.3), v + Math.sin(a) * r]; }, 0.003)); },
    // otra pluma parada en (u, v), girada `ry`
    girar: (u, v, ry) => plumaFina(l, new THREE.Matrix4().multiplyMatrices(M || new THREE.Matrix4(), new THREE.Matrix4().makeTranslation(u, 0, v).multiply(new THREE.Matrix4().makeRotationY(ry))), capa),
    ramos: (mat, lista, dibujo) => pon(mat, ramos(lista, dibujo), true),
    masa: (mat, u, v, z, r, esc, o) => masa(l, mat, u, v, z, r, esc, M, capa, o),
    malla: pon,
  };
  return P;
}
