// ─────────────────────────────────────────────────────────────────────────────
//  PLANOS · dibuja todas las láminas desde el modelo y las deja listas para el centro de planos
//  npm run planos      (Google Chrome, y pdfseparate, pdftoppm y cwebp: brew install poppler webp)
//  Salen en publico/planos/, que NO se sube al repositorio: el sitio las sirve solo con cuenta de administrador o con su liga.
// ─────────────────────────────────────────────────────────────────────────────
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdirSync, rmSync, writeFileSync, mkdtempSync, renameSync, statSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { hojas, FALTAN } from './laminas/catalogo.mjs';

const RAIZ = new URL('..', import.meta.url).pathname, SAL = join(RAIZ, 'publico/planos'), T = mkdtempSync(join(tmpdir(), 'planos-')), corre = promisify(execFile);
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const LETRA = '<link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@700&family=Inter:wght@400;600;700;800&display=block" rel="stylesheet">';
const enTandas = async (l, n, f) => { const q = [...l]; await Promise.all(Array.from({ length: n }, async () => { while (q.length) await f(q.shift()); })); };
const NOTA = { 'Arquitectura': 'El edificio completo: plantas, fachadas y cortes', 'Departamento': 'Muros, pisos, plafón, puertas, baños y alzados', 'Muebles del departamento': 'Uno por mueble, con su corte y su lista de tableros para el taller', 'Muebles de áreas comunes': 'Lobby, amenidades y parque', 'Eléctrico': 'Del transformador al último contacto', 'Hidráulico y sanitario': 'Agua fría, agua caliente, drenaje, lluvia y riego', 'Clima y ventilación': 'Aire acondicionado y extractores', 'Incendio y evacuación': 'Propuesta para Protección Civil', 'Cámaras': 'Dónde va cada una y qué alcanza a ver. Ninguna dentro de un departamento', 'Albercas, elevadores y escalera': 'Lo que se pide a un fabricante especial', 'Estructura': 'Criterio para quien va a calcular' };

const orden = Object.keys(NOTA), L = orden.flatMap(g => hojas.filter(h => h.d.grupo === g)), ids = new Set(L.map(h => h.d.id));
if (L.length !== hojas.length || ids.size !== L.length) throw new Error('Hay láminas sin grupo o con el nombre repetido');
rmSync(SAL, { recursive: true, force: true }); mkdirSync(SAL, { recursive: true });
const svg = L.map(h => { const s = h.svg(); if (/NaN|undefined/.test(s)) throw new Error('Número roto en ' + h.d.clave); if (h.fin > 224) throw new Error('Las notas se enciman en ' + h.d.clave); writeFileSync(join(SAL, h.d.id + '.svg'), s); return s; });
// Un PDF por grupo, y de ahí se separan las hojas: así las letras van adentro y el trazo sigue siendo vectorial
const imprime = async (id, l) => {
  const html = join(T, id + '.html'), pdf = join(SAL, id + '.pdf');
  writeFileSync(html, `<!DOCTYPE html><meta charset="utf-8">${LETRA}<style>@page{size:431.8mm 279.4mm;margin:0}body{margin:0}svg{display:block;width:431.8mm;height:279.35mm;break-after:page}svg:last-child{break-after:auto}</style>${l.map(i => svg[i].replace(/id="(\w+)"/g, `id="h${i}$1"`).replace(/url\(#(\w+)\)/g, `url(#h${i}$1)`)).join('')}`);
  await corre(CHROME, ['--headless=new', '--disable-gpu', '--no-pdf-header-footer', '--virtual-time-budget=12000', `--user-data-dir=${join(T, 'perfil-' + id)}`, `--print-to-pdf=${pdf}`, 'file://' + html], { maxBuffer: 1e8 });
  return pdf;
};
const grupos = orden.map(g => { const l = L.map((_, i) => i).filter(i => L[i].d.grupo === g); return { id: 'juego-' + L[l[0]].d.clave[0].toLowerCase(), l, nombre: g, nota: NOTA[g], planos: l.map(i => { const d = L[i].d; return { id: d.id, clave: d.clave, nombre: d.nombre, sub: d.sub, escala: d.escala }; }) }; });
await enTandas([{ id: 'juego-completo', l: L.map((_, i) => i) }, ...grupos], 4, async ({ id, l, nombre }) => {
  const pdf = await imprime(id, l); if (!nombre) return;
  await corre('pdfseparate', [pdf, join(T, id + '-%d.pdf')]); await corre('pdftoppm', ['-r', '34', '-png', pdf, join(T, id + '-v')], { maxBuffer: 1e8 });
  const v = readdirSync(T).filter(f => f.startsWith(id + '-v')).sort(); if (v.length !== l.length) throw new Error(`${nombre}: el PDF no trae una página por lámina`);
  for (const [n, i] of l.entries()) { renameSync(join(T, `${id}-${n + 1}.pdf`), join(SAL, L[i].d.id + '.pdf')); await corre('cwebp', ['-quiet', '-q', '82', join(T, v[n]), '-o', join(SAL, L[i].d.id + '.webp')]); }
});
for (const g of grupos) delete g.l;
writeFileSync(join(SAL, 'indice.json'), JSON.stringify({ fecha: L[0].d.fecha, edicion: L[0].d.edicion, total: L.length, completo: 'juego-completo', grupos, faltan: FALTAN }));
rmSync(T, { recursive: true, force: true });
const peso = readdirSync(SAL).reduce((s, f) => s + statSync(join(SAL, f)).size, 0); console.log(`${L.length} planos en ${grupos.length} grupos · ${(peso / 1e6).toFixed(1)} MB`);
