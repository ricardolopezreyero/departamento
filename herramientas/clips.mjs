// Los 6 clips para anuncios: corta el video, encuadra en vertical, pone las frases y mezcla el sonido.
//   node herramientas/clips.mjs <video 4K> <con música.wav> <sin música.wav> [id…]
// Salen a out/clips/<id>-<9x16|4x5>[-sin-musica].mp4 y la imagen fija a publico/anuncios/<id>-<medida>.jpg.
// Los mp4 no van al repositorio: se suben al almacén de videos con la llave clips/<archivo> y los sirve el tablero.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { CLIPS } from '../publico/anuncios/textos.js';

const RAIZ = join(import.meta.dirname, '..'), SALIDA = join(RAIZ, 'out/clips'), correr = promisify(execFile), ff = (...a) => correr('ffmpeg', ['-v', 'error', '-y', ...a.map(String)], { maxBuffer: 1 << 26 });
const [video, conMusica, sinMusica, ...pedido] = process.argv.slice(2);
if (!sinMusica) { console.log('node herramientas/clips.mjs <video 4K> <con música.wav> <sin música.wav> [id…]'); process.exit(1); }
mkdirSync(SALIDA, { recursive: true });
const clips = CLIPS.filter((c) => !pedido.length || pedido.includes(c.id)), MEDIDAS = { '9x16': 1920, '4x5': 1350 };
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', TMP = mkdtempSync(join(tmpdir(), 'clips-')), TORRE = 'file://' + join(RAIZ, 'publico/torre.svg');


// ── Letreros: transparentes, uno por capa ──
const hoja = (alto, x) => `<style>*{margin:0;box-sizing:border-box}body{width:1080px;height:${alto}px;position:relative;overflow:hidden;background:transparent;color:#fff;font-family:Inter}h1{font-family:'Space Grotesk';font-weight:600;letter-spacing:-.03em;text-wrap:balance}</style>${x}`;
const velo = (g) => `<div style="position:absolute;inset:0;background:${g}"></div>`;
const capas = (c, alto) => {
  const h = alto === 1920, arriba = h ? 262 : 70, abajo = h ? 350 : 40;
  const frase = (t) => hoja(alto, `${velo(c.abajo ? `linear-gradient(0deg,#0b0c10b8 ${h ? 18 : 6}%,#0b0c1080 ${h ? 38 : 30}%,#0b0c1000 ${h ? 56 : 52}%)` : `linear-gradient(180deg,#0b0c10b8,#0b0c1080 ${h ? 27 : 24}%,#0b0c1000 ${h ? 44 : 46}%)`)}<h1 style="position:absolute;${c.abajo ? `bottom:${abajo + 96}` : `top:${arriba}`}px;left:72px;right:72px;font-size:${t.length < 20 ? 128 : 106}px;line-height:.98;text-shadow:0 2px 26px #0b0c10a0">${t}</h1>`);
  return {
    f0: frase(c.frases[0]), f1: frase(c.frases[1]),
    legal: hoja(alto, `${c.abajo ? '' : velo(`linear-gradient(0deg,#0b0c10b0 ${h ? 14 : 0}%,#0b0c1000 ${h ? 30 : 17}%)`)}<p style="position:absolute;bottom:${abajo}px;left:72px;right:72px;font-size:20px;line-height:1.4;text-shadow:0 1px 8px #0b0c10">Imagen ilustrativa. Proyecto en diseño. Mapas: © OpenStreetMap, Overture, Google Open Buildings, Meta y WRI, Copernicus Sentinel-2, AWS Terrain Tiles.</p>`),
    cierre: hoja(alto, `${velo('#0b0c109c')}<div style="position:absolute;inset:0 72px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center"><img src="${TORRE}" style="width:104px"><h1 style="font-size:100px;line-height:1;margin-top:30px">Departamento Ideal</h1><p style="font-size:44px;line-height:1.3;font-weight:500;margin-top:24px;max-width:820px;text-wrap:balance">Todo en una sola renta. Valle Oriente, San Pedro.</p><div style="background:#f7931a;color:#0b0c10;font-weight:700;font-size:44px;padding:28px 48px;border-radius:20px;margin-top:54px">Pre registro gratis</div></div>`),
  };
};
const letreros = clips.flatMap((c) => Object.entries(MEDIDAS).flatMap(([m, alto]) => Object.entries(capas(c, alto)).map(([k, html]) => [`${c.id}-${m}-${k}`, html, alto])));
await Promise.all([0, 1, 2, 3, 4, 5].map(async (n) => {
  while (letreros.length) {
    const [nombre, html, alto] = letreros.shift(), pagina = join(TMP, `${nombre}.html`);
    writeFileSync(pagina, `<!doctype html><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@600&family=Inter:wght@400;500;700&display=block" rel="stylesheet">${html}`);
    await correr(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', `--user-data-dir=${join(TMP, `p${n}`)}`, '--default-background-color=00000000', '--virtual-time-budget=6000', `--window-size=1080,${alto}`, `--screenshot=${join(SALIDA, `${nombre}.png`)}`, 'file://' + pagina]);
  }
}));

// ── Encuadre: pasa por los puntos marcados con una curva suave ──
const suave = (puntos, de, a) => {
  const en = (t) => { const i = puntos.findIndex(([s]) => s >= t); if (i <= 0) return puntos[i ? puntos.length - 1 : 0][1]; const [t0, x0] = puntos[i - 1], [t1, x1] = puntos[i]; return x0 + (x1 - x0) * (t - t0) / (t1 - t0); };
  const campana = (t) => { let s = 0, w = 0; for (let d = -.6; d <= .601; d += .05) { const p = Math.exp(-d * d / .08); s += p * en(Math.min(a, Math.max(de, t + d))); w += p; } return s / w; };
  const v = []; for (let t = de; t < a + .1; t += .2) v.push(campana(t)); return v;
};
const expresion = (c, ancho) => {
  const px = suave(c.x, c.de, c.a).map((x) => Math.min(3840 - ancho, Math.max(0, 3840 * x / 100 - ancho / 2)));
  return px.slice(1).reduce((s, x, i) => Math.abs(x - px[i]) < .01 ? s : `${s}+${(x - px[i]).toFixed(2)}*clip((t-${(i * .2).toFixed(1)})/0.2,0,1)`, px[0].toFixed(2));
};

// ── Sonido: volumen parejo para redes, entrada y salida suaves ──
const volumen = async (wav, c) => Number((await correr('ffmpeg', ['-hide_banner', '-nostats', '-ss', c.de, '-t', c.a - c.de, '-i', wav, '-af', 'ebur128=framelog=quiet', '-f', 'null', '-'].map(String))).stderr.match(/I:\s+(-[\d.]+) LUFS/)[1]);
const sonido = async (wav, c, meta, tope, destino) => {
  const d = c.a - c.de, sube = Math.min(tope, meta - await volumen(wav, c));
  await ff('-ss', c.de, '-t', d, '-i', wav, '-af', `volume=${sube.toFixed(2)}dB,alimiter=limit=0.84:level=false,afade=t=in:d=0.25,afade=t=out:st=${(d - 1.1).toFixed(2)}:d=1.1`, '-c:a', 'aac', '-b:a', '192k', '-ar', 48000, destino);
};

const hacer = async (c, m, alto) => {
  const b = join(SALIDA, `${c.id}-${m}`), d = +(c.a - c.de).toFixed(2), ancho = Math.round(2160 * 1080 / alto / 2) * 2, cambio = c.cambio - c.de, fin = d - 2.5, F = .35;
  const capa = (i, de, a, nombre) => `[${i}:v]format=rgba,fade=t=in:st=${de.toFixed(2)}:d=${F}:alpha=1${a ? `,fade=t=out:st=${(a - F).toFixed(2)}:d=${F}:alpha=1` : ''}[${nombre}]`;
  const png = (k) => ['-loop', 1, '-framerate', 30, '-t', d, '-i', `${b}-${k}.png`];
  await ff('-hwaccel', 'videotoolbox', '-ss', c.de, '-t', d, '-i', video, ...png('legal'), ...png('f0'), ...png('f1'), ...png('cierre'), '-filter_complex',
    `[0:v]format=yuv444p,crop=${ancho}:2160:'${expresion(c, ancho)}':0,scale=1080:${alto}:flags=lanczos,eq=brightness=0.015:contrast=1.04:saturation=1.05,format=yuv420p[v];${capa(2, .15, cambio, 'a')};${capa(3, cambio, fin, 'b')};${capa(4, fin, 0, 'z')};
     [v][a]overlay=0:'26*pow(1-min(1,max(0,(t-0.15)/0.6)),3)':enable='lt(t,${cambio.toFixed(2)})'[v2];[v2][b]overlay=0:'26*pow(1-min(1,max(0,(t-${cambio.toFixed(2)})/0.6)),3)':enable='between(t,${cambio.toFixed(2)},${fin.toFixed(2)})'[v3];[v3][z]overlay=enable='gte(t,${fin.toFixed(2)})'[v4];[v4][1:v]overlay,format=yuv420p[s]`,
    '-map', '[s]', '-r', 30, '-t', d, '-c:v', 'libx264', '-preset', 'fast', '-crf', 19, '-maxrate', '16M', '-bufsize', '24M', '-profile:v', 'high', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-threads', 5, `${b}-mudo.mp4`);
  for (const [s, k] of [['', 'con'], ['-sin-musica', 'sin']]) await ff('-i', `${b}-mudo.mp4`, '-i', join(SALIDA, `${c.id}-${k}.m4a`), '-c', 'copy', '-movflags', '+faststart', '-shortest', `${b}${s}.mp4`);
  await ff('-ss', c.portada - c.de, '-i', `${b}.mp4`, '-frames:v', 1, '-vf', 'scale=720:-2', '-q:v', 4, join(RAIZ, 'publico/anuncios', `${c.id}-${m}.jpg`));
  console.log(`${c.id} ${m} · ${d} s`);
};
await Promise.all(clips.flatMap((c) => [sonido(conMusica, c, -14, 12, join(SALIDA, `${c.id}-con.m4a`)), sonido(sinMusica, c, -20, 13, join(SALIDA, `${c.id}-sin.m4a`))]));
const fila = clips.flatMap((c) => Object.entries(MEDIDAS).map(([m, alto]) => [c, m, alto]));
await Promise.all([0, 1, 2].map(async () => { while (fila.length) await hacer(...fila.shift()); }));
