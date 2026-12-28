// ─────────────────────────────────────────────────────────────────────────────
//  MATERIA · madera y ladrillo de verdad
//  No son imágenes: se calculan en cada pixel, así que no se repiten ni se pixelan por más que uno se acerque.
//  · Madera: cada pieza sale de un tronco. La veta es el corte de sus anillos; por eso da vuelta en los cantos y en la testa se ven los arcos.
//    Los muebles van enchapados: hojas espejeadas (como libro abierto) y veta corrida de una puerta a la de junto.
//    Los pisos se acomodan duela por duela: ninguna se repite y las juntas de dos hileras vecinas nunca caen juntas.
//  · Ladrillo: aparejo a soga que amarra en las esquinas (soga de un lado, tizón del otro), sin astillas, con la junta remetida
//    7 mm: tiene fondo, se tapa a sí misma y recibe la sombra del ladrillo de arriba.
// ─────────────────────────────────────────────────────────────────────────────
import * as THREE from 'three';

const LIGERO = typeof matchMedia !== 'undefined' && matchMedia('(max-width: 800px)').matches;
// paso = metros por anillo · contraste · poros · nudos (0 a 1)
export const ESPECIE = {
  nogal:   { paso: 0.0046, contraste: 0.70, poro: 0.42, nudo: 0.00 },
  roble:   { paso: 0.0034, contraste: 0.40, poro: 0.85, nudo: 0.00 },
  pergola: { paso: 0.0052, contraste: 0.62, poro: 0.05, nudo: 0.55 },
  celosia: { paso: 0.0040, contraste: 0.50, poro: 0.10, nudo: 0.10 },
  tronco:  { corteza: true },
  // pisos y plafones: [ancho, largo, junta, modo] · modo 0 = duela al azar · 1 = porcelanato a un tercio · 2 = deck con tornillos · 3 = listón
  madera:        { paso: 0.0034, contraste: 0.44, poro: 0.85, nudo: 0.00, tabla: [0.12, 1.60, 0.0004, 0] },
  duelaCeramica: { paso: 0.0040, contraste: 0.36, poro: 0.40, nudo: 0.00, tabla: [0.20, 1.20, 0.0020, 1] },
  deck:          { paso: 0.0038, contraste: 0.46, poro: 0.45, nudo: 0.05, tabla: [0.14, 2.40, 0.0055, 2] },
  plafonMadera:  { paso: 0.0040, contraste: 0.46, poro: 0.30, nudo: 0.05, tabla: [0.06, 2.40, 0.0130, 3] },
};
export const esMadera = (m) => m in ESPECIE;
const suelta = (...n) => { let h = 2166136261; for (const v of n) h = Math.imul(h ^ Math.round(v * 997), 16777619); return ((h ^ (h >>> 15)) >>> 0) % 4096; };

// Le dice a cada vértice en qué parte del tronco está: x a lo largo de la fibra, y a lo ancho, z hacia el corazón; w = de qué tronco salió (+0.5 si es chapa)
export function vetear(g, { off = [0, 0, 0], familia = 0 } = {}) {
  g.computeBoundingBox(); const b = g.boundingBox, mn = b.min.toArray(), t = b.getSize(new THREE.Vector3()).toArray(), p = g.attributes.position.array, n = g.attributes.normal.array, idx = g.index, N = g.attributes.position.count, o = new Float32Array(N * 4);
  const orden = [0, 1, 2].sort((a, c) => t[c] - t[a]), menor = t[orden[2]], medio = t[orden[1]], c = mn.map((v, i) => v + t[i] / 2);
  const chapa = medio > 0.13 && (menor < 0.05 || menor > 0.10);                                   // tableros y cuerpos van enchapados; patas, vigas y molduras son macizas
  if (!chapa) {
    const s = suelta(familia, c[0] + off[0], c[1] + off[1], c[2] + off[2], t[orden[0]]);
    for (let i = 0; i < N; i++) { for (let k = 0; k < 3; k++) o[4 * i + k] = p[3 * i + orden[k]] - c[orden[k]]; o[4 * i + 3] = s; }
  } else {
    const largo = t[1] >= 0.55 || orden[0] === 1 ? 1 : orden[0], s = suelta(familia, 7) + 0.5;     // lo alto lleva la veta parada, como un buen clóset
    for (let i = 0; i < N; i += 3) {
      const a = [0, 1, 2].map((k) => Math.abs(n[3 * i + k] + n[3 * i + 3 + k] + n[3 * i + 6 + k])), cara = a.indexOf(Math.max(...a)), en = [0, 1, 2].filter((k) => k !== cara);
      const x = cara === largo ? (t[en[0]] >= t[en[1]] ? en[0] : en[1]) : largo, y = en.find((k) => k !== x);
      for (let j = i; j < i + 3; j++) { o[4 * j] = p[3 * j + x] + off[x]; o[4 * j + 1] = p[3 * j + y] + off[y] + cara * 0.37; o[4 * j + 2] = 0; o[4 * j + 3] = s; }
    }
  }
  if (idx) throw new Error('vetear: geometría con índice');
  g.setAttribute('leno', new THREE.BufferAttribute(o, 4)); return g;
}
// Pisos: la coordenada es la del cuarto; el acomodo de las duelas lo hace el sombreador
export function entablar(g) { const u = g.attributes.uv.array, N = u.length / 2, o = new Float32Array(N * 4); for (let i = 0; i < N; i++) { o[4 * i] = u[2 * i]; o[4 * i + 1] = u[2 * i + 1]; } g.setAttribute('leno', new THREE.BufferAttribute(o, 4)); return g; }

// Aparejo: junta los paños que están en el mismo plano y a la misma altura, y mide cada uno de esquina a esquina.
// hilada = (distancia a la esquina, altura, largo del paño, cuál cara) · cara 0 y 1 se turnan soga y tizón; 2 = dovelas; 3 = acostado
export function aparejar(lista, sueltos = false) {
  const planos = new Map(), caras = [];
  for (const g of lista) {
    if (g.attributes.hilada) continue;
    const p = g.attributes.position.array, n = g.attributes.normal.array, N = p.length / 3, mias = new Map();
    for (let i = 0; i < N; i += 3) {
      const nx = n[3 * i], ny = n[3 * i + 1], nz = n[3 * i + 2], eje = Math.abs(ny) > 0.7 ? 1 : Math.abs(nx) > Math.abs(nz) ? 0 : 2;
      const k = eje === 1 ? 'h' : eje + (n[3 * i + eje] > 0 ? '+' : '-') + Math.round(p[3 * i + eje] * 500), u = eje === 0 ? 2 : 0;
      let q = mias.get(k); if (!q) mias.set(k, (q = { eje, u, a: Infinity, b: -Infinity, y0: Infinity, y1: -Infinity, t: [] }));
      q.t.push(i); for (let j = i; j < i + 3; j++) { q.a = Math.min(q.a, p[3 * j + u]); q.b = Math.max(q.b, p[3 * j + u]); q.y0 = Math.min(q.y0, p[3 * j + 1]); q.y1 = Math.max(q.y1, p[3 * j + 1]); }
    }
    const h = new Float32Array(N * 4); g.setAttribute('hilada', new THREE.BufferAttribute(h, 4));
    for (const [k, q] of mias) { q.g = g; q.de = q; caras.push(q); if (q.eje !== 1) (planos.get(k) || planos.set(k, []).get(k)).push(q); }
  }
  if (sueltos) { for (const q of caras) { const p = q.g.attributes.position.array, h = q.g.attributes.hilada.array, s = 1 + suelta(q.g.attributes.position.array[0], q.g.attributes.position.array[1], q.g.attributes.position.array[2]) / 91; for (const i of q.t) for (let j = i; j < i + 3; j++) { h[4 * j] = p[3 * j + q.u] - q.a; h[4 * j + 1] = q.eje === 1 ? p[3 * j + 2] : p[3 * j + 1]; h[4 * j + 2] = s; h[4 * j + 3] = 4; } } return; }
  const raiz = (q) => { while (q.de !== q) q = q.de; return q; };
  for (const l of planos.values()) for (let i = 0; i < l.length; i++) for (let j = 0; j < i; j++) {
    const A = l[i], B = l[j]; if (Math.min(A.b, B.b) - Math.max(A.a, B.a) < -0.003 || Math.min(A.y1, B.y1) - Math.max(A.y0, B.y0) < 0.02) continue;
    const r = raiz(A), s = raiz(B); if (r !== s) { s.ma = Math.min(s.ma ?? s.a, r.ma ?? r.a); s.mb = Math.max(s.mb ?? s.b, r.mb ?? r.b); r.de = s; }
  }
  for (const q of caras) {
    const r = raiz(q), a = r.ma ?? r.a, b = r.mb ?? r.b, p = q.g.attributes.position.array, h = q.g.attributes.hilada.array;
    for (const i of q.t) for (let j = i; j < i + 3; j++) { h[4 * j] = p[3 * j + q.u] - a; h[4 * j + 1] = q.eje === 1 ? p[3 * j + 2] : p[3 * j + 1]; h[4 * j + 2] = b - a; h[4 * j + 3] = q.eje === 1 ? 3 : q.eje === 0 ? 1 : 0; }
  }
}
// Rosca de dovelas: el arco se arma con tizones parados, en número impar para que al centro quede la clave
export function rosca(eje, centro, zs, r, d0, d1, grueso = 0.12) {
  const n = Math.round(Math.PI * (r + grueso / 2) / 0.07) | 1, seg = 40, e = 0.004, ri = r - e, re = r + grueso, pos = [], nor = [], h = [];
  const V = (a, q, d) => { const t = centro - Math.cos(a) * q, z = zs + Math.sin(a) * q; return eje === 'x' ? [t, z, d] : [d, z, t]; }, D = (t, z, d) => (eje === 'x' ? [t, z, d] : [d, z, t]);
  const cara = (A, B, C, E, N, H) => { const v = [A, B, C, E], u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], w = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], m = N[0], g = (u[1] * w[2] - u[2] * w[1]) * m[0] + (u[2] * w[0] - u[0] * w[2]) * m[1] + (u[0] * w[1] - u[1] * w[0]) * m[2];
    for (const k of g > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) { pos.push(...v[k]); nor.push(...N[k]); h.push(...H[k]); } };
  for (let i = 0; i < seg; i++) {
    const a = Math.PI * i / seg, b = Math.PI * (i + 1) / seg, la = n * 0.07 * i / seg, lb = n * 0.07 * (i + 1) / seg, F = d1 - d0 + 2 * e;
    for (const [d, s] of [[d0 - e, -1], [d1 + e, 1]]) { const N = D(0, 0, s); cara(V(a, ri, d), V(b, ri, d), V(b, re, d), V(a, re, d), [N, N, N, N], [[0, la, grueso, 2], [0, lb, grueso, 2], [grueso, lb, grueso, 2], [grueso, la, grueso, 2]]); }
    const Na = D(Math.cos(a), -Math.sin(a), 0), Nb = D(Math.cos(b), -Math.sin(b), 0);
    cara(V(a, ri, d0 - e), V(b, ri, d0 - e), V(b, ri, d1 + e), V(a, ri, d1 + e), [Na, Nb, Nb, Na], [[0, la, F, 2], [0, lb, F, 2], [F, lb, F, 2], [F, la, F, 2]]);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('hilada', new THREE.Float32BufferAttribute(h, 4)); return g;
}

// ── Sombreadores ─────────────────────────────────────────────────────────────
const COMUN = /* glsl */`
varying vec3 vMundo; uniform vec3 uSolD;
float h1(float n){ return fract(sin(n * 12.9898) * 43758.5453); }
float h2(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float h3(vec3 p){ p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
float ve(float pixel, float tam){ return 1.0 - smoothstep(0.30, 1.0, pixel / tam); }                 // un detalle más chico que el pixel se apaga: nada de hormigueo
vec3 relieve(vec3 N, float hx, float hy, float fd){ vec3 a = dFdx(-vViewPosition), b = dFdy(-vViewPosition), R1 = cross(b, N), R2 = cross(N, a); float det = dot(a, R1) * fd; return normalize(abs(det) * N - sign(det) * (hx * R1 + hy * R2)); }
`;
const MADERA = /* glsl */`
varying vec4 vLeno; uniform vec4 uEsp, uTabla;
float mAlto, mRug;
// p = lugar en el tronco · s = de cuál tronco · testa = corte a través de la fibra · f = tamaño del pixel (a lo largo, a lo ancho)
vec3 tronco(vec3 p, float s, float testa, vec2 f, out float alto, out float rug){
  float a = h1(s + 0.7), b = h1(s + 3.1), c = h1(s + 5.9), d = h1(s + 9.3); vec3 q = p + vec3(a, b, c) * 37.0;
  float y0 = (a - 0.5) * 0.11, z0 = 0.022 + 0.085 * b * b;                                             // qué tan lejos del corazón se cortó la tabla
  vec2 vaga = vec2(n2(vec2(q.x * 0.9, s)) - 0.5, n2(vec2(q.x * 1.3, s + 40.0)) - 0.5) * vec2(0.050, 0.030);
  vec2 k = vec2(p.y - y0 + vaga.x, p.z + z0 + vaga.y);
  float r = length(k) + p.x * (0.004 + 0.010 * c) * (d < 0.5 ? -1.0 : 1.0) + (n3(q * vec3(2.2, 16.0, 16.0)) - 0.5) * 0.0065 + (n3(q * vec3(7.0, 70.0, 70.0)) - 0.5) * 0.0013;
  float nudo = 0.0, dn = 1.0;
  if (uEsp.w > 0.0) { float cel = floor(q.x / 0.85), hay = step(1.0 - uEsp.w, h2(vec2(cel, s))); vec2 kn = vec2((cel + 0.25 + 0.5 * h2(vec2(cel, s + 7.0))) * 0.85 - q.x, (h2(vec2(cel, s + 11.0)) - 0.5) * 0.07 - p.y);
    dn = length(kn * vec2(0.62, 1.0)) + (n2(q.xy * 90.0) - 0.5) * 0.002; float rn = 0.006 + 0.006 * h2(vec2(cel, s + 3.0)); r += hay * 0.020 * exp(-dn / 0.016); nudo = hay * (1.0 - smoothstep(rn * 0.8, rn * 1.15, dn)); }
  float paso = uEsp.x * (0.75 + 0.5 * d), fa = r / paso + 1.6 * n2(vec2(r * 95.0, s)), t = fract(fa), pix = f.y / paso;
  float tarde = smoothstep(0.30, 0.90, t) * (1.0 - smoothstep(0.93, 1.0, t)), temprana = 1.0 - smoothstep(0.02, 0.34, t);
  float vr = 1.0 - smoothstep(0.22, 0.75, pix), anillo = mix(0.36, tarde, vr) * (0.55 + 0.9 * n2(vec2(floor(fa) * 3.7, q.x * 0.7 + s)));
  float banda = n2(vec2(r * 62.0, s + 3.0)) * 0.6 + n2(vec2(r * 150.0, s + 8.0)) * 0.4; banda = smoothstep(0.30, 0.72, banda);
  float franja = n3(vec3(q.x * 0.55, q.y * 26.0, q.z * 26.0)), nube = n3(q * vec3(1.1, 7.0, 7.0));
  float fib = 0.0;
  fib += (n3(q * vec3(5.0, 420.0, 420.0)) - 0.5) * 0.55 * ve(f.y, 0.0024); fib += (n3(q * vec3(16.0, 1500.0, 1500.0)) - 0.5) * 0.45 * ve(f.y, 0.00067);
  #ifndef LIGERO
  fib += (n3(q * vec3(60.0, 5200.0, 5200.0)) - 0.5) * 0.35 * ve(f.y, 0.00020);
  #endif
  // poros: rayitas de 2 a 9 mm a lo largo de la fibra; en el encino se juntan al arrancar cada anillo
  float po = 0.0; float dens = uEsp.z * mix(0.35, 1.0, temprana * uEsp.z);
  for (int i = 0; i < 2; i++) { float e = i == 0 ? 1.0 : 1.9; vec2 g = vec2(q.x / 0.0075, (q.y + q.z * 1.7) / 0.00046) * e + float(i) * 17.3; g.x += h1(floor(g.y) + s) * 9.0; vec2 ce = floor(g), u = fract(g) - 0.5; float az = h2(ce + s);
    po += step(1.0 - 0.36 * dens, az) * (1.0 - smoothstep(0.24, 0.48, abs(u.y))) * (1.0 - smoothstep(0.25 + 0.2 * fract(az * 91.0), 0.5, abs(u.x))) * (i == 0 ? 1.0 : 0.6); }
  float vp = ve(f.y, 0.00060); po = mix(0.13 * dens, po, vp);
  if (testa > 0.5) {                                                                                   // la testa: anillos en arco, poros redondos y radios que salen del corazón
    float ang = atan(k.y, k.x), rad = n2(vec2(ang * max(r, 0.01) / 0.0011, r * 28.0)); vec2 g = q.yz / 0.00055, ce = floor(g); vec2 u = fract(g) - 0.5; float az = h2(ce + s);
    po = step(1.0 - 0.55 * dens, az) * (1.0 - smoothstep(0.18, 0.40, length(u))) * vp; fib = (rad - 0.5) * 0.45 * ve(f.y, 0.0018); anillo *= 1.35;
  }
  float C = uEsp.y;
  vec3 col = mix(vec3(1.13, 1.10, 1.05), vec3(0.60, 0.54, 0.48), clamp(anillo * C * 0.95, 0.0, 1.0)); col *= mix(vec3(1.08, 1.07, 1.06), vec3(0.80, 0.77, 0.74), banda * C);
  col *= 1.0 + (franja - 0.5) * vec3(0.30, 0.36, 0.42) * (0.35 + C) + (nube - 0.5) * vec3(0.12, 0.14, 0.17);
  col *= 1.0 + fib * vec3(0.26, 0.29, 0.32); col *= 1.0 - po * vec3(0.44, 0.50, 0.54);
  col = mix(col, vec3(0.40, 0.27, 0.18) * (0.75 + 0.5 * fract(dn / 0.0016) * ve(f.y, 0.0016)), nudo * 0.85);
  if (testa > 0.5) col *= vec3(0.70, 0.66, 0.62);
  alto = -0.00016 * po - 0.00004 * anillo + 0.00007 * fib; rug = 0.10 * po - 0.05 * anillo + 0.05 * fib + testa * 0.15;
  return col;
}
vec3 pieza(vec4 L, float testa, vec2 f, out float alto, out float rug){
  vec3 p = L.xyz; float s = floor(L.w), junta = 0.0, extra = 0.0, tono = 1.0; vec3 suma = vec3(1.0);
  #ifdef TABLA
    float A = uTabla.x, G = uTabla.y, J = uTabla.z, fila = floor(p.y / A), y = p.y - fila * A, corre = uTabla.w == 1.0 ? mod(fila, 3.0) / 3.0 : fract(fila * 0.38197 + 0.13);
    float jit = uTabla.w == 1.0 ? 0.0 : 0.20, x = p.x / G + corre, i = floor(x), j0 = i + (h2(vec2(i, fila)) - 0.5) * jit;
    if (x < j0) { i -= 1.0; j0 = i + (h2(vec2(i, fila)) - 0.5) * jit; } else { float jn = i + 1.0 + (h2(vec2(i + 1.0, fila)) - 0.5) * jit; if (x >= jn) { i += 1.0; j0 = jn; } }
    float j1 = i + 1.0 + (h2(vec2(i + 1.0, fila)) - 0.5) * jit; s = floor(h2(vec2(i * 3.1 + 0.5, fila * 1.7)) * 4096.0);
    float dy = min(y, A - y), dx = min(x - j0, j1 - x) * G, m = J * 0.5, o = min(dx, dy), pf = max(f.x, f.y), bis = uTabla.w == 1.0 ? 0.0010 : uTabla.w >= 2.0 ? 0.0030 : 0.0014;
    vec2 cu = clamp((min(vec2(dx, dy) + vec2(f.x, f.y) * 0.5, vec2(m)) - max(vec2(dx, dy) - vec2(f.x, f.y) * 0.5, vec2(-m))) / vec2(max(f.x, 1e-6), max(f.y, 1e-6)), 0.0, 1.0); junta = max(cu.x, cu.y); float lejos = smoothstep(0.004, 0.030, pf); junta = mix(junta, clamp(2.0 * (m + 0.0004) / A, 0.0, 1.0), lejos);
    float borde = (1.0 - smoothstep(0.0, bis, o - m)) * ve(pf, bis * 2.5); extra = -borde * borde * bis * 0.55 * (1.0 - lejos) - junta * 0.002 * (1.0 - lejos); suma *= 1.0 - 0.16 * borde * (1.0 - lejos);
    p = vec3((x - j0) * G, y - A * 0.5, 0.0); tono = 1.0 + (h1(s + 1.3) - 0.5) * 0.24; suma *= mix(vec3(1.0), vec3(1.04, 1.0, 0.94), h1(s + 2.2));
    if (uTabla.w == 2.0) { vec2 t = vec2(abs(mod(p.x + 0.28, 0.56) - 0.28), abs(abs(p.y) - A * 0.5 + 0.024)); if (dx < 0.05) t.x = abs(dx - 0.022); float d = length(t); float tor = 1.0 - smoothstep(0.0036 - pf * 0.5, 0.0036 + pf * 0.5, d); suma = mix(suma, vec3(0.42, 0.45, 0.50) * (d < 0.0016 ? 0.25 : 1.0), tor * ve(pf, 0.006)); extra -= tor * 0.0006 * ve(pf, 0.006); }
  #else
    if (fract(L.w) > 0.25) {                                                                           // chapa: hojas de 15 a 22 cm, abiertas como libro
      float A = 0.15 + 0.07 * h1(s + 21.0), i = floor(p.y / A), y = p.y - i * A, o = min(y, A - y); if (mod(i, 2.0) > 0.5) y = A - y; p.y = y - A * 0.5; p.z = 0.0;
      suma *= 1.0 - 0.10 * (1.0 - smoothstep(0.0, 0.0004 + f.y, o)) * ve(f.y, 0.004);
    } else tono = 1.0 + (h1(s + 1.3) - 0.5) * 0.20;
  #endif
  vec3 c = tronco(p, s, testa, f, alto, rug) * suma * tono; alto += extra;
  #ifdef TABLA
    c = mix(c, uTabla.w == 1.0 ? vec3(0.42, 0.40, 0.38) : vec3(0.05, 0.04, 0.03), junta * (uTabla.w >= 2.0 ? 0.96 : 0.80)); rug += junta * 0.3;
  #endif
  return c;
}`;
const CORTEZA = /* glsl */`
varying vec4 vLeno; uniform vec4 uEsp, uTabla;
vec3 pieza(vec4 L, float testa, vec2 f, out float alto, out float rug){
  vec3 q = L.xyz * vec3(1.0, 1.0, 1.0) + h1(floor(L.w)) * 20.0; float w = (n3(q * vec3(9.0, 30.0, 30.0)) - 0.5) * 0.02;
  float a = 1.0 - abs(2.0 * n3((q + w) * vec3(11.0, 62.0, 62.0)) - 1.0), b = 1.0 - abs(2.0 * n3((q - w) * vec3(26.0, 140.0, 140.0)) - 1.0), g = n3(q * vec3(300.0, 700.0, 700.0));
  float grieta = smoothstep(0.80, 0.98, a) * 0.8 + smoothstep(0.86, 1.0, b) * 0.4 * ve(f.y, 0.006);
  alto = -0.0055 * grieta + 0.0006 * g * ve(f.y, 0.002); rug = 0.0; return mix(vec3(1.10, 1.06, 1.0), vec3(0.30, 0.25, 0.21), clamp(grieta, 0.0, 1.0)) * (0.80 + 0.35 * g) * mix(vec3(1.0), vec3(0.86, 0.98, 0.80), smoothstep(0.6, 0.8, n3(q * 5.0)) * 0.5);
}`;
const LADRILLO = /* glsl */`
varying vec4 vHilada;
// Dónde cae este punto: distancia a la orilla de su ladrillo (positiva adentro), de qué ladrillo es, y en qué parte
float hoyos(vec2 p, float s, float cuantos){                                // poros sueltos: uno por celda, de tamaño y forma distintos
  vec2 c = floor(p), u = fract(p); float h = 0.0;
  for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) { vec2 q = c + vec2(i, j); float a = h2(q + s), b = h2(q + s + 5.3), r = 0.10 + 0.34 * a * a; vec2 d = u - vec2(i, j) - vec2(0.2 + 0.6 * b, 0.2 + 0.6 * h2(q + s + 8.1)); d = vec2(d.x * (0.6 + 0.8 * b), d.y); h = max(h, step(1.0 - cuantos, h2(q + s + 2.7)) * (1.0 - smoothstep(r * 0.55, r, length(d)))); }
  return h; }
float orilla(vec2 p, vec4 H, out vec2 id, out vec2 en, out vec2 tam){
  float fila = floor(p.y / 0.07), fy = p.y - fila * 0.07, L = H.z, x0 = 0.0, x1 = L, k = 0.0, par = mod(fila + H.w, 2.0);
  if (H.w > 3.5) { id = vec2(floor(L * 91.0 + 0.5), 7.0); en = p; tam = vec2(0.24, 0.07); return 0.02; }
  if (H.w < 1.5) p.x = clamp(p.x, 0.0002, max(L - 0.0002, 0.0002));
  if (H.w > 2.5) { x0 = floor(p.x / 0.25) * 0.25; x1 = x0 + 0.25; k = x0; }
  else if (H.w > 1.5) { if (L > 0.16) { float j = mod(fila, 2.0) < 0.5 ? 0.12 : L - 0.12; if (p.x < j) x1 = j; else { x0 = j; k = 1.0; } } }
  else if (L > 0.45) { float n = max(2.0, floor(L / 0.125 + 0.5)), m = L / n, c = par < 0.5 ? 0.0 : m; k = floor((p.x + c) / (2.0 * m)); x0 = max(0.0, k * 2.0 * m - c); x1 = min(L, (k + 1.0) * 2.0 * m - c); }
  else if (L > 0.16) { float j = par < 0.5 ? 0.125 : L - 0.125; if (p.x < j) x1 = j; else { x0 = j; k = 1.0; } }
  id = vec2(k + floor(L * 91.0), fila + H.w * 57.0); en = vec2(p.x - x0, fy); tam = vec2(max(x1 - x0, 0.01), 0.07);
  float g = 0.005, az = h2(id + 4.7) - 0.5, izq = p.x - x0 - (x0 > 0.002 ? g : -0.02), der = x1 - p.x - (x1 < L - 0.002 ? g : -0.02);   // en la esquina el ladrillo llega al filo
  fy += az * 0.0016 * (en.x / max(tam.x, 0.01) - 0.5) + (h2(id + 9.1) - 0.5) * 0.0012;                         // nadie los pone perfectamente a nivel
  float ruido = (n2(p * 85.0) - 0.5) * 0.0022 + (n2(p * 310.0) - 0.5) * 0.0011; vec2 d = vec2(min(izq, der), min(fy, 0.07 - fy) - g); float r = 0.0035;
  return min(max(d.x, d.y), 0.0) * 0.0 + (d.x < r && d.y < r ? r - length(vec2(r) - d) : min(d.x, d.y)) + ruido;
}
float alturaL(vec2 p, vec4 H, float f, out float d){
  vec2 id, en, tam; d = orilla(p, H, id, en, tam); float cara = smoothstep(-0.0010, 0.0024, d), poro = max(hoyos(p * 210.0, id.x, 0.17), hoyos(p * 460.0, id.y, 0.20) * 0.6) * ve(f, 0.0035);
  float cunha = (h2(id + 1.9) - 0.5) * 0.0016 * (en.x / tam.x - 0.5) + (h2(id + 2.9) - 0.5) * 0.0014;            // cada pieza asoma o se mete un pelo
  float piel = (n2(p * 55.0 + id) - 0.5) * 0.0011 + (n2(p * 700.0) - 0.5) * 0.00035 * ve(f, 0.0014) - poro * 0.0012;
  float mezcla = -0.0068 + (n2(p * 260.0) - 0.5) * 0.0011 * ve(f, 0.004) + (n2(p * 1100.0) - 0.5) * 0.0004 * ve(f, 0.0009) - 0.0012 * smoothstep(-0.001, -0.005, d);
  return mix(mezcla, cunha + piel, cara);
}
vec3 colorL(vec2 p, vec4 H, float f, float d, float cara){
  vec2 id, en, tam; orilla(p, H, id, en, tam); float a = h2(id), b = h2(id + 17.0), c = h2(id + 31.0), vb = 1.0 - smoothstep(0.05, 0.30, f);
  vec3 arena = mix(vec3(0.640, 0.420, 0.232), vec3(0.545, 0.352, 0.198), a); arena = mix(arena, vec3(0.690, 0.490, 0.300), smoothstep(0.80, 0.95, b)); arena = mix(arena, vec3(0.420, 0.246, 0.138), smoothstep(0.90, 0.98, c) * 0.75);
  arena = mix(vec3(0.592, 0.390, 0.218), arena, vb);
  float quema = smoothstep(0.35, 1.0, abs(en.x / tam.x - 0.5) * 2.0) * step(0.72, h2(id + 5.0)); arena *= 1.0 - 0.20 * quema * vb;                        // puntas tostadas por el horno
  arena *= 1.0 + (n2(p * 24.0 + id * 3.0) - 0.5) * 0.20 * vb + (n2(p * 130.0) - 0.5) * 0.16 * ve(f, 0.007) + (n2(p * 620.0) - 0.5) * 0.16 * ve(f, 0.0016);
  arena = mix(arena, vec3(0.30, 0.17, 0.10), max(hoyos(p * 210.0, id.x, 0.17), hoyos(p * 460.0, id.y, 0.20) * 0.6) * 0.40 * ve(f, 0.0035)); arena = mix(arena, vec3(0.78, 0.66, 0.50), smoothstep(0.83, 0.90, n2(p * 410.0 + 9.0)) * 0.45 * ve(f, 0.0025));   // poros y granos de arena
  vec3 mezcla = vec3(0.560, 0.470, 0.355) * (0.90 + 0.20 * n2(p * 9.0)) * (1.0 + (n2(p * 900.0) - 0.5) * 0.34 * ve(f, 0.0011) + (n2(p * 300.0) - 0.5) * 0.18 * ve(f, 0.0033));
  vec3 r = mix(mezcla, arena, cara); return r * (1.0 + (n2(p * vec2(0.9, 0.45)) - 0.5) * 0.10);                                                           // y el paño entero, un poco lavado por el tiempo
}`;

const VERT_POS = (a, v) => (s) => {
  s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 ${a}; ${v === 'vLeno' ? 'varying' : 'varying'} vec4 ${v}; varying vec3 vMundo;`)
    .replace('#include <project_vertex>', `#include <project_vertex>\n${v} = ${a}; vMundo = (modelMatrix * vec4(transformed, 1.0)).xyz;${v === 'vLeno' ? ' vLeno.x += fract(modelMatrix[3].y * 0.173) * 9.0;' : ''}`);   // cada piso usa otro tramo del tronco
};
export const luzDeSol = { value: new THREE.Vector3(0.4, 0.8, 0.4) };

export function hacerMadera(m, k) {
  const e = ESPECIE[k], t = e.tabla, esp = new THREE.Vector4(e.paso || 0.004, e.contraste || 0.5, e.poro || 0, e.nudo || 0), tabla = new THREE.Vector4(...(t || [1, 1, 0, 0]));
  m.defines = { ...m.defines, ...(LIGERO ? { LIGERO: '' } : {}), ...(t ? { TABLA: '' } : {}), ...(e.corteza ? { CORTEZA: '' } : {}) };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uEsp: { value: esp }, uTabla: { value: tabla }, uSolD: luzDeSol }); VERT_POS('leno', 'vLeno')(s);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + COMUN + '\n#ifdef CORTEZA\n' + CORTEZA + '\n#else\n' + MADERA + '\n#endif\nfloat gAlto, gRug, gHx, gHy;')
      .replace('#include <map_fragment>', /* glsl */`{
        vec4 L = vLeno, lx = dFdx(vLeno), ly = dFdy(vLeno); vec3 nl = cross(lx.xyz, ly.xyz); float ln = length(nl), testa = ln > 1e-14 && abs(nl.x) > 0.72 * ln ? 1.0 : 0.0;
        vec2 f = vec2(length(vec2(lx.x, ly.x)), max(length(vec2(lx.y, ly.y)), length(vec2(lx.z, ly.z)))); L.w = floor(L.w * 2.0 + 0.5) * 0.5;
        diffuseColor.rgb *= pieza(L, testa, f, gAlto, gRug); gHx = dFdx(gAlto); gHy = dFdy(gAlto);
        #ifndef LIGERO
        if (f.y < 0.0011) { float a, b; vec4 M = L; M.xyz = L.xyz + lx.xyz; pieza(M, testa, f, a, b); gHx = a - gAlto; M.xyz = L.xyz + ly.xyz; pieza(M, testa, f, a, b); gHy = a - gAlto; }
        #endif
      }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + gRug, 0.05, 1.0);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = relieve(normal, gHx * 1.6, gHy * 1.6, faceDirection);');
  };
}
export function hacerLadrillo(m) {
  m.defines = { ...m.defines, ...(LIGERO ? { LIGERO: '' } : {}) };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uSolD: luzDeSol }); VERT_POS('hilada', 'vHilada')(s);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + COMUN + LADRILLO + '\nfloat gHx, gHy, gJunta, gSombra;')
      .replace('#include <map_fragment>', /* glsl */`{
        vec4 H = vHilada; H.w = floor(H.w + 0.5); vec2 p = H.xy, px = dFdx(vHilada.xy), py = dFdy(vHilada.xy); float f = max(length(px), length(py)), d, dp;
        vec3 a = dFdx(vMundo), b = dFdy(vMundo), N = normalize(cross(a, b)); vec3 V = normalize(cameraPosition - vMundo); if (dot(N, V) < 0.0) N = -N;
        vec3 q1 = cross(b, N), q2 = cross(N, a), T = q1 * px.x + q2 * py.x, B = q1 * px.y + q2 * py.y; T /= max(length(T), 1e-9); B /= max(length(B), 1e-9); float sg = dot(a, q1) < 0.0 ? -1.0 : 1.0; T *= sg; B *= sg;
        vec3 v = vec3(dot(V, T), dot(V, B), dot(V, N)), l = vec3(dot(uSolD, T), dot(uSolD, B), dot(uSolD, N)); float cerca = 1.0 - smoothstep(0.0015, 0.0050, f);
        float h = alturaL(p, H, f, d);
        if (cerca > 0.0) for (int i = 0; i < 3; i++) { p = H.xy + clamp(v.xy / max(v.z, 0.22), -3.0, 3.0) * h * cerca; h = alturaL(p, H, f, d); }                // la junta tiene fondo: de lado, el ladrillo la tapa
        float cara = mix(smoothstep(-0.0010 - f * 0.5, 0.0008 + f * 0.5, d), 0.80, smoothstep(0.012, 0.045, f)); gJunta = 1.0 - cara;
        gHx = (alturaL(p + px, H, f, dp) - h) * (1.0 - smoothstep(0.004, 0.012, f)); gHy = (alturaL(p + py, H, f, dp) - h) * (1.0 - smoothstep(0.004, 0.012, f));
        gSombra = 0.0; if (l.z > 0.02) { vec2 id, en, tam; float o = orilla(p + clamp(l.xy / l.z, -2.5, 2.5) * 0.0055, H, id, en, tam); gSombra = smoothstep(-0.0012 - f * 0.5, 0.0012 + f * 0.5, o) * gJunta; gSombra = mix(gSombra, 0.10, smoothstep(0.008, 0.03, f)); }
        diffuseColor.rgb *= colorL(p, H, f, d, cara);
      }`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = relieve(normal, gHx, gHy, faceDirection);')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse *= 1.0 - 0.80 * gSombra; reflectedLight.indirectDiffuse *= 1.0 - 0.34 * gJunta; reflectedLight.indirectSpecular *= 1.0 - 0.7 * gJunta;');
  };
}
