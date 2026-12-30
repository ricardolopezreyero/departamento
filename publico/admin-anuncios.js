// ─────────────────────────────────────────────────────────────────────────────
//  TABLERO · anuncios. Cada imagen es una fichita: la vertical al frente y las otras tres medidas de Meta detrás.
//  «Descargar» baja las cuatro en un solo archivo ZIP, con sus textos. Solo lo recibe quien es administrador.
// ─────────────────────────────────────────────────────────────────────────────
import { esc } from '/forma.js';
import { ANUNCIOS, CLIPS } from '/anuncios/textos.js';

// clave del archivo, nombre, proporción, medida, dónde sale
export const MEDIDAS = [
  ['4x5', 'Vertical', '4:5', '1,440 × 1,800', 'Publicaciones de Facebook e Instagram'],
  ['1x1', 'Cuadrado', '1:1', '1,440 × 1,440', 'Marketplace, búsqueda y carrusel'],
  ['191x100', 'Horizontal', '1.91:1', '1,800 × 942', 'Columna derecha de Facebook'],
  ['9x16', 'Historia', '9:16', '1,440 × 2,560', 'Historias y reels'],
];
const liga = (a, medio) => `https://departamento.capitaltorreon.com/?utm_source=facebook&utm_medium=${medio}&utm_campaign=pre-registro&utm_content=${a.id}`;
const campos = (a, medio) => [['Texto', a.texto], ['Título', a.titulo], ['Descripción', a.descripcion], ['Botón', a.boton], ['Liga', liga(a, medio)]];

// ── Un ZIP sin comprimir (los JPG ya vienen comprimidos), hecho aquí mismo ──
const TABLA = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n; });
const crc = (b) => { let c = -1; for (let i = 0; i < b.length; i++) c = TABLA[(c ^ b[i]) & 255] ^ (c >>> 8); return ~c >>> 0; };
export function zip(archivos) {
  const partes = [], indice = [], hoy = new Date(), hora = hoy.getHours() << 11 | hoy.getMinutes() << 5 | hoy.getSeconds() >> 1, dia = hoy.getFullYear() - 1980 << 9 | hoy.getMonth() + 1 << 5 | hoy.getDate(); let van = 0, pesa = 0;
  for (const [nombre, datos] of archivos) {
    const n = new TextEncoder().encode(nombre), comun = new DataView(new ArrayBuffer(26)), pon = [20, 0x0800, 0, hora, dia];   // 0x0800: el nombre va en UTF-8, con acentos
    pon.forEach((v, i) => comun.setUint16(i * 2, v, true)); comun.setUint32(10, crc(datos), true); comun.setUint32(14, datos.length, true); comun.setUint32(18, datos.length, true); comun.setUint16(22, n.length, true);
    const final = new DataView(new ArrayBuffer(14)); final.setUint32(10, van, true);
    partes.push(Uint8Array.of(80, 75, 3, 4), comun.buffer, n, datos); indice.push(Uint8Array.of(80, 75, 1, 2, 20, 0), comun.buffer, final.buffer, n);
    van += 30 + n.length + datos.length; pesa += 46 + n.length;
  }
  const fin = new DataView(new ArrayBuffer(22)); fin.setUint32(0, 0x06054b50, true); fin.setUint16(8, archivos.length, true); fin.setUint16(10, archivos.length, true); fin.setUint32(12, pesa, true); fin.setUint32(16, van, true);
  return new Blob([...partes, ...indice, fin.buffer], { type: 'application/zip' });
}
const limpio = (t) => t.replace(/^\d+\.\s*/, '').replace(/[\\/:*?"<>|]/g, '');
const hoja = (l) => new TextEncoder().encode('\ufeff' + l.map((a) => [a.nombre.toUpperCase(), ...campos(a, 'anuncio').map(([n, t]) => `${n}: ${t}`)].join('\r\n')).join('\r\n\r\n') + '\r\n');
async function baja(l, avisa) {
  const pide = l.flatMap((a) => MEDIDAS.map(([m, n, p]) => [a, m, `${n} ${p.replace(':', 'x')}`])), listo = new Array(pide.length); let sigue = 0, hechas = 0;
  await Promise.all(Array.from({ length: 6 }, async () => { while (sigue < pide.length) { const i = sigue++, [a, m, n] = pide[i], r = await fetch(`/anuncios/${a.id}-${m}.jpg`); if (!r.ok) throw new Error('falta ' + a.id); listo[i] = [`${l.length > 1 ? limpio(a.nombre) + '/' : ''}${limpio(a.nombre)} - ${n}.jpg`, new Uint8Array(await r.arrayBuffer())]; avisa(++hechas, pide.length); } }));
  const nombre = `Departamento Ideal - ${l.length > 1 ? `${l.length} anuncios` : limpio(l[0].nombre)}`, u = URL.createObjectURL(zip([...listo, ['Textos para copiar.txt', hoja(l)]])), e = Object.assign(document.createElement('a'), { href: u, download: nombre + '.zip' });
  document.body.append(e); e.click(); e.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000);
}

export function anuncios(V) {
  const datos = (a, medio) => `<h3>${esc(a.nombre)}</h3><dl>${campos(a, medio).map(([n, t]) => `<div><dt>${n}</dt><dd>${esc(t)}</dd>${n === 'Botón' ? '' : `<button class="copia" type="button" data-copia="${esc(t)}">Copiar</button>`}</div>`).join('')}</dl>`;
  const una = (a) => `<article class="anuncio" data-id="${a.id}"><div class="mazo">${MEDIDAS.map(([m, n, p], i) => `<button type="button" class="carta" data-m="${m}" style="--n:${i}" aria-pressed="${!i}"><img src="/anuncios/mini/${a.id}-${m}.webp" alt="${esc(a.nombre)}, ${n.toLowerCase()}" loading="lazy"><span>${n} <i>${p}</i></span></button>`).join('')}</div><p class="medida"></p>
    <div class="baja"><button class="boton" type="button" data-baja="${a.id}">Descargar las 4</button><a class="boton quieto" data-sola download>Solo esta</a></div>${datos(a, 'anuncio')}</article>`;
  const clip = (c) => `<article class="anuncio"><video controls playsinline preload="none" width="1080" height="1920" poster="/anuncios/${c.id}-9x16.jpg" src="/anuncios/clips/${c.id}-9x16.mp4" aria-label="${esc(c.nombre)}, ${Math.round(c.a - c.de)} segundos"></video>${datos(c, 'video')}${[['Con música', ''], ['Solo ambiente', '-sin-musica']].map(([n, s]) => `<p class="bajo-t">${n}</p><div class="baja"><a class="boton${s ? ' quieto' : ''}" href="/anuncios/clips/${c.id}-9x16${s}.mp4" download>Historia</a><a class="boton quieto" href="/anuncios/clips/${c.id}-4x5${s}.mp4" download>Publicación</a></div>`).join('')}</article>`;
  const de = (g) => ANUNCIOS.filter((a) => a.grupo === g), GRUPOS = [
    ['clips', 'Clips', 'Los 6 clips del video', CLIPS, 'Duran de 8 a 15 segundos y vienen en historia (9:16) y publicación (4:5). <b>Antes de pagar un anuncio con música,</b> revisa la licencia: el plan actual de la música es personal y no cubre anuncios de una empresa. La versión «Solo ambiente» lleva nada más los sonidos del lugar, así que no tiene ese límite.'],
    ['video', 'Fotos del video', 'Los 12 con fotos del video', de('video')], ['pronto', 'Próximamente', 'Próximamente en San Pedro', de('pronto')], ['primeros', 'Primeros', 'Los primeros 9', de(undefined)]];
  let ver = 'todos'; try { ver = localStorage.getItem('di:anuncios') || ver; } catch { /* sin memoria: abre completo */ } if (!GRUPOS.some((g) => g[0] === ver)) ver = 'todos';
  V.innerHTML = `<h1>Anuncios</h1><p class="bajo">Cada imagen viene en las cuatro medidas de Meta: vertical, cuadrada, horizontal e historia. Toca una de atrás para verla al frente. La liga dice de qué anuncio llegó cada solicitud.</p><div class="filtros">${[['todos', 'Todos', '', GRUPOS.flatMap((g) => g[3])], ...GRUPOS].map(([k, n, , l]) => `<button type="button" data-an="${k}">${n} ${l.length}</button>`).join('')}</div><p class="todo-an"><button class="boton quieto" type="button" data-baja="todos"></button></p>${GRUPOS.map(([k, , t, l, nota]) => `<section data-grupo="${k}"><h2>${t}</h2>${nota ? `<p class="bajo nota-an">${nota}</p>` : ''}<div class="anuncios ${k}">${l.map(k === 'clips' ? clip : una).join('')}</div></section>`).join('')}`;

  // La fichita: la elegida pasa al frente y las demás se acomodan detrás, siempre en el mismo orden
  const frente = (art, m) => { let atras = 0; art.querySelectorAll('.carta').forEach((c) => { const si = c.dataset.m === m; c.setAttribute('aria-pressed', si); c.style.setProperty('--n', si ? 0 : ++atras); }); const [, , p, px, donde] = MEDIDAS.find((x) => x[0] === m); art.querySelector('.medida').textContent = `${px} (${p}). ${donde}.`; const s = art.querySelector('[data-sola]'); s.href = `/anuncios/${art.dataset.id}-${m}.jpg`; };
  V.querySelectorAll('.anuncio[data-id]').forEach((art) => { frente(art, '4x5'); art.querySelector('.mazo').onclick = (e) => { const c = e.target.closest('.carta'); if (c) frente(art, c.dataset.m); }; });
  const todo = V.querySelector('[data-baja="todos"]'), visibles = () => (ver === 'todos' ? ANUNCIOS : GRUPOS.find((g) => g[0] === ver)[3]);
  const rotulo = () => { todo.parentNode.hidden = ver === 'clips'; todo.textContent = `Descargar las ${visibles().length * MEDIDAS.length} imágenes${ver === 'todos' ? '' : ' de este grupo'}`; };
  V.querySelectorAll('[data-baja]').forEach((b) => { b.onclick = async () => { if (b.dataset.ya) return; b.dataset.ya = 1; const antes = b.textContent, grande = b === todo; try { await baja(grande ? visibles() : [ANUNCIOS.find((a) => a.id === b.dataset.baja)], (n, de) => { b.textContent = `Preparando ${n} de ${de}`; }); b.textContent = 'Descargadas'; } catch { b.textContent = 'No se pudo. Intenta otra vez'; } setTimeout(() => { delete b.dataset.ya; if (grande) rotulo(); else b.textContent = antes; }, 2400); }; });

  const pinta = () => { V.querySelectorAll('[data-an]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.an === ver)); V.querySelectorAll('[data-grupo]').forEach((s) => { s.hidden = ver !== 'todos' && s.dataset.grupo !== ver; if (s.hidden) s.querySelectorAll('video').forEach((v) => v.pause()); }); if (!todo.dataset.ya) rotulo(); };
  V.querySelectorAll('[data-an]').forEach((b) => { b.onclick = () => { ver = b.dataset.an; try { localStorage.setItem('di:anuncios', ver); } catch { /* sin memoria */ } pinta(); }; });
  V.querySelectorAll('video').forEach((v) => { v.onplay = () => V.querySelectorAll('video').forEach((o) => { if (o !== v) o.pause(); }); });   // uno a la vez
  pinta();
}
