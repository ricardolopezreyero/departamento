// ─────────────────────────────────────────────────────────────────────────────
//  CORTE DE LA ALBERCA · dibujo a escala con las alturas de los ojos
//  node herramientas/corte-alberca.mjs   →  out/corte-alberca.svg y .png
//  Todo sale de datos/alberca.js: si cambia una altura, el dibujo y sus números cambian solos.
// ─────────────────────────────────────────────────────────────────────────────
import { writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { ALBERCA as A, PERSONA, alturas as Z, ojos, agua, CALOR } from '../publico/src/datos/alberca.js';

const RAIZ = new URL('..', import.meta.url).pathname, S = 205, AN = 1900, AL = 1010, X = x => 70 + (x - 0.35) * S, Y = z => 690 - z * S, o = ojos(), g = agua();
const m = (v, d = 2) => v.toFixed(d) + ' m', T = PERSONA.talla / 1.70, piezas = [];
const pon = s => piezas.push(s), caja = (x1, x2, z1, z2, c, e = '') => pon(`<rect x="${X(x1)}" y="${Y(z2)}" width="${(x2 - x1) * S}" height="${(z2 - z1) * S}" fill="${c}" ${e}/>`);
const txt = (x, y, s, e = '') => pon(`<text x="${x}" y="${y}" ${e}>${s}</text>`);
const persona = (x, z0, d, pose, c) => {                     // d: 1 mira a la derecha, −1 a la izquierda
  const s = pose === 'pie' || pose === 'codos', b = s ? 0.90 : 0.08, P = ([u, z]) => `${X(x + u * d * T)},${Y(z0 + z * T)}`;
  const t = (r, ...p) => pon(`<polyline points="${p.map(P).join(' ')}" fill="none" stroke="${c}" stroke-width="${2 * r * S}" stroke-linecap="round" stroke-linejoin="round"/>`);
  t(0.066, ...(s ? [[0, 0.86], [0.02, 0.46], [0, 0.07]] : [[0, 0.07], [0.44, 0.05], [0.46, -0.38]])); t(0.036, ...(s ? [[0, 0.045], [0.15, 0.04]] : [[0.46, -0.40], [0.58, -0.41]]));
  t(0.115, [0, b + 0.04], [0, b + 0.40]); t(0.048, [0, b + 0.45], [0.01, b + 0.60]);
  const [hx, hy] = P([0.02, b + 0.682]).split(','); pon(`<ellipse cx="${hx}" cy="${hy}" rx="${0.092 * S}" ry="${0.118 * S}" fill="${c}"/>`);
  const brazo = pose === 'pie' ? [[0, b + 0.42], [0.03, b + 0.16], [0.12, b - 0.06]] : pose === 'codos' ? [[0, b + 0.42], [0.18, b + 0.36], [0.40, b + 0.45]] : [[0, b + 0.42], [0.10, b + 0.20], [0.34, b + (pose === 'sala' ? 0.12 : 0.30)]];
  pon(`<g opacity=".82">`); t(0.040, ...brazo); pon('</g>');
};
const [x1, , x2] = A.vaso, xm = x1 - A.muro, HOR = '#C9C1B4', DEN = '#D9793F', FUE = '#5E6673';
// Obra
caja(0.35, xm, -0.15, 0, HOR); caja(0.35, x2 + 0.15, -1.20, -1.00, HOR); caja(xm, x1, -1.00, Z.bajoCorona, HOR); caja(x2, x2 + 0.15, -1.00, 2.16, HOR); caja(x1, x2, A.fondo - 0.23, A.fondo, HOR);
caja(0.35, xm, -0.012, 0.0, '#8d8478'); caja(xm - 0.02, xm, 0.10, Z.bajoCorona, '#A97B4F');
caja(x2 - A.banca.ancho, x2, A.fondo, Z.banca, '#2f8797');
persona(x1 + 0.52, A.fondo, -1, 'codos', DEN); persona(x1 + 1.42, A.fondo, -1, 'pie', DEN); persona(x2 - 0.20, Z.banca, -1, 'banca', DEN);
caja(x1, x2, A.fondo, Z.agua, '#49B3CF', 'opacity=".42"'); caja(x1, x2, Z.agua - 0.012, Z.agua, '#1f93b3');
caja(A.barra[0], x1, Z.bajoCorona, Z.orilla, '#6d6458');
// Muebles de afuera
const bx = A.barra[0] - 0.22; caja(bx - 0.17, bx + 0.17, 0.64, 0.70, '#9a4a32'); caja(bx - 0.02, bx + 0.02, 0.02, 0.64, '#333'); caja(bx - 0.15, bx + 0.15, 0, 0.02, '#333');
caja(0.75, 1.45, 0.04, 0.44, '#8a9a7c'); caja(0.62, 0.80, 0, 0.85, '#76876a'); caja(1.38, 1.45, 0, 0.05, '#76876a');
persona(bx, 0.70, 1, 'banco', FUE); persona(3.55, 0, 1, 'pie', FUE); persona(1.08, 0.45, 1, 'sala', FUE);
// Línea de los ojos de quien está en la alberca, y los ojos de cada quien
pon(`<line x1="${X(0.35)}" x2="${X(x2)}" y1="${Y(o.alberca)}" y2="${Y(o.alberca)}" stroke="#D9541E" stroke-width="2.5" stroke-dasharray="11 8"/>`);
const ojo = (x, z, t, c, dy = -0.42) => { pon(`<circle cx="${X(x)}" cy="${Y(z)}" r="6" fill="#fff" stroke="${c}" stroke-width="3.5"/>`); txt(X(x), Y(z + 0) + dy * S, `<tspan class="n" fill="${c}">${m(z)}</tspan><tspan x="${X(x)}" dy="26">${t}</tspan>`, 'text-anchor="middle"'); };
ojo(1.17, o.sala, 'sentado en la sala', '#3c434e'); ojo(3.63, o.pie, 'de pie o caminando', '#3c434e', -0.38); ojo(bx + 0.08, o.banco, 'en un banco', '#3c434e', -0.38);
ojo(x1 + 1.34, o.alberca, 'de pie en la alberca', '#B8441A', -0.46); ojo(x2 - 0.28, o.banca, 'en la banca', '#B8441A', -0.42);
// Cotas
const cota = (x, a, b, t, lado = 1) => pon(`<g stroke="#2b2f36" stroke-width="2"><line x1="${X(x)}" x2="${X(x)}" y1="${Y(a)}" y2="${Y(b)}"/><line x1="${X(x) - 7}" x2="${X(x) + 7}" y1="${Y(a)}" y2="${Y(a)}"/><line x1="${X(x) - 7}" x2="${X(x) + 7}" y1="${Y(b)}" y2="${Y(b)}"/></g><text x="${X(x) + lado * 13}" y="${(Y(a) + Y(b)) / 2 + 7}" class="c" text-anchor="${lado > 0 ? 'start' : 'end'}">${t}</text>`);
cota(4.30, 0, Z.orilla, `Orilla ${m(Z.orilla)}`, -1); cota(x1 + 0.74, A.fondo, Z.agua, m(A.tirante)); cota(2.35, 0, 0.45, 'Asiento 0.45 m'); cota(xm - 0.12, A.fondo, 0, `${Math.round(-A.fondo * 100)} cm`, -1);
txt(X(2.6), Y(-0.62), 'Cámara de tubos, filtro y bomba', 'class="c" text-anchor="middle" fill="#6d6458"'); txt(X((x1 + x2) / 2), Y(-0.76), 'Paso para revisar debajo del vaso', 'class="c" text-anchor="middle" fill="#6d6458"');
txt(70, 74, 'Dentro y fuera, a la altura de los ojos', 'class="t"'); txt(70, 112, `Corte a escala. Personas de ${m(PERSONA.talla)}. Alturas sobre el piso de la terraza.`, 'class="s"');
txt(70, AL - 26, `Diferencia con quien está de pie en la alberca: ${Math.round((o.alberca - o.sala) * 100)} cm con quien está sentado, ${Math.round((o.banco - o.alberca) * 100)} cm con quien está en un banco y ${Math.round((o.pie - o.alberca) * 100)} cm con quien camina. ${g.m3.toFixed(1)} m³ por alberca, de ${CALOR.min} a ${CALOR.max} °C.`, 'class="s"');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${AN} ${AL}" width="${AN}" height="${AL}"><style>text{font:500 21px Inter,Helvetica,Arial,sans-serif;fill:#2b2f36}.t{font:600 42px "Space Grotesk",Helvetica,Arial,sans-serif;letter-spacing:-.02em}.s{font-size:22px;fill:#555b65}.n{font-weight:700;font-size:27px}.c{font-size:20px}</style><rect width="100%" height="100%" fill="#F7F3EC"/>${piezas.join('')}</svg>`;
mkdirSync(join(RAIZ, 'out'), { recursive: true }); writeFileSync(join(RAIZ, 'out/corte-alberca.svg'), svg);
execFileSync('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--disable-gpu', '--hide-scrollbars', `--window-size=${AN},${AL}`, `--screenshot=${join(RAIZ, 'out/corte-alberca.png')}`, 'file://' + join(RAIZ, 'out/corte-alberca.svg')], { stdio: 'ignore' });
console.log('out/corte-alberca.png');
