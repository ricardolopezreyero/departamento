// ─────────────────────────────────────────────────────────────────────────────
//  MENÚ · la barra izquierda del portal y del tablero. Abajo: foto, nombre y salir.
//  Un renglón es [clave, nombre, ícono, { cerrado, href }]. La sección abierta vive en el hash.
// ─────────────────────────────────────────────────────────────────────────────
import { esc, pide } from '/forma.js';
const I = {
  solicitud: '<path d="M6 3h9l4 4v14H6zM9 11h7M9 15h7"/>', brochure: '<path d="M12 6.500C10 5 7 4.500 3 4.500V18c4 0 7 .5 9 2 2-1.500 5-2 9-2V4.500c-4 0-7 .5-9 2zM12 6.500V20"/>',
  fotos: '<rect x="3" y="4.500" width="18" height="15" rx="2.500"/><circle cx="8.500" cy="10" r="1.700"/><path d="M4 18l5.500-5 4 3.500 3-2.500 4 4"/>', amenidades: '<path d="M3 18c1.500 0 1.500-1.200 3-1.200S7.500 18 9 18s1.500-1.200 3-1.200 1.500 1.200 3 1.200 1.500-1.200 3-1.200 1.500 1.200 3 1.200M8 14V6a2 2 0 0 1 4 0M16 14V6a2 2 0 0 1 4 0M8 10h8"/>',
  molde: '<path d="M12 2.500l8.500 4.700v9.600L12 21.500l-8.500-4.700V7.200zM3.500 7.200L12 12l8.500-4.800M12 12v9.500"/>', planos: '<rect x="3" y="4" width="18" height="16" rx="1.500"/><path d="M10 4v7M3 11h4M10 15v5M14 11h7"/>',
  muebles: '<path d="M4 3.500h16v17H4zM12 3.500v17M9.500 11v2.500M14.500 11v2.500"/>', maquinas: '<circle cx="12" cy="12" r="3.500"/><path d="M12 2.500v3.500M12 18v3.500M2.500 12H6M18 12h3.500M5.300 5.300l2.500 2.500M16.200 16.200l2.500 2.500M18.700 5.300l-2.500 2.500M7.800 16.200l-2.500 2.500"/>',
  solicitudes: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.5-4 3-6 6.500-6s6 2 6.500 6M16 5a3.500 3.500 0 0 1 0 6.500M18 14.500c2 .8 3.200 2.700 3.500 5.500"/>', anuncios: '<path d="M4 10v4h3l9 4.500v-13L7 10zM19 9.500c1.300 1.500 1.300 3.500 0 5M7 14l1.500 6h2.500l-1-4.700"/>', sitio: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
};
export const CANDADO = '<rect x="5" y="10.500" width="14" height="10" rx="2"/><path d="M8 10.500V7.500a4 4 0 0 1 8 0v3"/>';
export const ico = (d, c = 'ico') => `<svg class="${c}" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
export async function salir() {
  await pide('salir', {}).catch(() => {});
  const s = document.createElement('script'); s.src = 'https://login.capitaltorreon.com/login.js'; s.onload = () => LoginCT.salir(); s.onerror = () => location.reload(); document.head.append(s);
}
export function menu({ casa = 'Departamento Ideal', grupos, yo, ver }) {
  const m = document.createElement('aside'); m.id = 'menu'; document.body.prepend(m);
  const nombre = yo.nombre || yo.correo, ini = `<span class="foto" aria-hidden="true">${esc(nombre[0].toUpperCase())}</span>`, todos = grupos.flatMap((g) => g.l).filter((x) => !x[3]?.href);
  m.innerHTML = `<a class="casa" href="/"><img src="/torre.svg" alt="">${casa}</a><button id="abre" type="button" aria-expanded="false">Menú</button><nav aria-label="Secciones">${grupos.map((g) => (g.t ? `<h2>${g.t}</h2>` : '') + g.l.map(([k, n, i, o = {}]) => `<a href="${o.href || '#' + k}"${o.cerrado ? ' class="cerrado"' : ''}>${ico(I[i])}${n}${o.cerrado ? ico(CANDADO, 'candado') : ''}</a>`).join('')).join('')}</nav>
    <div class="yo">${/^https:\/\//.test(yo.foto) ? `<img class="foto" src="${esc(yo.foto)}" alt="" referrerpolicy="no-referrer">` : ini}<b>${esc(nombre)}</b><button type="button" id="sale">Salir</button></div>`;
  const f = m.querySelector('img.foto'); if (f) f.onerror = () => { f.outerHTML = ini; };
  const abre = m.querySelector('#abre'); abre.onclick = () => abre.setAttribute('aria-expanded', m.classList.toggle('abierto')); m.querySelector('#sale').onclick = salir;
  const ruta = () => {
    const v = todos.find((x) => x[0] === location.hash.slice(1)) || todos[0];
    m.querySelectorAll('nav a').forEach((a) => a.getAttribute('href') === '#' + v[0] ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    m.classList.remove('abierto'); abre.setAttribute('aria-expanded', 'false'); document.title = v[1] + ' · Departamento Ideal'; scrollTo(0, 0); ver(v[0]);
  };
  addEventListener('hashchange', ruta); ruta();
}
