// ─────────────────────────────────────────────────────────────────────────────
//  ITERACIONES · qué partes tocó cada vuelta. El número es el del commit.
//  Publicidad, fotos, video, brochure e Instagram NO se rehacen con cada una: esperan a que se diga «volvemos a hacer todo basado en el modelo 3D».
// ─────────────────────────────────────────────────────────────────────────────
const PARTES = [['tres', '3D', 'El modelo del edificio'], ['diseno', 'Página de diseño', 'Lo que se manda a hacer: planos, productos, uniformes y cuadros'], ['externa', 'Página externa', 'Lo que ve cualquiera'], ['interna', 'Página interna', 'La app, el tablero del personal y este tablero']];
// Al terminar una vuelta se agrega arriba: [número, día, qué se hizo, { parte: qué cambió ahí }]. `visto`: lo del 3D ya salió en publicidad y fotos
export const ITERACIONES = [
  [54, '2027-01-01', 'Botón «Galería» en la portada', { externa: 'La portada lleva a la galería; si se quita de la vista, el botón también se va' }],
  [53, '2027-01-01', 'Galería publicada, con filtros', { externa: 'Galería abierta a todos, con filtros: por afuera, por adentro, departamento y amenidades' }],
  [52, '2026-12-31', 'La galería, lista: fotos nuevas y más nítidas', { externa: 'Las fotos de la galería, tomadas de nuevo en grande y con mejor luz' }],
  [49, '2026-12-31', 'Planos de las cámaras de seguridad', { diseno: 'Seis planos nuevos con 38 cámaras, y la cantidad corregida en productos' }],
  [48, '2026-12-31', 'Galería de 60 fotos y los tres monitores del administrador', { tres: 'Tres monitores en la oficina del administrador, con sus tableros', externa: 'Galería, cuando la publiques', interna: 'Monitores, rol de gerente, metas y resultado de cada mes' }],
  [47, '2026-12-31', 'Ayuda con código QR, mudanzas y uniformes', { tres: 'Cuadro con código QR en los 20 pasillos de servicio', diseno: 'Uniformes y cuadro, con sus archivos para mandar a hacer', externa: 'Aviso de privacidad y la liga del código QR', interna: 'Ayuda y Mudanza en la app, tablero del personal e iteraciones' }],
  [46, '2026-12-30', 'Apartar quince días con un toque por día', { interna: 'Gimnasio, oficina y cine' }],
  [45, '2026-12-30', 'Códigos de casa y de familia, y bitácora con foto', { externa: 'Aviso de privacidad', interna: 'Visitas y teclado del elevador' }],
  [44, '2026-12-30', 'Luz, agua e internet, mes por mes', { externa: 'Aviso de privacidad', interna: 'Consumos, en la app y en el tablero' }],
  [43, '2026-12-30', 'Rooftop cada 11 días y apartar con un toque', { tres: 'Contactos y red en las mesas de oficina, juntas y cine', externa: 'Aviso de privacidad', interna: 'Rooftop, gimnasio, oficina y cine' }],
];
const fecha = (d) => new Date(d + 'T12:00:00Z').toLocaleDateString('es-MX', { day: 'numeric', month: 'long', timeZone: 'UTC' });
export function iteraciones(V) {
  const faltan = ITERACIONES.filter((x) => x[3].tres && !x[4]?.visto);
  V.innerHTML = `<h1>Iteraciones</h1><p class="bajo">Cada vuelta dice qué partes tocó. La más nueva va arriba.</p>
    <div class="caja" style="margin:26px 0;max-width:860px"><p class="estado-t">${faltan.length ? `${faltan.length === 1 ? 'Un cambio' : faltan.length + ' cambios'} del 3D todavía no ${faltan.length === 1 ? 'sale' : 'salen'} en fotos ni publicidad` : 'Fotos y publicidad están al día con el 3D'}</p>${faltan.length ? `<ul style="margin-top:12px">${faltan.map((x) => `<li>#${x[0]}: ${x[3].tres}</li>`).join('')}</ul><p>No se rehace nada hasta que digas: «volvemos a hacer todo basado en el modelo 3D».</p>` : ''}</div>
    <dl class="itera-l">${PARTES.map(([, n, d]) => `<div><dt>${n}</dt><dd>${d}</dd></div>`).join('')}</dl>
    <ol class="itera">${ITERACIONES.map(([n, d, t, p]) => `<li><header><b>#${n}</b><h2>${t}</h2><p>${fecha(d)}</p></header><div>${PARTES.map(([k, m]) => `<section class="${p[k] ? 'si' : 'no'}"><h3>${m}</h3><p>${p[k] || 'Sin cambios'}</p></section>`).join('')}</div></li>`).join('')}</ol>`;
}
