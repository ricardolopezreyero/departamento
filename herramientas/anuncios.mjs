// ─────────────────────────────────────────────────────────────────────────────
//  ANUNCIOS Y BROCHURE · arma las imágenes y el PDF con Google Chrome, sin instalar nada.
//  node herramientas/anuncios.mjs            todo
//  node herramientas/anuncios.mjs brochure   solo eso (o el id de un anuncio)
//  Necesita los renders en out/renders (ver estudio.mjs) y las fotos «real-…», pdftoppm y cwebp.
// ─────────────────────────────────────────────────────────────────────────────
import { execFile, execFileSync } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdtempSync, writeFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ANUNCIOS } from '../publico/anuncios/textos.js';
import { PRECIO, ZONA, INCLUYE, AMENIDADES, LEYENDA } from '../publico/contenido.js';

const RAIZ = new URL('..', import.meta.url).pathname, R = 'file://' + join(RAIZ, 'out/renders/'), TORRE = 'file://' + join(RAIZ, 'publico/torre.svg');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', T = mkdtempSync(join(tmpdir(), 'anuncios-'));
const pedido = process.argv.slice(2), toca = (k) => !pedido.length || pedido.includes(k);
const LETRA = '<link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600;700&display=block" rel="stylesheet">';
const BASE = `*{box-sizing:border-box;margin:0;padding:0}body{background:#0b0c10;color:#fff;font-family:Inter,sans-serif;-webkit-font-smoothing:antialiased}h1,h2{font-family:"Space Grotesk";font-weight:600;letter-spacing:-.035em;line-height:1;text-wrap:balance}`;
const corre = promisify(execFile);
// Cada turno (0 a 3) usa su propio archivo y su propio perfil, para trabajar cuatro a la vez
const chrome = (t, html, ...arg) => { const f = join(T, `p${t}.html`); writeFileSync(f, `<!DOCTYPE html><html lang="es"><meta charset="utf-8">${LETRA}${html}`); return corre(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files', `--user-data-dir=${join(T, 'perfil' + t)}`, '--virtual-time-budget=9000', ...arg, 'file://' + f]); };
const foto = async (t, html, an, al, salida, q = '88') => { const png = join(T, `p${t}.png`); await chrome(t, html, `--window-size=${an},${al}`, '--force-device-scale-factor=1', `--screenshot=${png}`); await corre('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', q, png, '--out', join(RAIZ, salida)]); };

const anuncio = (a, alto) => {
  const h = alto === 1920, cielo = a.imagen.lado === 'cielo', n = a.grande.length, letra = n < 14 ? 168 : n < 26 ? 118 : 100;
  // En historias, arriba y abajo se dejan libres: ahí la plataforma pone sus botones
  const marca = `<div style="display:flex;align-items:center;gap:16px;font:600 34px 'Space Grotesk';text-shadow:0 1px 12px #0b0c10b3"><img src="${TORRE}" style="width:44px;height:44px">Departamento Ideal</div>`;
  const texto = `<h1 style="font-size:${letra}px">${a.grande}</h1><p style="font-size:39px;line-height:1.32;font-weight:500;margin-top:24px;max-width:880px;text-wrap:balance">${a.chico}</p>`;
  const accion = `<div style="display:flex;align-items:center;justify-content:space-between;gap:30px"><div style="background:#f7931a;color:#0b0c10;font-weight:700;font-size:36px;padding:25px 40px;border-radius:18px;white-space:nowrap">${a.accion}</div><div style="font-size:22px;line-height:1.35;text-align:right;max-width:330px">Imagen ilustrativa.<br>Proyecto en diseño.</div></div>`;
  // cielo: el título va sobre el cielo y el edificio queda completo. Si no, la foto va limpia arriba y el texto abajo
  const corte = h ? 1090 : 830, tira = cielo ? alto : corte + 90, clave = cielo || h ? 'v-' : 'f-';
  const velo = cielo ? 'linear-gradient(180deg,#0b0c10cc 0,#0b0c1099 34%,#0b0c1000 56%),linear-gradient(0deg,#0b0c10e6 0,#0b0c1080 14%,#0b0c1000 32%)' : 'linear-gradient(0deg,#0b0c10 0,#0b0c1000 17%),linear-gradient(180deg,#0b0c10a6 0,#0b0c1000 24%)';
  return `<style>${BASE}</style><body style="width:1080px;height:${alto}px;position:relative;overflow:hidden"><div style="position:absolute;inset:0 0 auto;height:${tira}px"><img src="${R}${clave}${a.imagen.foto}.jpg" style="width:100%;height:100%;display:block;object-fit:cover;object-position:${h || cielo ? `50% ${a.imagen.y}%` : `${a.imagen.x ?? 50}% 50%`}"><div style="position:absolute;inset:0;background:${velo}"></div></div>
  <div style="position:absolute;inset:0;padding:${h ? '250px 72px 370px' : '58px 72px 58px'};display:flex;flex-direction:column;justify-content:space-between">${cielo ? `<div>${marca}<div style="height:44px"></div>${texto}</div>${accion}` : `${marca}<div>${texto}<div style="height:40px"></div>${accion}</div>`}</div>`;
};
const piezas = ANUNCIOS.filter((a) => toca(a.id)).flatMap((a) => [[anuncio(a, 1350), 1080, 1350, `publico/anuncios/${a.id}-4x5.jpg`], [anuncio(a, 1920), 1080, 1920, `publico/anuncios/${a.id}-9x16.jpg`]]);
await Promise.all([0, 1, 2, 3].map(async (i) => { while (piezas.length) await foto(i, ...piezas.shift()); }));

// Lo que sale al compartir la liga
if (toca('og')) await foto(0, `<style>${BASE}</style><body style="width:1200px;height:630px;position:relative;overflow:hidden"><img src="${R}f-real-frente.jpg" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:60% 30%"><div style="position:absolute;inset:0;background:linear-gradient(90deg,#0b0c10e6 0,#0b0c10b3 40%,#0b0c1000 68%)"></div><div style="position:absolute;inset:0;padding:56px;display:flex;flex-direction:column;justify-content:space-between"><div style="display:flex;align-items:center;gap:12px;font:600 27px 'Space Grotesk'"><img src="${TORRE}" style="width:34px">Departamento Ideal</div><div><h1 style="font-size:80px;max-width:620px">Vive libre. Muévete cuando quieras.</h1><p style="font-size:27px;margin-top:20px;font-weight:500">Primera ubicación: ${ZONA}</p></div></div>`, 1200, 630, 'publico/fotos/og-real.jpg', '86');

if (toca('brochure')) {
  const F = (k) => `${R}f-${k}.jpg`, P = (k) => AMENIDADES.flatMap((p) => p.lista).find((a) => a.foto === k);
  const llena = (k, html, velo = 'linear-gradient(90deg,#0b0c10eb 0,#0b0c10b3 38%,#0b0c1000 70%)', pos = '50% 50%') => `<section><img class="todo" style="object-position:${pos}" src="${F(k)}"><div class="todo" style="background:${velo}"></div><div class="todo margen">${html}</div></section>`;
  const tres = (t, ks) => `<section class="margen"><h2>${t}</h2><div class="tres">${ks.map((k) => `<div><img src="${F(k)}"><b>${P(k).nombre}</b><p>${P(k).texto}</p></div>`).join('')}</div></section>`;
  const html = `<style>${BASE}@page{size:1600px 900px;margin:0}section{position:relative;width:1600px;height:900px;overflow:hidden;page-break-after:always;background:#0b0c10}section:last-child{page-break-after:auto}.todo{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.margen{padding:76px 84px}h1{font-size:112px}h2{font-size:68px;max-width:1150px}p{font-size:25px;line-height:1.45;color:#d3d8df}.tres{display:grid;grid-template-columns:repeat(3,1fr);gap:34px;margin-top:52px}.tres img{width:100%;height:430px;object-fit:cover;border-radius:14px}.tres b{display:block;font:600 31px "Space Grotesk";margin:20px 0 8px}.tres p{font-size:22px}</style><body>
  ${llena('real-frente', `<div style="display:flex;flex-direction:column;justify-content:space-between;height:100%"><div style="display:flex;align-items:center;gap:14px;font:600 32px 'Space Grotesk'"><img src="${TORRE}" style="width:40px">Departamento Ideal</div><div><h1 style="max-width:800px">Vive libre. Muévete cuando quieras.</h1><p style="margin-top:28px">Primera ubicación: ${ZONA}</p></div></div>`, undefined, '60% 40%')}
  <section class="margen" style="display:grid;grid-template-columns:1.1fr 1fr;gap:90px;align-items:center"><div><h2>Un solo pago al mes. Ahí está todo.</h2><div style="font:600 190px/.9 'Space Grotesk';letter-spacing:-.055em;margin:54px 0 18px -8px">${PRECIO}</div><p>MXN + IVA al mes, todo incluido</p></div><div style="columns:2;column-gap:36px">${INCLUYE.map((x) => `<div style="break-inside:avoid;border-top:1px solid #343945;padding:19px 0;font-size:25px;font-weight:500;line-height:1.3">${x}</div>`).join('')}</div></section>
  <section class="margen"><h2>Llegas con tus maletas. Lo demás ya está.</h2><p style="margin-top:18px">88 m², dos recámaras, dos baños y medio, terraza y techos de 3 metros.</p><div style="display:grid;grid-template-columns:1.62fr 1fr;grid-template-rows:1fr 1fr;gap:16px;height:520px;margin-top:38px"><img src="${F('real-sala')}" style="grid-row:1/3;width:100%;height:100%;object-fit:cover;border-radius:14px"><img src="${F('real-cocina')}" style="width:100%;height:252px;object-fit:cover;border-radius:14px"><img src="${F('real-recamara')}" style="width:100%;height:252px;object-fit:cover;border-radius:14px"></div></section>
  ${llena('alberca', `<div style="display:flex;flex-direction:column;justify-content:flex-end;height:100%"><h1 style="font-size:92px;max-width:1150px">Cada 11 días, una terraza del rooftop es solo tuya.</h1><p style="margin-top:24px;max-width:900px">18 horas para ti y para quien invites. Tres tienen alberca; la cuarta mira al atardecer.</p></div>`, 'linear-gradient(0deg,#0b0c10f2 0,#0b0c10a6 40%,#0b0c1000 75%)')}
  ${tres('Un parque arriba de tu casa.', ['amanecer', 'atardecer', 'jardin'])}
  ${tres('Lo que en otro lado pagas aparte.', ['gym', 'workspace', 'cine'])}
  ${tres('Al llegar, un lobby que trabaja para ti.', ['recepcion', 'cafe', 'repartidores'])}
  ${llena('parque', `<div style="display:flex;flex-direction:column;justify-content:space-between;height:100%"><div><h1 style="font-size:92px;max-width:600px">Aparta tu lugar en la lista.</h1><p style="margin-top:26px;max-width:560px">Son 44 departamentos. El pre registro es gratis y no te compromete a nada.</p><p style="margin-top:36px;color:#f7931a;font:600 34px 'Space Grotesk'">departamento.capitaltorreon.com</p></div><p style="font-size:18px;max-width:900px">${LEYENDA}</p></div>`, 'linear-gradient(90deg,#0b0c10f0 0,#0b0c10cc 40%,#0b0c1033 75%)')}`;
  const pdf = join(RAIZ, 'publico/brochure/departamento-ideal.pdf'); await chrome(0, html, '--no-pdf-header-footer', `--print-to-pdf=${pdf}`);
  execFileSync('pdftoppm', ['-r', '96', '-png', pdf, join(T, 'h')]);
  readdirSync(T).filter((f) => /^h-\d+\.png$/.test(f)).forEach((f, i) => execFileSync('cwebp', ['-quiet', '-q', '84', join(T, f), '-o', join(RAIZ, `publico/brochure/${i + 1}.webp`)])); console.log('brochure', readdirSync(T).filter((f) => /^h-/.test(f)).length, 'páginas');
}
