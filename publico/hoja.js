// ─────────────────────────────────────────────────────────────────────────────
//  HOJA · pinta los bloques de un contrato (los que arman contrato.js y renta.js). Sus estilos están en hoja.css.
//  La usan el tablero, que además deja editar cada párrafo; la liga personal /firma, donde se firma; y «Mi contrato», donde el residente lo lee.
// ─────────────────────────────────────────────────────────────────────────────
import { esc } from '/forma.js';

// «**negritas**» y «[[dato que falta]]»
export const trozos = (t) => String(t).split(/(\*\*.+?\*\*|\[\[.+?\]\])/g).filter(Boolean).flatMap((x) => x.startsWith('**') ? trozos(x.slice(2, -2)).map((y) => ({ ...y, b: true })) : x.startsWith('[[') ? [{ x: x.slice(2, -2), falta: true }] : [{ x }]);
export const T = (t) => trozos(t).map((x) => { const y = esc(x.x); return x.falta ? `<mark>${y}</mark>` : x.b ? `<b>${y}</b>` : y; }).join('');

// `trazo` es la imagen de la firma del residente, que es quien firma primero. `marca` pone los atributos de un párrafo (el tablero marca ahí los que se cambiaron a mano); `chip` agrega algo al título de una sección
export const pinta = (b, { marca = (_, clase = '') => (clase ? ` class="${clase}"` : ''), chip = () => '', trazo = '' } = {}) => ({
  titulo: () => `<h1>${T(b.x)}</h1>`, sub: () => `<p class="sub">${T(b.x)}</p>`, aviso: () => `<p${marca(b, 'aviso')}>${T(b.x)}</p>`, parte: () => `<h2 id="s-${b.sec}">${T(b.x)}${chip(b)}</h2>`, h: () => `<h3 id="s-${b.sec}">${T(b.x)}${chip(b)}</h3>`,
  p: () => `<p${marca(b)}>${T(b.x)}</p>`, cierre: () => `<p${marca(b, 'cierre')}>${T(b.x)}</p>`, inciso: () => `<p${marca(b, 'inciso')}>${b.n}&nbsp; ${T(b.x)}</p>`, notorio: () => `<p${marca(b, 'notorio')}>${T(b.x)}</p>`, formula: () => `<p${marca(b, 'formula')}>${T(b.x)}</p>`,
  diagrama: () => `<figure class="dibujo">${b.svg}</figure>`, salto: () => '<div class="salto"></div>',
  tabla: () => `<div class="t"><table${!b.texto && (b.cab.length > 2 || /Importe/.test(b.cab[1])) ? ' class="n"' : ''}><thead><tr>${b.cab.map((c) => `<th scope="col">${T(c)}</th>`).join('')}</tr></thead><tbody>${b.filas.map((f) => `<tr>${f.map((c) => `<td>${T(c)}</td>`).join('')}</tr>`).join('')}</tbody>${b.pie ? `<tfoot><tr>${b.pie.map((c) => `<td>${T(c)}</td>`).join('')}</tr></tfoot>` : ''}</table></div>`,
  firmas: () => `<div class="firmas">${b.l.map((x, i) => `<div>${trazo && !i ? `<img src="${esc(trazo)}" alt="Firma">` : ''}<b>${T(x.n)}</b>${T(x.papel)}</div>`).join('')}</div>`,
})[b.t]();

// ── El contrato de una persona, como lo entrega servidor/firma.js ───────────
export const fechaLarga = (t) => new Date(t).toLocaleDateString('es-MX', { timeZone: 'America/Monterrey', day: 'numeric', month: 'long', year: 'numeric' });
export const hora = (t) => `${new Date(t).toLocaleString('es-MX', { timeZone: 'America/Monterrey', day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit', second: '2-digit' })}, hora del centro de México`;
// La hoja completa. Ya firmado, lleva la firma en su lugar y la constancia al final
export const hoja = ({ bloques, firma: f, version: n }) => `<article class="hoja">${bloques.map((b) => pinta(b, { trazo: f?.trazo || '' })).join('')}${f ? `<div class="constancia"><h3>Constancia de la firma electrónica</h3><p>Firmó <b>${esc(f.nombre)}</b>, ${esc(f.correo)}, el ${hora(f.cuando)}. ${f.modo === 'escrita' ? 'Escribió su nombre como firma.' : 'Dibujó su firma en la pantalla.'}</p><p>Versión ${n.id} del contrato, publicada el ${fechaLarga(n.hecha)}.</p><p>Huella del texto firmado:<br><code>${esc(f.huella)}</code></p><p>Sello de la firma:<br><code>${esc(f.sello)}</code></p></div>` : ''}</article>`;
// «Guardar en PDF» imprime solo la hoja
export function guarda(n) { const t = document.title; document.title = `Contrato de renta Departamento Ideal, versión ${n.id}`; print(); document.title = t; }
