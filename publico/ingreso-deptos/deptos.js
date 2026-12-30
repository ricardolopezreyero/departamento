// ─────────────────────────────────────────────────────────────────────────────
//  DEPTOS · escoger departamento: la torre con los que están libres y, al tocar uno, cómo es exactamente
//  Los 44 son el mismo departamento en espejo: cambian el piso, hacia dónde ve y la segunda recámara. El plano de cada letra sale del modelo (npm run deptos).
// ─────────────────────────────────────────────────────────────────────────────
import { esc } from '/forma.js';
import { PRECIO } from '/contenido.js';
import { DEPARTAMENTO as D } from '/src/datos/departamento.js';
import { E } from '/src/datos/edificio.js';
const LETRAS = 'ABCD', FOTOS = [['real-sala', 'Sala y cocina'], ['real-cocina', 'La cocina'], ['real-recamara', 'Recámara principal'], ['real-vista', 'La vista desde la cama']];
const LADO = { A: ['Amanecer', 'Hacia la calle y el parque de enfrente. El sol entra en la mañana.'], C: ['Atardecer', 'Hacia el jardín de atrás. El sol entra en la tarde.'] }; LADO.B = LADO.A; LADO.D = LADO.C;
const lee = (d) => ({ piso: parseInt(d, 10), letra: d.slice(-1) }), area = (id) => { const [a, b, c, e] = D.cuartos.find((x) => x.id === id).r; return ((c - a) * (e - b)).toFixed(1) + ' m²'; };

// Todo lo que se sabe de un departamento: su plano, hacia dónde ve, cómo viene amueblado y sus ligas al edificio en 3D
// `d` es su lugar («6A») y `e` su edificio: nombre, renta y entrega
export function ficha(d, e = {}) {
  const { piso, letra } = lee(d), [lado, ve] = LADO[letra], alto = Math.round(E.hLobby + E.hAmenidades + (piso - 1) * E.entrepiso);
  return `<div class="dep"><figure><a href="/ingreso-deptos/${letra.toLowerCase()}.webp" target="_blank" aria-label="Ver el plano en grande"><img src="/ingreso-deptos/${letra.toLowerCase()}.webp" width="1300" height="1657" alt="Plano amueblado del departamento ${d}"></a><figcaption>Arriba está el amanecer y abajo el atardecer.</figcaption></figure>
    <div>${e.nombre ? `<p class="dep-e">${esc(e.nombre)}</p>` : ''}<p class="dep-n">${d}</p><p class="dep-l">Piso ${piso}, a ${alto} metros de altura. Lado del ${lado.toLowerCase()}.</p>
      <p class="dep-3"><a class="boton quieto" href="/3d#${d}" target="_blank" rel="noopener">Verlo en el edificio</a><a class="boton quieto" href="/3d#${d}-sala" target="_blank" rel="noopener">Entrar en 3D</a></p>
      <dl class="datos una">${[['Hacia dónde ve', ve], ['Segunda recámara', `${D.variantes[letra].nombre}. Mide ${area('hab1')}`], ['Recámara principal', `Con vestidor y baño. Mide ${area('hab2')}`], ['Sala, cocina y comedor', `${area('sala')} de sala y ${area('cocina')} de cocina con isla`], ['Terraza', `De lado a lado, ${area('terraza')}`], ['Además', 'Dos baños completos, medio baño, lavandería y tu lobby privado, donde abre el elevador'], ['En total', `${D.superficie} m², amueblado como en el plano`], ['Renta', `${e.renta ? '$' + e.renta.toLocaleString('en-US') : PRECIO} al mes más IVA, con todo incluido`], ...(e.direccion ? [['Dirección', e.direccion]] : []), ['Cuándo se entrega', e.entrega || 'Todavía no hay fecha. Te avisamos en cuanto la haya']].map(([a, b]) => `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl></div></div>
    <div class="fotos dep-f">${FOTOS.map(([f, n]) => `<button type="button" data-foto="${f}" data-n="${n}"><img src="/fotos/${f}-800.webp" width="800" height="500" alt="" loading="lazy">${n}</button>`).join('')}</div><p class="nota-f">Las fotos son del departamento A. ${letra === 'A' ? 'El tuyo es así.' : letra === 'B' ? 'El tuyo es igual, en espejo.' : 'El tuyo es igual, en espejo y viendo hacia el atardecer.'}</p>`;
}

// `libres` = los que puede escoger; `suyo` = el que la app le tiene apartado mientras decide. Son llaves de edificio y departamento: «SL01-6A»
export function escoge(el, { libres: todos, suyo, edificios, alEscoger, alPasar }) {
  let k = todos.includes(suyo) ? suyo : todos[0]; const [cual, d0] = k.split('-'), e = edificios.find((x) => x.clave === cual) || { clave: cual }, libres = todos.filter((x) => x.startsWith(cual + '-')).map((x) => x.split('-')[1]); let d = d0;
  const cambia = edificios.length > 1 ? `<div class="cual-e" role="group" aria-label="Edificio">${edificios.map((x) => `<button type="button" data-e="${x.clave}" aria-pressed="${x.clave === cual}">${esc(x.nombre)}</button>`).join('')}</div>` : '';
  el.innerHTML = `${cambia}<div class="escoge"><div class="torre-d" role="group" aria-label="Departamentos del edificio"><p class="cab"><b></b><span>Amanecer</span><span>Atardecer</span></p>${Array.from({ length: E.pisos }, (_, i) => E.pisos - i).map((p) => `<p><b>${p}</b>${[...LETRAS].map((l) => { const x = p + l, si = libres.includes(x); return `<button type="button" data-d="${x}"${si ? '' : ' disabled'} aria-label="${x}${si ? '' : ', no disponible'}">${l}</button>`; }).join('')}</p>`).join('')}<p class="clave"><i></i>${libres.length === 1 ? 'Hay 1 libre' : `Hay ${libres.length} libres`}</p></div><div class="dep-v"></div></div>
    <form class="caja decide" novalidate><p class="falla" role="alert" hidden></p><button class="boton" type="submit"></button><button class="liga" type="button">Ahora no puedo. Guarden mi lugar para el próximo</button></form>`;
  const v = el.querySelector('.dep-v'), f = el.querySelector('form'), ve = () => { v.innerHTML = ficha(d, e); el.querySelectorAll('[data-d]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.d === d)); f.querySelector('.boton').textContent = `Escoger el ${d}`; f.querySelector('.falla').hidden = true; };
  el.querySelector('.torre-d').onclick = (e) => { const b = e.target.closest('[data-d]'); if (!b || b.disabled) return; d = b.dataset.d; ve(); if (innerWidth < 860) v.scrollIntoView({ block: 'start' }); };
  f.onsubmit = (e) => { e.preventDefault(); if (confirm(`Te quedas con el departamento ${d}${e.nombre ? ` de ${e.nombre}` : ''}. ¿Lo escogemos?`)) alEscoger(f, `${cual}-${d}`); }; f.querySelector('.liga').onclick = () => alPasar(f); ve();
  el.querySelectorAll('[data-e]').forEach((b) => { b.onclick = () => escoge(el, { libres: todos, suyo: todos.find((x) => x.startsWith(b.dataset.e + '-')), edificios, alEscoger, alPasar }); });
}
