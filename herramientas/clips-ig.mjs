// Los 27 clips de Instagram: la edición de cada uno, sus letreros y el armado. La imagen y el sonido los hace clips-ig.py.
//   npm run clips-ig -- <maestro 4K> <carpeta de sonidos> <camara.json> [v01 v02 …]     (PRUEBA=1: a la mitad de tamaño, para revisar; PORTADAS=1: solo las portadas)
// Salen a out/clips-ig/<id>-<3x4|9x16>[-sin-musica].mp4 y las portadas a publico/anuncios/instagram/. Los mp4 se suben a R2 con la llave clips/ig/<archivo>.
// de, a: segundos del recorrido (al revés = en reversa) · p: pulsos de la música que dura la toma (.795 s) · arriba: franja de color con la frase, en el trío · x, y: centro del encuadre en % · z: acercamiento · ida: va y regresa · funde: segundos de disolvencia
import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { CLIPS } from '../publico/anuncios/instagram/textos.js';

const RAIZ = join(import.meta.dirname, '..'), correr = promisify(execFile), PRUEBA = !!process.env.PRUEBA, SALIDA = join(RAIZ, PRUEBA ? 'out/clips-ig-prueba' : 'out/clips-ig'), [video, sonidos, camara, ...pedido] = process.argv.slice(2);
if (!camara) { console.log('npm run clips-ig -- <maestro 4K> <carpeta de sonidos> <camara.json> [v01 …]'); process.exit(1); }
mkdirSync(SALIDA, { recursive: true });
const una = (de, a, p, o) => ({ tomas: [{ de, a, p, ...o }] }), ARCOS = { '3x4': [190, 430, 700, 1010], '9x16': [150, 620, 780, 950] };

const EDICION = {
  v01: { musica: 19.46, ...una(11.6, 16.37, 6, { luz: 1.1 }), portada: .9 },
  v02: { musica: 22.64, ...una(103.2, 106.38, 4), portada: .75 },
  v03: { musica: 48.08, ...una(50.4, 53.58, 4, { luz: 1.1 }), portada: .5 },
  v04: { musica: 60.80, arco: ARCOS, fondo: '#8f3f26', tinta: '#f4ede2', dice: 'Todo esto es tu casa.', portada: .05, tomas: [{ de: 51.3, a: 52.095, p: 1, luz: 1.1 }, { de: 71.9, a: 72.695, p: 1, luz: 1.15 }, { de: 88.2, a: 88.995, p: 1 }, { de: 104.7, a: 105.495, p: 1 }, { de: 63.1, a: 63.895, p: 1 }, { de: 54.2, a: 54.995, p: 1 }] },
  v05: { musica: 25.82, ...una(27.6, 32.37, 6, { luz: 1.28 }), portada: .5 },
  v06: { musica: 86.24, ...una(81.65, 84.83, 4, { x: [[81.6, 44], [82.6, 44], [83, 40], [83.5, 33], [84, 26], [84.5, 19], [85, 16]] }), portada: .72 },
  v07: { musica: 41.72, ...una(59.3, 64.07, 6), portada: .82 },
  v08: { musica: 57.62, portada: .25, tomas: [{ de: 63.6, a: 64.395, p: 1 }, { de: 71.4, a: 72.195, p: 1, luz: 1.15 }, { de: 88.2, a: 88.995, p: 1 }, { de: 51, a: 51.795, p: 1, luz: 1.1 }, { de: 54, a: 54.795, p: 1 }, { de: 111.6, a: 112.395, p: 1 }] },
  v09: { musica: 51.26, ...una(68.6, 73.37, 6, { luz: 1.18 }), portada: .15 },
  v10: { musica: 35.36, ...una(72.3, 75.48, 4, { x: [[72.3, 48], [75.5, 46]], luz: 1.15 }), portada: .7 },
  v11: { musica: 67.16, portada: .2, tomas: [{ de: 63.2, a: 63.995, p: 1, z: [1.45, 1.5], x: 52, y: 78 }, { de: 67.7, a: 68.495, p: 1, z: [1.45, 1.5], x: [[67.5, 27], [68, 43], [68.5, 52]], y: 76, luz: 1.15 }, { de: 68.6, a: 69.395, p: 1, z: [1.45, 1.5], x: [[68.6, 33], [69.3, 28]], y: 78, luz: 1.15 }, { de: 83.4, a: 84.195, p: 1, z: [1.3, 1.35], x: [[83, 40], [83.5, 33], [84, 26], [84.5, 19]], y: 46 }, { de: 103.1, a: 103.895, p: 1, z: [1.45, 1.5], x: [[103, 69], [103.5, 63], [104, 58]], y: 72 }, { de: 118.2, a: 118.995, p: 1, z: [1.7, 1.8], x: 54.5, y: 12 }] },
  v12: { musica: 38.54, ...una(57.5, 60.68, 4, { luz: 1.15 }), portada: .75 },
  v13: { musica: 92.60, portada: .75, tomas: [{ de: 57.85, a: 58.4, p: 1, luz: 1.2 }, { de: 89, a: 89.795, p: 1, x: 52 }, { de: 108.6, a: 110.19, p: 2 }] },
  v14: { musica: 95.78, ...una(86.95, 90.13, 4, { x: [[86.9, 26], [87.6, 34], [88.6, 58], [89.4, 74], [90.2, 80]], luz: 1.1 }), portada: .6 },
  v15: { musica: 102.14, portada: .1, tomas: [{ de: 17.2, a: 17.995, p: 1, z: [1.5, 1.6], x: 51, y: 50 }, { de: 74.2, a: 74.995, p: 1, z: [1.45, 1.5], x: 40, y: 78, luz: 1.2 }, { de: 89.2, a: 89.995, p: 1, z: [1.45, 1.5], x: 52, y: 82 }, { de: 104.2, a: 104.995, p: 1, z: [1.4, 1.45], x: 52, y: 80 }, { de: 103.3, a: 104.095, p: 1, z: [1.3, 1.35], x: 14, y: 50, luz: 1.2 }, { de: 53.6, a: 54.395, p: 1, z: [1.45, 1.5], x: 28, y: 75 }] },
  v16: { musica: 32.18, ...una(63.05, 64.2, 4), portada: .5 },
  v17: { musica: 44.90, forma: 'trio', p: 6, arriba: { '9x16': 640 }, portada: .45, tomas: [{ de: 50.6, a: 55.37, p: 6, luz: 1.1 }, { de: 70.3, a: 75.07, p: 6, luz: 1.18 }, { de: 86.9, a: 91.67, p: 6, luz: 1.1 }] },
  v18: { musica: 29.00, ...una(52.9, 56.08, 4), portada: .55 },
  v19: { musica: 98.96, portada: .16, tomas: [0, 1, 2].map(() => ({ de: 87.9, a: 89.1, p: 2, ida: 1, luz: 1.1 })) },
  v20: { musica: 54.44, ...una(46.4, 51.17, 6, { luz: 1.12 }), portada: .95 },
  v21: { musica: 25.82, ...una(105.6, 110.37, 6), portada: .55 },
  v22: { musica: 63.98, ...una(114, 118.77, 6, { z: [1.5, 1.5], x: [[114, 49.5], [116, 51], [118.8, 53.5]], y: [67, 33] }), portada: .3 },
  v23: { musica: 19.46, arco: ARCOS, fondo: '#f4ede2', tinta: '#8f3f26', dice: 'Estás en tu casa.', ...una(113.6, 118.37, 6), portada: .6 },
  v24: { musica: 35.36, ...una(110.4, 113.58, 4), portada: .6 },
  v25: { musica: 89.42, ...una(20.4, 5, 6), portada: .02 },
  v26: { musica: 22.64, portada: .75, tomas: [{ de: 19, a: 21.385, p: 3, z: [1.25, 1.3] }, { de: 115.8, a: 118.185, p: 3, funde: .5 }] },
  v27: { musica: 70.34, ...una(118.4, 107.3, 6), portada: .97 },
};
const clips = CLIPS.filter((c) => !pedido.length || pedido.includes(c.id)).map((c) => ({ ...EDICION[c.id], id: c.id, frase: c.frase, mapa: c.mapa }));

// ── Letreros: la frase de la historia, y el fondo de color con el hueco en arco ──
const TORRE = 'file://' + join(RAIZ, 'publico/torre.svg'), MAPAS = 'Mapas: © OpenStreetMap, Overture, Google Open Buildings, Meta y WRI, Copernicus Sentinel-2, AWS Terrain Tiles.';
const letrero = (c, m) => {
  const h = m === '9x16', alto = h ? 1920 : 1440, legal = (color, sombra) => `<p style="position:absolute;top:1602px;left:72px;right:72px;font-size:20px;line-height:1.4;color:${color};${sombra}">Imagen ilustrativa. Proyecto en diseño.${c.mapa ? ' ' + MAPAS : ''}</p>`;
  const marca = (color) => `<div style="position:absolute;top:${h ? 270 : 66}px;left:72px;display:flex;align-items:center;gap:16px;color:${color};font:600 34px 'Space Grotesk';letter-spacing:-.02em"><i style="width:34px;height:46px;background:${color};-webkit-mask:url(${TORRE}) center/contain no-repeat;mask:url(${TORRE}) center/contain no-repeat"></i>Departamento Ideal</div>`;
  if (c.arco) { const [x, y, w, k] = c.arco[m], r = w / 2; return `<svg width="1080" height="${alto}" style="position:absolute;inset:0"><path fill="${c.fondo}" fill-rule="evenodd" d="M0 0H1080V${alto}H0ZM${x} ${y + k}V${y + r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + k}Z"/></svg><h1 style="position:absolute;top:${h ? 330 : 96}px;left:72px;right:72px;font-size:${h ? 132 : 128}px;line-height:.98;text-align:center;color:${c.tinta}">${c.dice}</h1>${h ? legal(c.tinta, '') : ''}`; }
  if (!h) return null;
  if (c.arriba) return `<div style="position:absolute;inset:0 0 auto;height:${c.arriba[m]}px;background:#8f3f26"></div>${marca('#f4ede2')}<h1 style="position:absolute;top:352px;left:72px;right:72px;font-size:112px;line-height:.98;color:#f4ede2">${c.frase}</h1>${legal('#fff', 'text-shadow:0 1px 8px #0b0c10,0 0 3px #0b0c10')}`;
  return `<div style="position:absolute;inset:0;background:linear-gradient(180deg,#0b0c1094,#0b0c1078 27%,#0b0c1000 43%,#0b0c1000 78%,#0b0c1060 85%,#0b0c1048)"></div>${marca('#fff')}<h1 style="position:absolute;top:352px;left:72px;right:72px;font-size:${c.frase.length < 22 ? 132 : 112}px;line-height:.98;color:#fff;text-shadow:0 2px 26px #0b0c10a0">${c.frase}</h1>${legal('#fff', 'text-shadow:0 1px 8px #0b0c10')}`;
};
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', TMP = mkdtempSync(join(tmpdir(), 'clips-ig-')), letreros = clips.flatMap((c) => ['3x4', '9x16'].map((m) => [`${c.id}-${m}`, letrero(c, m), m === '9x16' ? 1920 : 1440])).filter(([, x]) => x);
await Promise.all([0, 1, 2, 3].map(async (n) => {
  while (letreros.length) {
    const [nombre, html, alto] = letreros.shift(), pagina = join(TMP, `${nombre}.html`);
    writeFileSync(pagina, `<!doctype html><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@600&family=Inter:wght@400;500&display=block" rel="stylesheet"><style>*{margin:0;box-sizing:border-box}body{width:1080px;height:${alto}px;position:relative;overflow:hidden;background:transparent;font-family:Inter}h1{font-family:'Space Grotesk';font-weight:600;letter-spacing:-.035em;text-wrap:balance}</style>${html}`);
    const foto = () => correr(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files', `--user-data-dir=${join(TMP, `p${n}`)}`, '--default-background-color=00000000', '--virtual-time-budget=6000', `--window-size=1080,${alto}`, `--screenshot=${join(SALIDA, `${nombre}.png`)}`, 'file://' + pagina]);
    await foto().catch(foto);
  }
}));
writeFileSync(join(TMP, 'edicion.json'), JSON.stringify(clips));
if (!process.env.PORTADAS) await new Promise((si, no) => spawn('python3', [join(RAIZ, 'herramientas/clips-ig.py'), video, sonidos, camara, SALIDA, join(TMP, 'edicion.json'), ...(PRUEBA ? ['prueba'] : [])], { stdio: 'inherit' }).on('exit', (c) => c ? no(new Error('clips-ig.py: ' + c)) : si()));

// ── Portadas ──
if (!PRUEBA) for (const c of clips) for (const m of ['3x4', '9x16']) {
  const de = join(SALIDA, `${c.id}-${m}.jpg`), a = join(RAIZ, 'publico/anuncios/instagram');
  await correr('ffmpeg', ['-v', 'error', '-y', '-i', de, '-q:v', '4', join(a, `${c.id}-${m}.jpg`)]);
await correr('cwebp', ['-quiet', '-q', '80', '-resize', m === '3x4' ? '540' : '360', '0', join(a, `${c.id}-${m}.jpg`), '-o', join(a, 'mini', `${c.id}-${m}.webp`)]);
}
