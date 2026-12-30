// ─────────────────────────────────────────────────────────────────────────────
//  TABLERO · Instagram. La cuenta como la verá la gente: perfil, destacadas, línea de imagen y las 90 publicaciones, la más nueva arriba.
//  Cada foto se abre con su texto para copiar y descargar. Lo que ya se publicó se marca y se recuerda en este navegador.
//  Es una maqueta: no está conectada con Instagram. Solo la recibe quien es administrador.
// ─────────────────────────────────────────────────────────────────────────────
import { esc } from '/forma.js';
import { zip } from '/admin-anuncios.js';
import { PERFIL, DESTACADAS, CAPITULOS, LINEA, PUBLICACIONES, completo } from '/anuncios/instagram/textos.js';

const RUTA = '/anuncios/instagram/', CLAVE = 'di:instagram', limpio = (t) => t.replace(/[\\/:*?"<>|]/g, ''), archivo = (p) => `${p.id} - ${limpio(p.titulo)}.jpg`, LISTA = [...PUBLICACIONES].reverse(), TOTAL = PUBLICACIONES.length, capitulo = (n) => CAPITULOS.find(([, a, b]) => n >= a && n <= b)[0];
const leidas = () => { try { return new Set(JSON.parse(localStorage.getItem(CLAVE)) || []); } catch { return new Set(); } };
const hoja = () => new TextEncoder().encode('\ufeff' + [`PERFIL\n\nUsuario: ${PERFIL.usuario}\nNombre: ${PERFIL.nombre}\nCategoría: ${PERFIL.categoria}\nLiga: ${PERFIL.liga}\n\nPresentación:\n${PERFIL.bio}`,
  `LÍNEA DE IMAGEN: ${LINEA.idea}\n\n${LINEA.reglas.map(([n, t]) => `${n}: ${t}`).join('\n')}\nColores: ${LINEA.colores.map(([n, c]) => `${n} ${c}`).join(', ')}\n\nCapítulos:\n${CAPITULOS.map(([n, a, b], i) => `${i + 1}. ${n}: de la ${a} a la ${b}`).join('\n')}`,
  `DESTACADAS\n\n${DESTACADAS.map(([, n, l]) => `${n}: publicaciones ${l.join(', ')}`).join('\n')}`,
  ...PUBLICACIONES.map((p) => `${p.id}. ${p.titulo.toUpperCase()}\n\n${completo(p)}\n\n[Texto alternativo] ${p.alt}`)].join('\n\n────────────────────\n\n').replace(/\n/g, '\r\n') + '\r\n');

async function todo(avisa) {
  const pide = [...PUBLICACIONES.map((p) => [p.id, 'Publicaciones/' + archivo(p)]), ['perfil', 'Perfil/Foto de perfil.jpg'], ...DESTACADAS.map(([k, n], i) => ['destacada-' + k, `Perfil/Destacada ${i + 1} - ${n}.jpg`])], listo = new Array(pide.length); let sigue = 0, van = 0;
  await Promise.all(Array.from({ length: 6 }, async () => { while (sigue < pide.length) { const i = sigue++, r = await fetch(`${RUTA}${pide[i][0]}.jpg`); if (!r.ok) throw new Error('falta ' + pide[i][0]); listo[i] = [pide[i][1], new Uint8Array(await r.arrayBuffer())]; avisa(++van, pide.length); } }));
  const u = URL.createObjectURL(zip([...listo, ['Textos para copiar.txt', hoja()]])), e = Object.assign(document.createElement('a'), { href: u, download: 'Departamento Ideal - Instagram.zip' });
  document.body.append(e); e.click(); e.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000);
}

export function instagram(V) {
  let ya = leidas(), grupo = LISTA, va = 0;
  const guarda = () => { try { localStorage.setItem(CLAVE, JSON.stringify([...ya])); } catch { /* sin memoria */ } };
  const conTags = (p) => esc(completo(p)).replace(/#[\p{L}\d]+/gu, '<i>$&</i>');
  V.innerHTML = `<h1>Instagram</h1><p class="bajo nota-an">Así se verá la cuenta. Es una maqueta: todavía no existe en Instagram. Se publica de tres en tres, de la 1 a la ${TOTAL}, para que los renglones cuadren. A tres por semana alcanza para siete meses.</p>
    <div class="ig"><header class="ig-p"><img class="ig-foto" src="${RUTA}mini/perfil.webp" alt="Foto de perfil: la torre sobre naranja">
      <div class="ig-d"><h2>${esc(PERFIL.usuario)}</h2><ul><li><b>${TOTAL}</b> publicaciones</li><li><b>0</b> seguidores</li><li><b>0</b> seguidos</li></ul></div>
      <div class="ig-b"><b>${esc(PERFIL.nombre)}</b><span>${esc(PERFIL.categoria)}</span><p>${esc(PERFIL.bio)}</p><a href="${esc(PERFIL.liga)}" target="_blank" rel="noopener">${esc(PERFIL.sitio)}</a></div>
      <div class="ig-a"><button class="boton" type="button" data-todo>Descargar todo</button><button class="boton quieto" type="button" data-copia="${esc(PERFIL.bio)}">Copiar presentación</button><button class="boton quieto" type="button" data-copia="${esc(PERFIL.liga)}">Copiar liga</button></div></header>
    <nav class="ig-h" aria-label="Historias destacadas">${DESTACADAS.map(([k, n], i) => `<button type="button" data-h="${i}"><span><img src="${RUTA}mini/destacada-${k}.webp" alt=""></span>${esc(n)}</button>`).join('')}</nav>
    <details class="ig-l"><summary>La línea de imagen</summary><p class="ig-idea">«${esc(LINEA.idea)}»</p>
      <ul class="ig-col">${LINEA.colores.map(([n, c]) => `<li><i style="background:${c}"></i><b>${n}</b>${c}</li>`).join('')}</ul>
      <dl>${LINEA.reglas.map(([n, t]) => `<div><dt>${n}</dt><dd>${esc(t)}</dd></div>`).join('')}</dl>
      <h3>Seis capítulos</h3><ol>${CAPITULOS.map(([n, a, b]) => `<li><button type="button" class="liga" data-c="${a}">${esc(n)}</button> <span>${a} a ${b}</span></li>`).join('')}</ol></details>
    <p class="ig-s"></p>
    <div class="ig-g">${LISTA.map((p, i) => `<button type="button" data-p="${i}" aria-label="Publicación ${p.n}: ${esc(p.titulo)}"><img src="${RUTA}mini/${p.id}.webp" alt="" width="540" height="720" loading="${i < 9 ? 'eager' : 'lazy'}"><span>${p.n}</span></button>`).join('')}</div></div>
    <dialog class="ig-v" aria-label="Publicación"><button type="button" class="ig-x" aria-label="Cerrar">×</button><button type="button" class="ig-f" data-va="-1" aria-label="Anterior">‹</button><button type="button" class="ig-f" data-va="1" aria-label="Siguiente">›</button><article></article></dialog>`;
  const D = V.querySelector('dialog'), A = D.querySelector('article'), sigue = V.querySelector('.ig-s');
  const pinta = () => {
    V.querySelectorAll('[data-p]').forEach((b) => b.classList.toggle('ya', ya.has(LISTA[b.dataset.p].id)));
    const f = PUBLICACIONES.find((p) => !ya.has(p.id)); sigue.innerHTML = f ? `${ya.size ? `Llevas ${ya.size} de ${TOTAL}. Sigue` : 'Empieza con'} <button type="button" class="liga" data-sigue="${f.id}">la ${f.n}: ${esc(f.titulo)}</button>` : `Ya publicaste las ${TOTAL}.`;
  };
  const abre = (l, i) => {
    grupo = l; va = i; const p = l[i];
    A.innerHTML = `<div class="ig-i"><img src="${RUTA}${p.id}.jpg" alt="${esc(p.alt)}" width="1080" height="1440"></div><div class="ig-t"><header><img src="${RUTA}mini/perfil.webp" alt=""><div><b>${esc(PERFIL.usuario)}</b><span>${p.n} de ${TOTAL} · ${esc(capitulo(p.n))}</span></div></header>
      <div class="ig-c"><p>${conTags(p)}</p><h3>Texto alternativo</h3><p class="ig-alt">${esc(p.alt)}</p><button type="button" class="liga" data-copia="${esc(p.alt)}">Copiar texto alternativo</button></div>
      <footer><button type="button" class="boton" data-copia="${esc(completo(p))}">Copiar texto</button><a class="boton quieto" href="${RUTA}${p.id}.jpg" download="${esc(archivo(p))}">Descargar imagen</a><label><input type="checkbox"${ya.has(p.id) ? ' checked' : ''}> Ya está publicada</label></footer></div>`;
    A.querySelector('input').onchange = (e) => { if (e.target.checked) ya.add(p.id); else ya.delete(p.id); guarda(); pinta(); };
    D.querySelector('[data-va="-1"]').disabled = !i; D.querySelector('[data-va="1"]').disabled = i === l.length - 1;
    if (!D.open) D.showModal(); D.scrollTop = 0;
  };
  const mueve = (n) => { if (grupo[va + n]) abre(grupo, va + n); };
  V.querySelectorAll('[data-p]').forEach((b) => { b.onclick = () => abre(LISTA, +b.dataset.p); });
  V.querySelectorAll('[data-h]').forEach((b) => { b.onclick = () => abre(DESTACADAS[b.dataset.h][2].map((n) => PUBLICACIONES[n - 1]), 0); });
  V.querySelectorAll('[data-c]').forEach((b) => { b.onclick = () => abre(PUBLICACIONES, b.dataset.c - 1); });
  sigue.onclick = (e) => { const k = e.target.dataset.sigue; if (k) abre(LISTA, LISTA.findIndex((p) => p.id === k)); };
  D.querySelectorAll('[data-va]').forEach((b) => { b.onclick = () => mueve(+b.dataset.va); });
  D.querySelector('.ig-x').onclick = () => D.close(); D.onclick = (e) => { if (e.target === D) D.close(); };
  D.onkeydown = (e) => { if (e.key === 'ArrowLeft') mueve(-1); if (e.key === 'ArrowRight') mueve(1); };
  const T = V.querySelector('[data-todo]');
  T.onclick = async () => { if (T.dataset.ya) return; T.dataset.ya = 1; try { await todo((n, de) => { T.textContent = `Preparando ${n} de ${de}`; }); T.textContent = 'Descargado'; } catch { T.textContent = 'No se pudo. Intenta otra vez'; } setTimeout(() => { delete T.dataset.ya; T.textContent = 'Descargar todo'; }, 2400); };
  pinta();
}
