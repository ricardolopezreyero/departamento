// ─────────────────────────────────────────────────────────────────────────────
//  DIBUJO · de piezas en metros a una lámina a escala, en líneas (SVG)
//  Hoja: doble carta acostada, 431.8 × 279.4 mm. Una unidad del SVG = 1 mm de papel,
//  así que impresa al 100 % se puede medir con escalímetro.
// ─────────────────────────────────────────────────────────────────────────────
export const PAPEL = { w: 431.8, h: 279.4, m: 8, lado: 80 };
export const ZONA = { x: PAPEL.m + 6, y: PAPEL.m + 6, w: PAPEL.w - 2 * PAPEL.m - PAPEL.lado - 12, h: PAPEL.h - 2 * PAPEL.m - 12 };
const n = v => (Math.round(v * 100) / 100).toString(), esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

// ── Tintes: muy suaves, solo para distinguir de qué es cada cosa ─────────────
const TINTE = [
  [/^(nogal)$/, '#D9BFA3'], [/^(roble|celosia|pergola|plafonMadera|madera|duelaCeramica|deck)$/, '#EEDCC2'], [/^(blanco|cuarzo|tela|plafon)$/, '#FFFFFF'],
  [/^(inox|marco|metal|acero)/, '#DDE1E5'], [/^(negro|pantalla|goma|equipo$)/, '#B9BEC4'], [/^(vidrio|barandal|espejo|agua)/, '#DCEBF0'], [/^(hoja|pasto|pistaVerde|seto)/, '#CFE0C4'], [/^(tierra|sustrato)/, '#D8C7B0'],
  [/^(cantera|piedra|azulejo|porcelanato|exterior|mosaico|adoquin|cenefa|concreto|losa|firme|basalto)/, '#F1EEE8'], [/^(ladrillo)/, '#E8D3BF'], [/^caucho/, '#DFE3E2'], [/^tela/, '#E6E8EC'], [/^(fuego|equipoAzul)/, '#EBC9C2'],
];
export const tinte = mat => (TINTE.find(([r]) => r.test(mat)) || [0, '#F6F5F2'])[1];

// ── Proyecciones: cada pieza → contorno plano + qué tan cerca está de quien mira ──
const caja2 = q => { const a = q.map(p => p[0]), b = q.map(p => p[1]); return [Math.min(...a), Math.min(...b), Math.max(...a), Math.max(...b)]; };
const barra = (a, b, r) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d < r * 0.6) return null; const u = -(b[1] - a[1]) / d * r, v = (b[0] - a[0]) / d * r; return [[a[0] + u, a[1] + v], [b[0] + u, b[1] + v], [b[0] - u, b[1] - v], [a[0] - u, a[1] - v]]; };
const alcance = r => (r.k === 'caja' ? [r.z0, r.z1] : r.k === 'cil' ? [r.z0, r.z1] : r.k === 'esf' ? [r.z - r.rz, r.z + r.rz] : r.k === 'tubo' || r.k === 'disco' ? [Math.min(r.a[2], r.b[2]) - r.r, Math.max(r.a[2], r.b[2]) + r.r] : (z => [Math.min(...z), Math.max(...z)])([...r.f0, ...r.f1].map(p => p[2])));
const huella = r => (r.k === 'caja' ? caja2(r.p) : r.k === 'cil' || r.k === 'esf' ? [r.c[0] - r.r, r.c[1] - r.r, r.c[0] + r.r, r.c[1] + r.r] : r.k === 'tubo' || r.k === 'disco' ? (([a, b, c, d]) => [a - r.r, b - r.r, c + r.r, d + r.r])(caja2([r.a, r.b])) : caja2([...r.f0, ...r.f1]));
export const medidas = r => { const [x1, y1, x2, y2] = huella(r), [z0, z1] = alcance(r); return { x1, y1, x2, y2, z0, z1 }; };

// Planta cortada a la altura zc: lo que cruza se marca, lo de abajo se ve, lo de arriba no estorba
export function planta(rec, zc = 1.2, { bajo = -9 } = {}) {
  const out = [];
  for (const r of rec) {
    const [z0, z1] = alcance(r); if (z0 >= zc || z1 < bajo) continue;
    const f = { mat: r.mat, capa: r.capa, m: r.m, z0, z1, orden: Math.min(z1, zc), corte: z1 > zc + 1e-6 && r.k !== 'esf' };
    if (r.k === 'caja') f.p = r.p; else if (r.k === 'cil' || r.k === 'esf') { f.c = r.c; f.r = r.r; }
    else if (r.k === 'tubo') { f.p = barra(r.a, r.b, r.r); if (!f.p) { f.c = r.a.slice(0, 2); f.r = r.r; } }
    else if (r.k === 'disco') f.p = barra(r.a, r.b, r.r) || [];
    else { const [x1, y1, x2, y2] = huella(r); f.p = [[x1, y1], [x2, y1], [x2, y2], [x1, y2]]; if (z0 < zc && z1 > zc && z0 > 0.3) f.corte = false; }
    if (f.p ? f.p.length : f.r) out.push(f);
  }
  return out.sort((a, b) => a.corte - b.corte || a.orden - b.orden);
}
// Alzado o corte. `mira`: 'frente' = desde +y hacia atrás · 'atras' = desde −y · 'der' = desde +x · 'izq' = desde −x
// `corte`: plano de corte en el eje de la mirada: lo que queda delante se quita y lo que cruza se marca
export function alzado(rec, mira = 'frente', { corte = null, fondo = Infinity } = {}) {
  const enY = mira === 'frente' || mira === 'atras', cerca = mira === 'frente' || mira === 'der' ? 1 : -1, s = mira === 'frente' || mira === 'izq' ? 1 : -1;
  const u = p => s * (enY ? p[0] : p[1]), out = [];
  for (const r of rec) {
    const q = medidas(r), d0 = enY ? q.y1 : q.x1, d1 = enY ? q.y2 : q.x2, frente = cerca > 0 ? d1 : -d0, atras = cerca > 0 ? d0 : -d1, c = corte === null ? Infinity : cerca * corte;
    if (atras >= c || frente < c - fondo) continue;
    const f = { mat: r.mat, capa: r.capa, m: r.m, orden: Math.min(frente, c), corte: frente > c + 1e-6 && r.k !== 'esf', z0: q.z0, z1: q.z1 };
    if (r.k === 'cil' && r.r0 !== r.r1) { const x = u(r.c); f.p = [[x - r.r0, r.z0], [x + r.r0, r.z0], [x + r.r1, r.z1], [x - r.r1, r.z1]]; }
    else if (r.k === 'esf') { f.c = [u(r.c), r.z]; f.r = r.r; f.ry = r.rz; }
    else if (r.k === 'tubo') { const a = [u(r.a), r.a[2]], b = [u(r.b), r.b[2]]; f.p = barra(a, b, r.r); if (!f.p) { f.c = a; f.r = r.r; } }
    else if (r.k === 'disco' && Math.abs(u(r.a) - u(r.b)) < r.r * 0.5) { f.c = [u(r.a), r.a[2]]; f.r = r.r; }
    else if (r.k === 'forma') { const a = caja2(r.f0.map(p => [u(p), p[2]])); f.p = a[2] - a[0] > 0.02 ? r.f0.map(p => [u(p), p[2]]) : null; if (!f.p) { const x = [u(r.f0[0]), u(r.f1[0])]; f.p = [[Math.min(...x), q.z0], [Math.max(...x), q.z0], [Math.max(...x), q.z1], [Math.min(...x), q.z1]]; } }
    else { const a = enY ? [q.x1, q.x2] : [q.y1, q.y2], x = [s * a[0], s * a[1]].sort((i, j) => i - j); f.p = [[x[0], q.z0], [x[1], q.z0], [x[1], q.z1], [x[0], q.z1]]; }
    out.push(f);
  }
  return out.sort((a, b) => a.corte - b.corte || a.orden - b.orden);
}
// Isométrico: cada pieza en sus tres caras visibles, ordenadas para que nada se encime mal
export function isometrico(rec, giro = 32, sube = 24) {
  const g = giro * Math.PI / 180, e = sube * Math.PI / 180, cg = Math.cos(g), sg = Math.sin(g), P = (x, y, z) => [x * cg - y * sg, z * Math.cos(e) - (x * sg + y * cg) * Math.sin(e)];
  const cajas = rec.filter(r => r.k !== 'forma').map(r => ({ r, q: medidas(r) })).filter(({ q }) => q.x2 - q.x1 > 1e-4), N = cajas.length;
  // «a va detrás de b» si b queda más cerca en algún eje sin traslaparse
  const detras = (a, b) => a.x2 <= b.x1 + 1e-4 || a.y2 <= b.y1 + 1e-4 || a.z1 <= b.z0 + 1e-4;
  const traslapa = (() => { const b2 = cajas.map(({ q }) => { const e8 = [q.x1, q.x2].flatMap(x => [q.y1, q.y2].flatMap(y => [q.z0, q.z1].map(z => P(x, y, z)))); return caja2(e8); }); return (i, j) => b2[i][0] < b2[j][2] - 1e-4 && b2[j][0] < b2[i][2] - 1e-4 && b2[i][1] < b2[j][3] - 1e-4 && b2[j][1] < b2[i][3] - 1e-4; })();
  const antes = Array.from({ length: N }, () => []), falta = new Int32Array(N);
  for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) { if (!traslapa(i, j)) continue; const a = cajas[i].q, b = cajas[j].q, ab = detras(a, b), ba = detras(b, a); if (ab && !ba) { antes[i].push(j); falta[j]++; } else if (ba && !ab) { antes[j].push(i); falta[i]++; } }
  const clave = i => { const q = cajas[i].q; return (q.x1 + q.x2) * sg + (q.y1 + q.y2) * cg + (q.z0 + q.z1) * 0.5; }, libres = [], out = [], hecho = new Uint8Array(N);
  for (let i = 0; i < N; i++) if (!falta[i]) libres.push(i);
  for (let k = 0; k < N; k++) {
    let i; if (libres.length) { let m = 0; for (let j = 1; j < libres.length; j++) if (clave(libres[j]) < clave(libres[m])) m = j; i = libres.splice(m, 1)[0]; } else { i = -1; for (let j = 0; j < N; j++) if (!hecho[j] && (i < 0 || clave(j) < clave(i))) i = j; }
    if (hecho[i]) { k--; continue; } hecho[i] = 1; for (const j of antes[i]) if (!--falta[j] && !hecho[j]) libres.push(j);
    const { r, q } = cajas[i], cara = (p, luz) => out.push({ mat: r.mat, capa: r.capa, p, luz });
    if (r.k === 'esf') { out.push({ mat: r.mat, capa: r.capa, c: P(r.c[0], r.c[1], r.z), r: r.r, luz: 1 }); continue; }
    if (r.k === 'cil') {
      const S = 20, A = Array.from({ length: S }, (_, t) => t / S * 2 * Math.PI), abajo = A.map(t => P(r.c[0] + r.r0 * Math.cos(t), r.c[1] + r.r0 * Math.sin(t), r.z0)), arriba = A.map(t => P(r.c[0] + r.r1 * Math.cos(t), r.c[1] + r.r1 * Math.sin(t), r.z1));
      const iz = f => f.reduce((m, p, t) => (p[0] < f[m][0] ? t : m), 0), de = f => f.reduce((m, p, t) => (p[0] > f[m][0] ? t : m), 0);
      const tramo = (f, a, b) => { const o = []; for (let t = a; ; t = (t + 1) % S) { o.push(f[t]); if (t === b) return o; } };
      const a = tramo(abajo, de(abajo), iz(abajo)), b = tramo(abajo, iz(abajo), de(abajo)), bajo = Math.min(...a.map(p => p[1])) < Math.min(...b.map(p => p[1])) ? a : b.reverse();
      cara([...bajo, arriba[iz(arriba)], arriba[de(arriba)]], 0.93); cara(arriba, 1); continue;
    }
    const v = r.k === 'caja' ? r.p : [[q.x1, q.y1], [q.x2, q.y1], [q.x2, q.y2], [q.x1, q.y2]], c = [(q.x1 + q.x2) / 2, (q.y1 + q.y2) / 2];
    for (let t = 0; t < 4; t++) { const a = v[t], b = v[(t + 1) % 4]; let nx = b[1] - a[1], ny = -(b[0] - a[0]); if (nx * ((a[0] + b[0]) / 2 - c[0]) + ny * ((a[1] + b[1]) / 2 - c[1]) < 0) { nx = -nx; ny = -ny; } if (nx * sg + ny * cg > 1e-6) cara([P(...a, q.z0), P(...b, q.z0), P(...b, q.z1), P(...a, q.z1)], Math.abs(nx) > Math.abs(ny) ? 0.86 : 0.94); }
    cara(v.map(a => P(...a, q.z1)), 1);
  }
  return out;
}

const oscurece = (c, f) => '#' + [1, 3, 5].map(i => Math.round(parseInt(c.slice(i, i + 2), 16) * f).toString(16).padStart(2, '0')).join('');

export class Hoja {
  constructor(d) { this.d = d; this.capas = { fondo: [], dibujo: [], temas: [], cotas: [], texto: [] }; }
  // Marco de una vista: metros → milímetros de papel. (x, y) = esquina de arriba a la izquierda; `arriba` = la altura crece hacia arriba (alzados)
  vista({ x, y, escala, caja, arriba = false }) {
    const k = 1000 / escala, [x1, y1, x2, y2] = caja;
    return { k, escala, caja, w: (x2 - x1) * k, h: (y2 - y1) * k, x, y, arriba, X: v => x + (v - x1) * k, Y: v => (arriba ? y + (y2 - v) * k : y + (v - y1) * k), hoja: this };
  }
  // Dibuja las piezas de una vista. Lo que queda tapado no se escribe: el archivo pesa poco y no hay líneas de más
  piezas(v, lista, { trazo = 0.13, corte = 0.35, relleno, color = '#2B2F36', capa = 'dibujo', masa = '#3A3F47', minimo = 3, muro = m => m.capa === 'estructura' } = {}) {
    const R = 4, W = Math.ceil(v.w * R) + 2, H = Math.ceil(v.h * R) + 2, id = new Int32Array(W * H).fill(-1), F = [];
    const px = p => [(v.X(p[0]) - v.x) * R, (v.Y(p[1]) - v.y) * R];
    lista.forEach((f, i) => {
      const q = f.p ? f.p.map(px) : Array.from({ length: 16 }, (_, t) => px([f.c[0] + f.r * Math.cos(t * Math.PI / 8), f.c[1] + (f.ry || f.r) * Math.sin(t * Math.PI / 8)]));
      F.push(q); let y0 = Infinity, y1 = -Infinity; for (const p of q) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
      for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(H - 1, Math.ceil(y1)); y++) {
        const yy = Math.min(Math.max(y + 0.5, y0 + 1e-3), y1 - 1e-3), xs = []; for (let a = 0, b = q.length - 1; a < q.length; b = a++) { const [ax, ay] = q[a], [bx, by] = q[b]; if ((ay > yy) !== (by > yy)) xs.push(ax + (yy - ay) / (by - ay) * (bx - ax)); }
        xs.sort((a, b) => a - b); for (let t = 0; t + 1 < xs.length; t += 2) for (let x = Math.max(0, Math.floor(xs[t])); x <= Math.min(W - 1, Math.floor(xs[t + 1])); x++) id[y * W + x] = i;
      }
    });
    const vistos = new Uint32Array(lista.length); for (const i of id) if (i >= 0) vistos[i]++;
    const grupos = []; let clave = null;
    lista.forEach((f, i) => {
      if (vistos[i] < minimo) return;
      const solido = f.corte && muro(f), fill = solido ? masa : relleno ? relleno(f) : f.luz ? oscurece(tinte(f.mat), f.luz) : tinte(f.mat), sw = f.corte ? corte : trazo, k = `fill="${fill}" stroke="${f.sin ? 'none' : solido ? masa : color}" stroke-width="${f.sin ? 0 : solido ? 0.1 : sw}"`;
      if (k !== clave) { grupos.push([k, []]); clave = k; }
      grupos.at(-1)[1].push(f.p ? 'M' + f.p.map(p => n(v.X(p[0])) + ' ' + n(v.Y(p[1]))).join('L') + 'Z' : (() => { const r = f.r * v.k, ry = (f.ry || f.r) * v.k, cx = v.X(f.c[0]), cy = v.Y(f.c[1]); return `M${n(cx - r)} ${n(cy)}a${n(r)} ${n(ry)} 0 1 0 ${n(2 * r)} 0a${n(r)} ${n(ry)} 0 1 0 ${n(-2 * r)} 0Z`; })());
    });
    // un solo trazo por pieza: así lo de enfrente tapa a lo de atrás
    this.capas[capa].push(`<g stroke-linejoin="round" clip-path="url(#${this.recorte(v)})">${grupos.map(([k, l]) => (l.length === 1 ? `<path ${k} d="${l[0]}"/>` : `<g ${k}>${l.map(d => `<path d="${d}"/>`).join('')}</g>`)).join('')}</g>`);
    return this;
  }
  recorte(v) { this.clips ??= []; const id = 'c' + this.clips.length; this.clips.push(`<clipPath id="${id}"><rect x="${n(v.x - 0.3)}" y="${n(v.y - 0.3)}" width="${n(v.w + 0.6)}" height="${n(v.h + 0.6)}"/></clipPath>`); return id; }
  linea(v, pts, { color = '#2B2F36', w = 0.18, guion, capa = 'temas', relleno = 'none', cierra = false } = {}) {
    this.capas[capa].push(`<path d="M${pts.map(p => n(v ? v.X(p[0]) : p[0]) + ' ' + n(v ? v.Y(p[1]) : p[1])).join('L')}${cierra ? 'Z' : ''}" fill="${relleno}" stroke="${color}" stroke-width="${w}"${guion ? ` stroke-dasharray="${guion}"` : ''} stroke-linejoin="round" stroke-linecap="round"/>`); return this;
  }
  circulo(v, c, rmm, { color = '#2B2F36', w = 0.2, relleno = 'none', capa = 'temas' } = {}) { this.capas[capa].push(`<circle cx="${n(v ? v.X(c[0]) : c[0])}" cy="${n(v ? v.Y(c[1]) : c[1])}" r="${n(rmm)}" fill="${relleno}" stroke="${color}" stroke-width="${w}"/>`); return this; }
  // Texto en mm de papel. `fondo` le pone una base blanca para que se lea encima del dibujo
  texto(x, y, s, { t = 2.4, a = 'start', peso = 400, color = '#1D2127', giro = 0, fondo = false, serif = false, capa = 'texto' } = {}) {
    const g = giro ? ` transform="rotate(${giro} ${n(x)} ${n(y)})"` : '', halo = fondo ? ' stroke="#fff" stroke-width="0.9" paint-order="stroke" stroke-linejoin="round"' : '';
    this.capas[capa].push(`<text x="${n(x)}" y="${n(y)}" font-size="${t}" text-anchor="${a}"${peso !== 400 ? ` font-weight="${peso}"` : ''} fill="${color}"${serif ? ' font-family="Space Grotesk,Inter,sans-serif"' : ''}${halo}${g}>${esc(s)}</text>`); return this;
  }
  parrafo(x, y, s, ancho, { t = 2.2, alto = t * 1.38, ...o } = {}) {
    const max = ancho / (t * 0.505), L = []; let r = '';
    for (const p of String(s).split(/\s+/)) { if ((r + ' ' + p).trim().length > max && r) { L.push(r); r = p; } else r = (r + ' ' + p).trim(); } if (r) L.push(r);
    L.forEach((l, i) => this.texto(x, y + i * alto, l, { t, ...o })); return y + L.length * alto;
  }
  // Cota entre dos valores del eje. eje 'h' (horizontal, a la altura `en` mm) o 'v' (vertical, en la x `en` mm)
  cota(v, eje, a, b, en, { u = 'm', texto, desde, t = 2.1 } = {}) {
    const val = Math.abs(b - a), s = texto ?? (u === 'cm' ? (val * 100).toFixed(1).replace(/\.0$/, '') : val.toFixed(2)), c = '#5A6472', w = 0.09, C = 'cotas';
    if (eje === 'h') {
      const x1 = v.X(Math.min(a, b)), x2 = v.X(Math.max(a, b));
      this.linea(null, [[x1, en], [x2, en]], { color: c, w, capa: C }); for (const x of [x1, x2]) { this.linea(null, [[x - 0.7, en + 0.7], [x + 0.7, en - 0.7]], { color: c, w: 0.22, capa: C }); if (desde !== undefined) this.linea(null, [[x, desde], [x, en + (en > desde ? 1 : -1)]], { color: c, w: 0.06, capa: C }); }
      const cabe = x2 - x1 > s.length * t * 0.5; this.texto((x1 + x2) / 2, en - (cabe ? 0.7 : 2.6), s, { t: cabe ? t : t * 0.86, a: 'middle', color: '#2F3946', fondo: true, capa: C });
    } else {
      const y1 = Math.min(v.Y(a), v.Y(b)), y2 = Math.max(v.Y(a), v.Y(b));
      this.linea(null, [[en, y1], [en, y2]], { color: c, w, capa: C }); for (const y of [y1, y2]) { this.linea(null, [[en - 0.7, y + 0.7], [en + 0.7, y - 0.7]], { color: c, w: 0.22, capa: C }); if (desde !== undefined) this.linea(null, [[desde, y], [en + (en > desde ? 1 : -1), y]], { color: c, w: 0.06, capa: C }); }
      const cabe = y2 - y1 > s.length * t * 0.5; this.texto(en - (cabe ? 0.7 : -1.0), cabe ? (y1 + y2) / 2 : (y1 + y2) / 2 + 0.7, s, { t: cabe ? t : t * 0.86, a: cabe ? 'middle' : 'start', giro: cabe ? -90 : 0, color: '#2F3946', fondo: true, capa: C });
    }
    return this;
  }
  cadena(v, eje, vals, en, o) { const s = [...new Set(vals.map(x => Math.round(x * 1000) / 1000))].sort((a, b) => a - b); for (let i = 1; i < s.length; i++) this.cota(v, eje, s[i - 1], s[i], en, o); return this; }
  titulo(x, y, s, sub) { this.texto(x, y, s, { t: 3.1, peso: 700 }); if (sub) this.texto(x, y + 3.6, sub, { t: 2.1, color: '#6B7480' }); return this; }
  // Tabla: cols = [[título, ancho mm, alineación]]
  tabla(x, y, cols, filas, { t = 2.05, alto = 3.9 } = {}) {
    const W = cols.reduce((s, c) => s + c[1], 0); this.capas.fondo.push(`<rect x="${n(x)}" y="${n(y)}" width="${n(W)}" height="${alto + 0.4}" fill="#1D2127"/>`);
    let cx = x; cols.forEach(([s, w, a]) => { this.texto(a === 'end' ? cx + w - 1 : cx + 1, y + alto - 1.0, s, { t: t * 0.92, peso: 700, color: '#fff', a: a || 'start' }); cx += w; });
    let yy = y + alto + 0.4;
    filas.forEach((f, i) => {
      if (f.length === 1) { this.texto(x + 1, yy + alto - 1.1, f[0], { t, peso: 700, color: '#8A6A1F' }); yy += alto; return; }
      const cabe = (s, w) => { const m = Math.floor((w - 1.6) / (t * 0.5)), L = []; let r = ''; for (const p of String(s ?? '').split(/\s+/)) { if ((r + ' ' + p).trim().length > m && r) { L.push(r); r = p; } else r = (r + ' ' + p).trim(); } L.push(r); return L; };
      const celdas = f.map((s, j) => cabe(s, cols[j][1])), nl = Math.max(...celdas.map(c => c.length)), h = alto + (nl - 1) * t * 1.25;
      if (i % 2) this.capas.fondo.push(`<rect x="${n(x)}" y="${n(yy)}" width="${n(W)}" height="${n(h)}" fill="#F5F2EB"/>`);
      let c2 = x; celdas.forEach((L, j) => { const [, w, a] = cols[j]; L.forEach((s, q) => this.texto(a === 'end' ? c2 + w - 1 : c2 + 1, yy + alto - 1.15 + q * t * 1.25, s, { t, a: a || 'start', peso: j === 0 ? 600 : 400 })); c2 += w; });
      yy += h; this.linea(null, [[x, yy], [x + W, yy]], { color: '#D9D4C8', w: 0.07, capa: 'fondo' });
    });
    return yy;
  }
  norte(x, y) { this.circulo(null, [x, y], 5, { w: 0.15 }).linea(null, [[x, y + 4], [x, y - 4]], { w: 0.2 }).linea(null, [[x - 1.3, y - 1.8], [x, y - 4.4], [x + 1.3, y - 1.8]], { w: 0.2, relleno: '#1D2127', cierra: true }); this.texto(x, y - 6.2, 'Amanecer', { t: 2, a: 'middle' }); return this; }
  svg() {
    const d = this.d, P = PAPEL, bx = P.w - P.m - P.lado, tx = bx + 5, an = P.lado - 10, G = [];
    const t0 = this.capas.texto; this.capas.texto = [];
    let y = P.m + 9; this.texto(tx, y, 'DEPARTAMENTO IDEAL · SL01', { t: 2.3, peso: 700, color: '#8A6A1F' }); y += 7.5;
    this.texto(tx, y + 3, d.clave, { t: 9.5, peso: 800 }); y += 9.5; y = this.parrafo(tx, y + 1.5, d.nombre, an * 0.86, { t: 4.1, peso: 700, serif: true }) + 1; if (d.sub) y = this.parrafo(tx, y, d.sub, an, { t: 2.25, color: '#59616D' }) + 1.5;
    this.linea(null, [[bx, y], [P.w - P.m, y]], { w: 0.15, capa: 'texto' }); y += 5;
    if (d.leyenda?.length) { this.texto(tx, y, 'Simbología', { t: 2.4, peso: 700 }); y += 4.2; for (const [s, txt] of d.leyenda) { G.push(`<g transform="translate(${n(tx)} ${n(y - 1)})">${s}</g>`); y = this.parrafo(tx + 11, y, txt, an - 11, { t: 2.15 }) + 1.1; } y += 1.5; }
    if (d.notas?.length) { this.texto(tx, y, 'Notas', { t: 2.4, peso: 700 }); y += 4; d.notas.forEach((s, i) => { this.texto(tx, y, i + 1 + '.', { t: 2.15, peso: 700, color: '#8A6A1F' }); y = this.parrafo(tx + 4, y, s, an - 4, { t: 2.15 }) + 1.1; }); }
    this.fin = y;
    const yb = P.h - P.m - 47; this.linea(null, [[bx, yb], [P.w - P.m, yb]], { w: 0.15, capa: 'texto' });
    [['Escala', d.escala], ['Medidas', d.unidad || 'metros'], ['Hoja', 'doble carta (27.9 × 43.2 cm)'], ['Fecha', d.fecha], ['Edición', d.edicion]].forEach(([a, b], i) => { this.texto(tx, yb + 5 + i * 4, a, { t: 2.1, color: '#6B7480' }); this.texto(tx + 17, yb + 5 + i * 4, b, { t: 2.15, peso: 600 }); });
    this.parrafo(tx, yb + 27, d.aviso, an, { t: 1.95, color: '#59616D' }); this.texto(tx, P.h - P.m - 3, 'Imprime al 100 %, sin ajustar a la página.', { t: 1.95, color: '#59616D' });
    const caj = this.capas.texto; this.capas.texto = t0;
    const C = this.capas;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${P.w} ${P.h}" width="${P.w}mm" height="${P.h}mm" font-family="Inter,'Helvetica Neue',Arial,sans-serif"><title>${esc(d.clave + ' · ' + d.nombre)}</title><defs>${(this.clips || []).join('')}</defs><rect width="${P.w}" height="${P.h}" fill="#fff"/>${[C.fondo, C.dibujo, C.temas, C.cotas, C.texto].flat().join('')}<g><rect x="${P.m}" y="${P.m}" width="${P.w - 2 * P.m}" height="${P.h - 2 * P.m}" fill="none" stroke="#1D2127" stroke-width="0.35"/><path d="M${bx} ${P.m}V${P.h - P.m}" stroke="#1D2127" stroke-width="0.25"/>${caj.join('')}${G.join('')}</g></svg>`;
  }
}
