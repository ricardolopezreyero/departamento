// ─────────────────────────────────────────────────────────────────────────────
//  TABLERO · Instagram. La cuenta como la verá la gente: perfil, historias, línea de imagen, las 120 publicaciones y los 27 clips, lo más nuevo arriba.
//  Cada pieza se abre con su texto para copiar y descargar; los clips, en publicación y en historia, con música o solo ambiente. Lo que ya se publicó se marca y se recuerda en este navegador.
//  Es una maqueta: no está conectada con Instagram. Solo la recibe quien es administrador.
// ─────────────────────────────────────────────────────────────────────────────
import { esc } from '/forma.js';
import { zip } from '/admin-anuncios.js';
import { PERFIL, DESTACADAS, CAPITULOS, LINEA, PUBLICACIONES, CLIPS, completo } from '/anuncios/instagram/textos.js';

const RUTA = '/anuncios/instagram/', CLAVE = 'di:instagram', limpio = (t) => t.replace(/[\\/:*?"<>|]/g, ''), capitulo = (n) => CAPITULOS.find(([, a, b]) => n >= a && n <= b)[0];
// En el orden en que se suben: después de la publicación «tras» va un renglón de tres clips
const ORDEN = PUBLICACIONES.flatMap((p) => [p, ...CLIPS.filter((c) => c.tras === p.n)]), LISTA = [...ORDEN].reverse(), TOTAL = ORDEN.length, FOTOS = PUBLICACIONES.length;
const MEDIDA = { '3x4': 'Publicación', '9x16': 'Historia' }, SONIDO = { '': 'Con música', '-sin-musica': 'Solo ambiente' }, chica = (p) => p.tras ? `${p.id}-3x4` : p.id, numero = (p) => ORDEN.indexOf(p) + 1, archivo = (p) => `${String(numero(p)).padStart(3, '0')} - ${limpio(p.titulo)}.jpg`;
const HASTA = CAPITULOS.map(([n, a, b]) => [n, a, numero(PUBLICACIONES[a - 1]), ORDEN.filter((p) => (p.tras || p.n) <= b).length]);   // de qué número a qué número va cada capítulo, ya con sus clips
const video = (c, m, s) => `/anuncios/clips/ig/${c.id}-${m}${s}.mp4`, archivoV = (c, m, s) => `${archivo(c).slice(0, 3)} - ${limpio(c.titulo)} (${MEDIDA[m].toLowerCase()}${s ? ', solo ambiente' : ''}).mp4`;
const leidas = () => { try { return new Set(JSON.parse(localStorage.getItem(CLAVE)) || []); } catch { return new Set(); } };
const hoja = () => new TextEncoder().encode('\ufeff' + [`PERFIL\n\nUsuario: ${PERFIL.usuario}\nNombre: ${PERFIL.nombre}\nCategoría: ${PERFIL.categoria}\nLiga: ${PERFIL.liga}\n\nPresentación:\n${PERFIL.bio}`,
  `LÍNEA DE IMAGEN: ${LINEA.idea}\n\n${LINEA.reglas.map(([n, t]) => `${n}: ${t}`).join('\n')}\nColores: ${LINEA.colores.map(([n, c]) => `${n} ${c}`).join(', ')}\n\nCapítulos:\n${HASTA.map(([n, , a, b], i) => `${i + 1}. ${n}: de la ${a} a la ${b}`).join('\n')}`,
  `DESTACADAS\n\n${DESTACADAS.map(([, n, l]) => `${n}: publicaciones ${l.map((n) => numero(PUBLICACIONES[n - 1])).join(', ')}`).join('\n')}`,
  ...ORDEN.map((p) => `${numero(p)}. ${p.titulo.toUpperCase()}${p.tras ? ` (clip de ${p.s} segundos)` : ''}\n\n${completo(p)}\n\n[Texto alternativo] ${p.alt}`)].join('\n\n────────────────────\n\n').replace(/\n/g, '\r\n') + '\r\n');

const guardaZip = (l, nombre) => { const u = URL.createObjectURL(zip(l)), e = Object.assign(document.createElement('a'), { href: u, download: nombre }); document.body.append(e); e.click(); e.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); };
async function clips(m, s, avisa) {
  const pide = CLIPS.map((c) => [video(c, m, s), archivoV(c, m, s)]), listo = new Array(pide.length); let sigue = 0, van = 0;
  await Promise.all(Array.from({ length: 4 }, async () => { while (sigue < pide.length) { const i = sigue++, r = await fetch(pide[i][0]); if (!r.ok) throw new Error('falta ' + pide[i][0]); listo[i] = [pide[i][1], new Uint8Array(await r.arrayBuffer())]; avisa(++van, pide.length); } }));
  guardaZip(listo, `Departamento Ideal - Clips para ${m === '3x4' ? 'el feed' : 'historias'}${s ? ', solo ambiente' : ''}.zip`);
}
async function todo(avisa) {
  const pide = [...PUBLICACIONES.map((p) => [p.id, 'Publicaciones/' + archivo(p)]), ['perfil', 'Perfil/Foto de perfil.jpg'], ...DESTACADAS.map(([k, n], i) => ['destacada-' + k, `Perfil/Destacada ${i + 1} - ${n}.jpg`])], listo = new Array(pide.length); let sigue = 0, van = 0;
  await Promise.all(Array.from({ length: 6 }, async () => { while (sigue < pide.length) { const i = sigue++, r = await fetch(`${RUTA}${pide[i][0]}.jpg`); if (!r.ok) throw new Error('falta ' + pide[i][0]); listo[i] = [pide[i][1], new Uint8Array(await r.arrayBuffer())]; avisa(++van, pide.length); } }));
  guardaZip([...listo, ['Textos para copiar.txt', hoja()]], 'Departamento Ideal - Instagram.zip');
}

export function instagram(V) {
  let ya = leidas(), grupo = LISTA, va = 0;
  const guarda = () => { try { localStorage.setItem(CLAVE, JSON.stringify([...ya])); } catch { /* sin memoria */ } };
  const conTags = (p) => esc(completo(p)).replace(/#[\p{L}\d]+/gu, '<i>$&</i>');
  V.innerHTML = `<h1>Instagram</h1><p class="bajo nota-an">Así se verá la cuenta. Es una maqueta: todavía no existe en Instagram. Son ${FOTOS} imágenes y ${CLIPS.length} clips. Se publica de tres en tres para que los renglones cuadren: a tres por semana alcanza para casi un año.</p>
    <div class="ig"><header class="ig-p"><img class="ig-foto" src="${RUTA}mini/perfil.webp" alt="Foto de perfil: la torre sobre naranja">
      <div class="ig-d"><h2>${esc(PERFIL.usuario)}</h2><ul><li><b>${TOTAL}</b> publicaciones</li><li><b>0</b> seguidores</li><li><b>0</b> seguidos</li></ul></div>
      <div class="ig-b"><b>${esc(PERFIL.nombre)}</b><span>${esc(PERFIL.categoria)}</span><p>${esc(PERFIL.bio)}</p><a href="${esc(PERFIL.liga)}" target="_blank" rel="noopener">${esc(PERFIL.sitio)}</a></div>
      <div class="ig-a"><button class="boton" type="button" data-todo>Descargar imágenes</button><button class="boton quieto" type="button" data-copia="${esc(PERFIL.bio)}">Copiar presentación</button><button class="boton quieto" type="button" data-copia="${esc(PERFIL.liga)}">Copiar liga</button></div></header>
    <nav class="ig-h" aria-label="Historias destacadas">${DESTACADAS.map(([k, n], i) => `<button type="button" data-h="${i}"><span><img src="${RUTA}mini/destacada-${k}.webp" alt=""></span>${esc(n)}</button>`).join('')}</nav>
    <section class="ig-st"><h3>Historias</h3><p>Los ${CLIPS.length} clips en vertical, con su frase. Abajo queda libre para la liga.</p><div>${CLIPS.map((c, i) => `<button type="button" data-st="${i}" aria-label="Historia: ${esc(c.titulo)}"><img src="${RUTA}mini/${c.id}-9x16.webp" alt="" width="360" height="640" loading="lazy"><span>${esc(c.titulo)}</span></button>`).join('')}</div>
      <p class="ig-zip"><button class="boton quieto" type="button" data-zip="9x16">Descargar historias</button><button class="boton quieto" type="button" data-zip="3x4">Descargar clips del feed</button><label><input type="checkbox" data-amb> Sin música, solo ambiente</label></p></section>
    <details class="ig-l"><summary>La línea de imagen</summary><p class="ig-idea">«${esc(LINEA.idea)}»</p>
      <ul class="ig-col">${LINEA.colores.map(([n, c]) => `<li><i style="background:${c}"></i><b>${n}</b>${c}</li>`).join('')}</ul>
      <dl>${LINEA.reglas.map(([n, t]) => `<div><dt>${n}</dt><dd>${esc(t)}</dd></div>`).join('')}</dl>
      <h3>Siete capítulos</h3><ol>${HASTA.map(([n, k, a, b]) => `<li><button type="button" class="liga" data-c="${k}">${esc(n)}</button> <span>${a} a ${b}</span></li>`).join('')}</ol></details>
    <p class="ig-s"></p>
    <div class="ig-g">${LISTA.map((p, i) => `<button type="button" data-p="${i}" aria-label="${p.tras ? 'Clip' : 'Publicación'} ${numero(p)}: ${esc(p.titulo)}"${p.tras ? ` class="cl" data-v="${p.id}"` : ''}><img src="${RUTA}mini/${chica(p)}.webp" alt="" width="540" height="720" loading="${i < 9 ? 'eager' : 'lazy'}"><span>${p.tras ? '<svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true"><path d="M2 1l9 5-9 5z" fill="currentColor"/></svg>' : numero(p)}</span></button>`).join('')}</div></div>
    <dialog class="ig-v" aria-label="Publicación"><button type="button" class="ig-x" aria-label="Cerrar">×</button><button type="button" class="ig-f" data-va="-1" aria-label="Anterior">‹</button><button type="button" class="ig-f" data-va="1" aria-label="Siguiente">›</button><article></article></dialog>`;
  const D = V.querySelector('dialog'), A = D.querySelector('article'), sigue = V.querySelector('.ig-s');
  const pinta = () => {
    V.querySelectorAll('[data-p]').forEach((b) => b.classList.toggle('ya', ya.has(LISTA[b.dataset.p].id)));
    const f = ORDEN.find((p) => !ya.has(p.id)); sigue.innerHTML = f ? `${ya.size ? `Llevas ${ya.size} de ${TOTAL}. Sigue` : 'Empieza con'} <button type="button" class="liga" data-sigue="${f.id}">la ${numero(f)}: ${esc(f.titulo)}</button>` : `Ya publicaste las ${TOTAL}.`;
  };
  let medida = '3x4', son = '';
  const abre = (l, i, m) => {
    grupo = l; va = i; if (m) medida = m; const p = l[i], n = numero(p), ruta = p.tras ? video(p, medida, son) : `${RUTA}${p.id}.jpg`, opciones = (o, k, v) => `<div class="ig-o" role="group">${Object.entries(o).map(([c, t]) => `<button type="button" data-${k}="${c}" aria-pressed="${c === v}">${t}</button>`).join('')}</div>`;
    A.className = p.tras && medida === '9x16' ? 'alta' : '';
    A.innerHTML = `<div class="ig-i">${p.tras ? `<video src="${ruta}" poster="${RUTA}${p.id}-${medida}.jpg" autoplay loop playsinline controls controlslist="nodownload" width="1080" height="${medida === '3x4' ? 1440 : 1920}" aria-label="${esc(p.alt)}"></video>` : `<img src="${ruta}" alt="${esc(p.alt)}" width="1080" height="1440">`}</div><div class="ig-t"><header><img src="${RUTA}mini/perfil.webp" alt=""><div><b>${esc(PERFIL.usuario)}</b><span>${n} de ${TOTAL} · ${p.tras ? `Clip de ${p.s} segundos` : esc(capitulo(p.n))}</span></div></header>
      <div class="ig-c">${p.tras ? opciones(MEDIDA, 'm', medida) + opciones(SONIDO, 's', son) : ''}<p>${conTags(p)}</p><h3>Texto alternativo</h3><p class="ig-alt">${esc(p.alt)}</p><button type="button" class="liga" data-copia="${esc(p.alt)}">Copiar texto alternativo</button></div>
      <footer><button type="button" class="boton" data-copia="${esc(completo(p))}">Copiar texto</button><a class="boton quieto" href="${ruta}" download="${esc(p.tras ? archivoV(p, medida, son) : archivo(p))}">Descargar ${p.tras ? 'clip' : 'imagen'}</a><label><input type="checkbox"${ya.has(p.id) ? ' checked' : ''}> Ya está publicada</label></footer></div>`;
    A.querySelectorAll('[data-m]').forEach((b) => { b.onclick = () => { medida = b.dataset.m; abre(l, i); A.querySelector(`[data-m="${medida}"]`).focus(); }; });
    A.querySelectorAll('[data-s]').forEach((b) => { b.onclick = () => { son = b.dataset.s; abre(l, i); A.querySelector(`[data-s="${son}"]`).focus(); }; });
    A.querySelector('input').onchange = (e) => { if (e.target.checked) ya.add(p.id); else ya.delete(p.id); guarda(); pinta(); };
    D.querySelector('[data-va="-1"]').disabled = !i; D.querySelector('[data-va="1"]').disabled = i === l.length - 1;
    if (!D.open) D.showModal(); D.scrollTop = 0;
  };
  const mueve = (n) => { if (grupo[va + n]) abre(grupo, va + n); };
  V.querySelectorAll('[data-p]').forEach((b) => { b.onclick = () => abre(LISTA, +b.dataset.p, '3x4'); });
  V.querySelectorAll('[data-st]').forEach((b) => { b.onclick = () => abre(CLIPS, +b.dataset.st, '9x16'); });
  V.querySelectorAll('.cl').forEach((b) => {   // al pasar el cursor, el clip se mueve en la cuadrícula
    let v; b.onpointerenter = (e) => { if (e.pointerType !== 'mouse' || v) return; v = Object.assign(document.createElement('video'), { src: video({ id: b.dataset.v }, '3x4', ''), muted: true, loop: true, playsInline: true }); v.oncanplay = () => v?.classList.add('ve'); b.append(v); v.play().catch(() => {}); };
    b.onpointerleave = () => { v?.pause(); v?.remove(); v = null; };
  });
  V.querySelectorAll('[data-h]').forEach((b) => { b.onclick = () => abre(DESTACADAS[b.dataset.h][2].map((n) => PUBLICACIONES[n - 1]), 0); });
  V.querySelectorAll('[data-c]').forEach((b) => { b.onclick = () => abre(PUBLICACIONES, b.dataset.c - 1); });
  sigue.onclick = (e) => { const k = e.target.dataset.sigue; if (k) abre(LISTA, LISTA.findIndex((p) => p.id === k)); };
  D.querySelectorAll('[data-va]').forEach((b) => { b.onclick = () => mueve(+b.dataset.va); });
  D.querySelector('.ig-x').onclick = () => D.close(); D.onclick = (e) => { if (e.target === D) D.close(); }; D.onclose = () => { A.replaceChildren(); };
  D.onkeydown = (e) => { if (e.target.tagName === 'VIDEO') return; if (e.key === 'ArrowLeft') mueve(-1); if (e.key === 'ArrowRight') mueve(1); };
  const baja = (b, hace) => { const dice = b.textContent; b.onclick = async () => { if (b.dataset.ya) return; b.dataset.ya = 1; try { await hace((n, de) => { b.textContent = `Preparando ${n} de ${de}`; }); b.textContent = 'Descargado'; } catch { b.textContent = 'No se pudo. Intenta otra vez'; } setTimeout(() => { delete b.dataset.ya; b.textContent = dice; }, 2400); }; };
  baja(V.querySelector('[data-todo]'), todo); V.querySelectorAll('[data-zip]').forEach((b) => baja(b, (avisa) => clips(b.dataset.zip, V.querySelector('[data-amb]').checked ? '-sin-musica' : '', avisa)));
  pinta();
}
