// ─────────────────────────────────────────────────────────────────────────────
//  UBICACIÓN Y CONSTRUCTORES · solo lo recibe quien es administrador, y se imprime.
//  Aquí no hay ni un dato: el lote, los nombres y los montos viven en KV (llave «proyecto»), porque este repositorio es público.
//  Cada documento es una lista de bloques; el dibujo de cada bloque está en B.
// ─────────────────────────────────────────────────────────────────────────────
import { pide, esc } from '/forma.js';
const T = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\[(.+?)\]\((https:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
const lista = (l) => `<ul class="puntos">${l.map((x) => `<li>${T(x)}</li>`).join('')}</ul>`;
const B = {
  cifras: (b) => `<dl class="cifras-c">${b.l.map(([t, v, p]) => `<div><dt>${T(t)}</dt><dd>${T(v)}</dd><p>${T(p)}</p></div>`).join('')}</dl>`,
  p: (b) => `<p class="lee">${T(b.t)}</p>`,
  lista: (b) => lista(b.l),
  dos: (b) => `<div class="dos">${b.l.map(([t, l]) => `<div><h3>${T(t)}</h3>${lista(l)}</div>`).join('')}</div>`,
  tabla: (b) => `<div class="tabla ancha"><table><thead><tr>${b.cab.map((x) => `<th scope="col">${T(x)}</th>`).join('')}</tr></thead><tbody>${b.l.map(([a, ...r]) => `<tr><th scope="row">${T(a)}</th>${r.map((x, i) => `<td data-t="${b.cab[i + 1].replace(/"/g, '&quot;')}">${T(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
  pasos: (b) => `<ol class="camino">${b.l.map(([t, p, q], i) => `<li><b>${i + 1}</b><div><h3>${T(t)}</h3><p>${T(p)}</p></div><span>${T(q)}</span></li>`).join('')}</ol>`,
  fotos: (b) => `<div class="fotos dos-f">${b.l.map(([f, n]) => `<button type="button" data-foto="/api/admin/imagen/${encodeURIComponent(f)}" data-nombre="${esc(n)}"><img src="/api/admin/imagen/${encodeURIComponent(f)}" alt="${esc(n)}">${T(n)}</button>`).join('')}</div>`,
  lugares: (b) => `<ol class="lugares">${b.l.map((c, i) => `<li><b class="num">${c.reserva ? 'R' : i + 1}</b><div><h3>${T(c.nombre)}</h3><p class="lema">${T(c.lema)}</p>${c.porque.map((x) => `<p>${T(x)}</p>`).join('')}<p><strong>Lo que nos frena.</strong> ${T(c.contra)}</p><p class="contacto">${T(c.contacto)}</p></div></li>`).join('')}</ol>`,
};
export async function documento(V, cual, titulo, sigue) {
  V.innerHTML = `<h1>${titulo}</h1>`; const d = (await pide('admin/proyecto')).proyecto?.[cual]; if (!sigue()) return;
  if (!d) { V.innerHTML = `<h1>${titulo}</h1><p class="vacio">Todavía no hay nada guardado aquí.</p>`; return; }
  V.innerHTML = `<div class="doc"><header><div><h1>${T(d.titulo)}</h1><p class="bajo">${T(d.bajo)}</p></div><button type="button" class="boton quieto" id="pdf">Guardar en PDF</button></header>${d.secciones.map((s) => `<section>${s.t ? `<h2>${T(s.t)}</h2>` : ''}${s.b.map((b) => B[b.k](b)).join('')}</section>`).join('')}<p class="letra">${T(d.letra)}</p></div>`;
  V.querySelector('#pdf').onclick = () => print();
  V.querySelectorAll('[data-foto]').forEach((b) => { b.onclick = () => { const x = document.createElement('dialog'); x.className = 'lupa'; x.setAttribute('aria-label', b.dataset.nombre); x.innerHTML = `<img src="${b.dataset.foto}" alt="${esc(b.dataset.nombre)}"><div><b>${esc(b.dataset.nombre)}</b><button type="button" class="boton">Cerrar</button></div>`; document.body.append(x); x.querySelector('button').onclick = () => x.close(); x.onclose = () => x.remove(); x.showModal(); }; });
}
