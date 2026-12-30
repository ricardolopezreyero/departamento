// ─────────────────────────────────────────────────────────────────────────────
//  HOJA · pinta los bloques de un contrato (los que arman contrato.js y renta.js). Sus estilos están en hoja.css.
//  La usan el tablero, que además deja editar cada párrafo, y «Mi contrato», donde el residente lee y firma.
// ─────────────────────────────────────────────────────────────────────────────
import { esc } from '/forma.js';

// «**negritas**» y «[[dato que falta]]»
export const trozos = (t) => String(t).split(/(\*\*.+?\*\*|\[\[.+?\]\])/g).filter(Boolean).flatMap((x) => x.startsWith('**') ? trozos(x.slice(2, -2)).map((y) => ({ ...y, b: true })) : x.startsWith('[[') ? [{ x: x.slice(2, -2), falta: true }] : [{ x }]);
export const T = (t) => trozos(t).map((x) => { const y = esc(x.x); return x.falta ? `<mark>${y}</mark>` : x.b ? `<b>${y}</b>` : y; }).join('');

// `marca` pone los atributos de un párrafo (el tablero marca ahí los que se cambiaron a mano); `chip` agrega algo al título de una sección
export const pinta = (b, { marca = (_, clase = '') => (clase ? ` class="${clase}"` : ''), chip = () => '' } = {}) => ({
  titulo: () => `<h1>${T(b.x)}</h1>`, sub: () => `<p class="sub">${T(b.x)}</p>`, aviso: () => `<p${marca(b, 'aviso')}>${T(b.x)}</p>`, parte: () => `<h2 id="s-${b.sec}">${T(b.x)}${chip(b)}</h2>`, h: () => `<h3 id="s-${b.sec}">${T(b.x)}${chip(b)}</h3>`,
  p: () => `<p${marca(b)}>${T(b.x)}</p>`, cierre: () => `<p${marca(b, 'cierre')}>${T(b.x)}</p>`, inciso: () => `<p${marca(b, 'inciso')}>${b.n}&nbsp; ${T(b.x)}</p>`, notorio: () => `<p${marca(b, 'notorio')}>${T(b.x)}</p>`, formula: () => `<p${marca(b, 'formula')}>${T(b.x)}</p>`,
  diagrama: () => `<figure class="dibujo">${b.svg}</figure>`, salto: () => '<div class="salto"></div>',
  tabla: () => `<div class="t"><table${!b.texto && (b.cab.length > 2 || /Importe/.test(b.cab[1])) ? ' class="n"' : ''}><thead><tr>${b.cab.map((c) => `<th scope="col">${T(c)}</th>`).join('')}</tr></thead><tbody>${b.filas.map((f) => `<tr>${f.map((c) => `<td>${T(c)}</td>`).join('')}</tr>`).join('')}</tbody>${b.pie ? `<tfoot><tr>${b.pie.map((c) => `<td>${T(c)}</td>`).join('')}</tr></tfoot>` : ''}</table></div>`,
  firmas: () => `<div class="firmas">${b.l.map((x) => `<div><b>${T(x.n)}</b>${T(x.papel)}</div>`).join('')}</div>`,
})[b.t]();
