// ─────────────────────────────────────────────────────────────────────────────
//  PRODUCTOS · qué es exactamente cada cosa: foto, 3D, materiales, medidas, modelo de referencia y qué falta decidir
// ─────────────────────────────────────────────────────────────────────────────
import { pide, esc } from '/forma.js';
import { GRUPOS, ESTADOS, PRODUCTOS } from '/admin-productos-datos.js';
import { ligaDe } from '/admin-planos.js';
const lee = () => { try { return JSON.parse(localStorage.getItem('di:productos')) || {}; } catch { return {}; } };
const guarda = (d) => { try { localStorage.setItem('di:productos', JSON.stringify({ ...lee(), ...d })); } catch { /* sin memoria: abre completo */ } };
const plano = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const foto = (x) => `/admin-productos/${x.c}.webp`, punto = (x) => `<p class="est ${x.r[1]}">${esc(ESTADOS[x.r[1]][0])}</p>`;
const busco = new Map(PRODUCTOS.map((x) => [x, plano([x.c, x.c.replace(/[-.]/g, ''), x.n, x.d, x.q, x.r[0], GRUPOS.find((g) => g[0] === x.g)[1], ...x.m.flat()].join(' '))]));
let ligas;                                                                                             // las ligas de los planos se piden una vez, al abrir el primer producto

export function productos(V) {
  const M = lee(); let grupo = GRUPOS.some((g) => g[0] === M.grupo) ? M.grupo : '', estado = ESTADOS[M.estado] ? M.estado : '', busca = '';
  const cuenta = (k) => PRODUCTOS.filter((x) => x.r[1] === k).length;
  V.innerHTML = `<h1>Productos</h1><p class="bajo">${PRODUCTOS.length} productos y materiales, uno por uno: de qué está hecho, cuánto mide, cuántos van y qué falta decidir. Las fotos son nuestras, sacadas del modelo 3D: no son del fabricante.</p>
    <div class="planos-t"><input class="campo" type="search" id="busca-pr" placeholder="Buscar: nogal, inducción, Helvex, CB.05…" aria-label="Buscar un producto" autocomplete="off"></div>
    <div class="filtros" aria-label="Qué tan definido está"><button type="button" data-e="">Todos</button>${Object.entries(ESTADOS).map(([k, [n]]) => `<button type="button" data-e="${k}"><span class="est ${k}">${esc(n)} ${cuenta(k)}</span></button>`).join('')}</div>
    <div class="filtros" aria-label="Grupo"><button type="button" data-gr="">Todo</button>${GRUPOS.map(([k, n]) => `<button type="button" data-gr="${k}">${esc(n)} ${PRODUCTOS.filter((x) => x.g === k).length}</button>`).join('')}</div>
    <div id="lista-pr"></div>`;
  const caja = V.querySelector('#lista-pr');
  const pinta = () => {
    const q = plano(busca).split(/\s+/).filter(Boolean), van = PRODUCTOS.filter((x) => (!grupo || x.g === grupo) && (!estado || x.r[1] === estado) && q.every((t) => busco.get(x).includes(t)));
    V.querySelectorAll('[data-gr]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.gr === grupo)); V.querySelectorAll('[data-e]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.e === estado));
    caja.innerHTML = GRUPOS.map(([k, n, nota]) => { const l = van.filter((x) => x.g === k); return l.length ? `<section class="grupo-p"><header><div><h2>${esc(n)}</h2><p>${esc(nota)}</p></div></header><div class="productos">${l.map((x) => `<article><img src="${foto(x)}" width="900" height="675" alt="" loading="lazy"><h3><button type="button" data-ver="${x.c}">${esc(x.n)}</button></h3><p>${esc(x.x)} · ${esc(x.q)}</p>${punto(x)}</article>`).join('')}</div></section>` : ''; }).join('') || '<p class="vacio">Nada con ese nombre. Prueba con otra palabra o quita los filtros.</p>';
  };
  pinta();
  V.querySelector('#busca-pr').oninput = (e) => { busca = e.target.value; if (busca && (grupo || estado)) { grupo = estado = ''; guarda({ grupo, estado }); } pinta(); };
  V.querySelectorAll('[data-gr]').forEach((b) => { b.onclick = () => { grupo = b.dataset.gr; guarda({ grupo }); pinta(); }; });
  V.querySelectorAll('[data-e]').forEach((b) => { b.onclick = () => { estado = b.dataset.e; guarda({ estado }); pinta(); }; });
  caja.onclick = (e) => { const b = e.target.closest('[data-ver]'); if (b) ficha(PRODUCTOS.find((x) => x.c === b.dataset.ver)); };
}

function ficha(x) {
  const d = document.createElement('dialog'), [ref, est, liga] = x.r; let tres = null; d.className = 'producto'; d.setAttribute('aria-labelledby', 'pro-n');
  d.innerHTML = `<button class="pro-x" type="button" aria-label="Cerrar">×</button><div class="pro"><div class="pro-v"><div class="pro-c"><img src="${foto(x)}" alt="${esc(x.n)}"></div><div class="pro-b tres-l"><button type="button" data-tres>Ver en 3D</button><span data-plano></span></div></div>
    <div class="pro-t"><h2 id="pro-n">${esc(x.n)}</h2><p class="bajo">${esc(x.d)}</p>${punto(x)}
    <dl>${x.m.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}<dt>Medidas</dt><dd>${esc(x.x)}</dd><dt>Cuántos</dt><dd>${esc(x.q)}</dd>${x.k ? `<dt>Cuidado</dt><dd>${esc(x.k)}</dd>` : ''}<dt>${est === 'medida' ? 'Quién lo hace' : 'Referencia'}</dt><dd>${liga ? `<a href="${esc(liga)}" target="_blank" rel="noopener noreferrer">${esc(ref)}</a>` : esc(ref)}</dd><dt>Clave</dt><dd>${esc(x.c)}</dd></dl>
    ${x.o ? `<p class="ojo">${esc(x.o)}</p>` : ''}<p class="bajo">${esc(ESTADOS[est][1])}</p></div></div>`;
  const c = d.querySelector('.pro-c'), b = d.querySelector('[data-tres]'), apaga = () => { tres?.cierra(); tres = null; };
  b.onclick = async () => {
    if (tres) { apaga(); c.innerHTML = `<img src="${foto(x)}" alt="${esc(x.n)}">`; b.textContent = 'Ver en 3D'; return; }
    b.disabled = true; c.insertAdjacentHTML('beforeend', '<p role="status">Armando el 3D…</p>');
    try { const { abrir } = await import('/src/visor/suelta.js'); await new Promise((s) => setTimeout(s, 30)); if (!d.open) return; c.innerHTML = ''; tres = abrir(c, x); b.textContent = 'Ver la foto'; } catch (e) { console.error(e); c.innerHTML = `<img src="${foto(x)}" alt="${esc(x.n)}"><p role="status">Este equipo no pudo abrir el 3D. La foto es la misma pieza.</p>`; }
    b.disabled = false;
  };
  d.querySelector('.pro-x').onclick = () => d.close(); d.onclick = (e) => { if (e.target === d) d.close(); }; d.onclose = () => { apaga(); d.remove(); };
  document.body.append(d); d.showModal();
  if (x.p) (ligas ||= pide('admin/planos').then((j) => new Map(j.grupos.flatMap((g) => g.planos).map((p) => [p.id, p])))).then((l) => { const p = l.get(x.p); if (p) d.querySelector('[data-plano]').innerHTML = `<a href="${esc(ligaDe(p))}" target="_blank" rel="noopener">Ver su plano</a><button type="button" data-copia="${esc(ligaDe(p))}">Copiar liga del plano</button>`; }).catch(() => { ligas = null; });
}
