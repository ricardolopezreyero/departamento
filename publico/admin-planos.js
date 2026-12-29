// ─────────────────────────────────────────────────────────────────────────────
//  PLANOS · el catálogo completo. Cada uno se ve, se descarga y se comparte con su propia liga.
// ─────────────────────────────────────────────────────────────────────────────
import { pide, esc } from '/forma.js';
const lee = () => { try { return JSON.parse(localStorage.getItem('di:planos')) || {}; } catch { return {}; } };
const guarda = (d) => { try { localStorage.setItem('di:planos', JSON.stringify({ ...lee(), ...d })); } catch { /* sin memoria: abre completo */ } };
const plano = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const archivo = (x) => `Departamento Ideal ${x.clave ? x.clave + ' ' : ''}${x.nombre}.pdf`.replace(/[\\/:*?"<>|]/g, '');
export const ligaDe = (x) => `${location.origin}/plano/${x.id}?k=${x.k}`, ligaPdf = (x) => `${location.origin}/planos/${x.id}.pdf?k=${x.k}`;
const tres = (x) => `<div class="tres-l"><a href="${esc(ligaDe(x))}" target="_blank" rel="noopener">Ver</a><a href="/planos/${x.id}.pdf" download="${esc(archivo(x))}">Descargar</a><button type="button" data-copia="${esc(ligaDe(x))}" aria-label="Copiar la liga de ${esc(x.nombre)}">Copiar liga</button></div>`;

export async function planos(V, sigue) {
  V.innerHTML = '<h1>Planos</h1><p class="bajo" role="status">Abriendo los planos…</p>'; let d;
  try { d = await pide('admin/planos'); } catch (e) { if (sigue()) V.innerHTML = `<h1>Planos</h1><p class="bajo">${esc(e.message)}</p>`; return; }
  if (!sigue()) return; const M = lee(); let grupo = d.grupos.some((g) => g.id === M.grupo) ? M.grupo : '', busca = '';
  V.innerHTML = `<h1>Planos</h1><p class="bajo">${d.total} planos, sacados del modelo 3D con sus medidas exactas. Quien reciba la liga de uno ve y descarga solo ese, sin cuenta. Edición ${esc(d.edicion)}, ${esc(d.fecha)}.</p>
    <div class="planos-t"><input class="campo" type="search" id="busca" placeholder="Buscar: cocina, eléctrico, M-06…" aria-label="Buscar un plano" autocomplete="off"><a class="boton" href="/planos/${d.completo}.pdf" download="Departamento Ideal, juego completo de planos.pdf">Descargar los ${d.total}</a></div>
    <div class="filtros"><button type="button" data-g="">Todos</button>${d.grupos.map((g) => `<button type="button" data-g="${g.id}">${esc(g.nombre)} ${g.planos.length}</button>`).join('')}</div>
    <div id="lista-p"></div>
    <section id="faltan"><h2>Lo que tiene que firmar alguien más</h2><p class="bajo">Estos no se pueden sacar del modelo. Dependen del terreno, de un cálculo o de la ficha del fabricante.</p>
    <div class="tabla ancha"><table><thead><tr><th>Plano o estudio</th><th>Quién lo hace</th><th>Qué resuelve</th><th>Cuándo</th></tr></thead><tbody>${d.faltan.map((f) => `<tr>${f.map((c, i) => `<td>${i ? esc(c) : `<b>${esc(c)}</b>`}</td>`).join('')}</tr>`).join('')}</tbody></table></div></section>
    <section><h2>Cambiar todas las ligas</h2><p class="bajo">Si una liga llegó a quien no debía, cámbialas. Las que ya mandaste dejan de abrir y copias las nuevas aquí.</p><button class="boton quieto" type="button" id="renueva">Cambiar todas las ligas</button></section>`;
  const caja = V.querySelector('#lista-p');
  const pinta = () => {
    const q = plano(busca).split(/\s+/).filter(Boolean), l = d.grupos.filter((g) => !grupo || g.id === grupo).map((g) => ({ ...g, planos: g.planos.filter((p) => q.every((t) => plano(`${p.clave} ${p.clave.replace('-', '')} ${p.nombre} ${p.sub} ${g.nombre}`).includes(t))) })).filter((g) => g.planos.length);
    V.querySelectorAll('[data-g]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.g === grupo)); V.querySelector('#faltan').hidden = !!(grupo || busca);
    caja.innerHTML = l.map((g) => `<section class="grupo-p"><header><div><h2>${esc(g.nombre)}</h2><p>${esc(g.nota)}</p></div>${q.length ? '' : `<div class="tres-l"><a href="/planos/${g.id}.pdf" download="Departamento Ideal, ${esc(g.nombre.toLowerCase())}.pdf">Descargar los ${g.planos.length}</a><button type="button" data-copia="${esc(ligaPdf(g))}" aria-label="Copiar la liga de los planos de ${esc(g.nombre)}">Copiar liga de los ${g.planos.length}</button></div>`}</header>
      <div class="planos">${g.planos.map((p) => `<article><a href="${esc(ligaDe(p))}" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true"><img src="/planos/${p.id}.webp" width="578" height="374" alt="" loading="lazy"></a><h3><span>${p.clave}</span> ${esc(p.nombre)}</h3><p>${esc(p.sub)}</p>${tres(p)}</article>`).join('')}</div></section>`).join('') || '<p class="vacio">Ningún plano se llama así.</p>';
  };
  pinta();
  V.querySelector('#busca').oninput = (e) => { busca = e.target.value; if (busca && grupo) { grupo = ''; guarda({ grupo }); } pinta(); };
  V.querySelectorAll('[data-g]').forEach((b) => { b.onclick = () => { grupo = b.dataset.g; guarda({ grupo }); pinta(); }; });
  V.querySelector('#renueva').onclick = async () => { if (!confirm('Todas las ligas que ya mandaste dejan de abrir. ¿Las cambiamos?')) return; try { d = await pide('admin/planos', { renueva: true }); pinta(); alert('Listo. Las ligas nuevas ya están en cada plano.'); } catch (e) { alert(e.message); } };
}
