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
  propuesta: '<path d="M4 21V8l8-5 8 5v13zM9 21v-6h6v6M9 11h.01M15 11h.01"/>', meses: '<rect x="3" y="5" width="18" height="15.500" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M8 14.500h3M14 14.500h2"/>', cuentas: '<path d="M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2zM9 8h6M9 12h6"/>', ajustar: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  elevador: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M12 3v18M7 10l1.500-2L10 10M14 14l1.500 2 1.500-2"/>', gimnasio: '<path d="M3 9.500v5M6 7v10M18 7v10M21 9.500v5M6 12h12"/>', consumos: '<path d="M3 20.500h18M6 17v-5M10.500 17V7M15 17v-7M19.500 17V4"/>', oficina: '<rect x="4" y="4" width="16" height="11" rx="1.500"/><path d="M2.500 19.500h19M9.500 15v4.500M14.500 15v4.500"/>', cine: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7.500 5v14M16.500 5v14M3 9.700h4.500M3 14.300h4.500M16.500 9.700H21M16.500 14.300H21"/>', teclado: '<rect x="5" y="2.500" width="14" height="19" rx="2.500"/><path d="M9 7h.01M12 7h.01M15 7h.01M9 11h.01M12 11h.01M15 11h.01M9 15h.01M12 15h.01M15 15h.01"/>', llave: '<path d="M4 21V8l8-5 8 5v13zM12 11.500v5"/><circle cx="12" cy="10.500" r="1.500"/>',
  flujo: '<path d="M4 8h13M13.500 4.500L17 8l-3.500 3.500M20 16H7M10.500 12.500L7 16l3.500 3.500"/>', estado: '<path d="M4 20.500V4M4 20.500h17M8 17v-4M12.500 17V8.500M17 17V6"/>', lista: '<path d="M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01"/>', camino: '<circle cx="6" cy="5.500" r="2.500"/><circle cx="18" cy="18.500" r="2.500"/><path d="M8.500 5.500H15a3.500 3.500 0 0 1 0 7H9a3 3 0 0 0 0 6h6.500"/>',
  lugar: '<path d="M12 21.500s7-6.200 7-12a7 7 0 0 0-14 0c0 5.800 7 12 7 12z"/><circle cx="12" cy="9.500" r="2.600"/>', casco: '<path d="M4 16.500v-1.500a8 8 0 0 1 16 0v1.500M2.500 16.500h19v3h-19zM9.500 12V6.500h5V12"/>',
  camara: '<rect x="3" y="6.500" width="18" height="13.500" rx="2.500"/><path d="M8 6.500L9.500 4h5L16 6.500"/><circle cx="12" cy="13" r="3.800"/>',
  monitores: '<rect x="2.500" y="4" width="19" height="12.500" rx="1.500"/><path d="M8.500 20.500h7M12 16.500v4M6.500 12l3-3 2.500 2 4.500-4"/>',
  ayuda: '<path d="M14.500 6.500a4 4 0 0 1 5-3.800l-2.700 2.700 1.800 1.800 2.700-2.700a4 4 0 0 1-5.300 4.900L8 17.500a2.500 2.500 0 1 1-3.500-3.500L12.600 6"/>', mudanza: '<path d="M2.500 6.500H14V17H8.500M14 10h4l3.500 3.500V17H20M2.500 6.500V17H4"/><circle cx="6.300" cy="17.500" r="2"/><circle cx="17.700" cy="17.500" r="2"/>', uniforme: '<path d="M9 3.500L3 6.500l1.500 5L7 10.500V20.500h10V10.500l2.500 1 1.500-5-6-3a3 3 0 0 1-6 0z"/>', vueltas: '<path d="M20 12a8 8 0 1 1-2.500-5.800M20 3v4.500h-4.500"/>',
  banco: '<path d="M3 9.500l9-6 9 6zM5 9.500V18M9.700 9.500V18M14.300 9.500V18M19 9.500V18M3 20.500h18"/>',
  accesos: '<circle cx="8" cy="15" r="4.500"/><path d="M11.300 11.700L20 3M16 7l3 3"/>', tablero: '<rect x="3" y="3.500" width="7.500" height="8" rx="1.500"/><rect x="13.500" y="3.500" width="7.500" height="5" rx="1.500"/><rect x="3" y="14.500" width="7.500" height="6" rx="1.500"/><rect x="13.500" y="11.500" width="7.500" height="9" rx="1.500"/>',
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
