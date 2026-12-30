// ─────────────────────────────────────────────────────────────────────────────
//  VISITAS · códigos de 6 dígitos para quien viene, de 4 para quien vive aquí, y la bitácora con la foto de quien usó cada uno
// ─────────────────────────────────────────────────────────────────────────────
import { esc } from '/forma.js';
export const cifra = (c) => (c.length === 6 ? c.slice(0, 3) + '\u00a0' + c.slice(3) : c);
const TIPO = { casa: 'De tu casa', persona: 'De tu casa', familiar: 'Familiar', visita: 'Visita', entrega: 'Entrega', rooftop: 'Invitado al rooftop' };
const CREA = { visita: 'Viene alguien', familiar: 'Un familiar', entrega: 'Me traen algo' }, NADIE = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8.500" r="3.800"/><path d="M4.500 20.500c.8-4 3.800-6 7.500-6s6.700 2 7.500 6"/></svg>';
const cifras = (n, t) => `<label><span>${t}</span><input class="campo cifras" name="codigo" inputmode="numeric" maxlength="${n}" autocomplete="off" placeholder="Vacío: te damos uno"></label>`;
let filtro = '', cuantas = 20;

export async function pinta(V, x) {
  const { D, api, haz, avisa, comparte, vence, cuando, suma, campo, sigo } = x, $ = (s, e = V) => e.querySelector(s), otra = () => pinta(V, x);
  const [c, r] = await Promise.all([api('codigos'), api('visitas')]); if (!sigo()) return; let tipo = 'visita', d = D.hoy.dia; const faltan = c.maxPersonas - c.personas.length;
  const usado = (k) => (k.usos ? `Usado ${k.usos === 1 ? 'una vez' : `${k.usos} veces`}${k.ultimo ? `. La última, ${cuando(k.ultimo)}` : ''}` : 'Todavía no se usa'), cambia = (k) => `<form data-cambia="${k.id}" hidden novalidate><div class="campos">${cifras(4, 'El código nuevo, de 4 dígitos')}</div><p class="nota">El anterior deja de servir en ese momento.</p><p class="falla" role="alert" hidden></p><div class="fila"><button class="boton">Guardar</button><button class="boton quieto" type="button" data-no>Mejor no</button></div></form>`;
  V.innerHTML = `<h1>Visitas</h1><p class="bajo">Tu visita marca 6 dígitos adentro del elevador. El código está ligado a tu departamento: la lleva directo a tu lobby y le avisa cuando llega. Nunca le dice en qué piso está ni qué número de departamento es.</p>
    <h2>Crear un código</h2><form class="caja" id="nuevo" novalidate><div class="chips" id="tipo"></div><div class="campos"></div><p class="falla" role="alert" hidden></p><button class="boton" style="width:100%;margin-top:20px">Crear código</button></form><div id="creado"></div>
    ${c.otros.length ? `<h2>Códigos activos</h2><ul class="lista">${c.otros.map((k) => `<li><span><b>${esc(k.nombre)}</b>${k.tipo === 'familiar' ? `Sirve hasta que lo quites. ${usado(k)}` : vence(k)}</span><span class="cod">${cifra(k.codigo)}</span><div class="acc"><button class="liga" type="button" data-manda="${k.id}">Compartir</button><button class="liga" type="button" data-quita="${k.id}">Quitar</button></div></li>`).join('')}</ul>` : ''}
    <h2>Los de tu casa</h2><p class="explica">Son de 4 dígitos, para quienes viven aquí. Puedes tener cuatro: el de siempre y tres más. Están ligados a tu departamento y no cambian hasta que tú quieras.</p>
    ${c.casa ? `<div class="caja casa-c"><b>El de siempre</b><p class="codigo-g">${c.casa.codigo}</p><p class="nota">${usado(c.casa)}</p><div class="fila"><button class="boton quieto" type="button" data-manda="${c.casa.id}">Compartir</button><button class="boton quieto" type="button" data-abre="${c.casa.id}">Cambiar</button></div>${cambia(c.casa)}</div>` : `<form class="caja casa-c" data-crea="casa" novalidate><b>Crea el de siempre</b><p class="nota" style="margin-top:0">Solo hay uno. Escoge uno que recuerdes, pero no tu año de nacimiento.</p><div class="campos">${cifras(4, 'Tus 4 dígitos')}</div><p class="falla" role="alert" hidden></p><button class="boton" style="width:100%;margin-top:20px">Crear el de siempre</button></form>`}
    ${c.personas.length ? `<ul class="lista personas">${c.personas.map((k) => `<li><span><b>${esc(k.nombre)}</b>${usado(k)}</span><span class="cod">${k.codigo}</span><div class="acc"><button class="liga" type="button" data-manda="${k.id}">Compartir</button><button class="liga" type="button" data-abre="${k.id}">Cambiar</button><button class="liga" type="button" data-quita="${k.id}">Quitar</button></div>${cambia(k)}</li>`).join('')}</ul>` : ''}
    ${faltan > 0 ? `<div style="margin-top:18px"><button class="boton quieto" type="button" id="agrega">Agregar a alguien de tu casa</button><form class="caja" data-crea="persona" hidden novalidate><div class="campos" style="margin-top:0">${campo('nombre', '¿Quién es?', 'placeholder="Sofía"')}${cifras(4, 'Sus 4 dígitos')}</div><p class="falla" role="alert" hidden></p><button class="boton" style="width:100%;margin-top:20px">Agregar</button></form><p class="nota">${faltan === 1 ? 'Te queda uno.' : `Te quedan ${faltan}.`} Con uno para cada quien, la bitácora te dice quién llegó.</p></div>` : '<p class="nota">Ya tienes los cuatro. Quita uno para agregar a alguien más.</p>'}
    <h2>Bitácora</h2><div id="bitacora"></div>`;

  // Un formulario que enseña su error ahí mismo
  const envia = (f, hace) => { f.onsubmit = (e) => { e.preventDefault(); const falla = $('.falla', f), b = $('.boton', f); falla.hidden = true; haz(b, async () => { try { await hace(Object.fromEntries(new FormData(f))); } catch (y) { if (y.estado === 401) throw y; falla.textContent = y.message; falla.hidden = false; } }); }; };
  const pon = () => {
    $('#tipo').innerHTML = Object.entries(CREA).map(([k, n]) => `<button type="button" data-t="${k}" aria-pressed="${k === tipo}">${n}</button>`).join(''); $('#nuevo .falla').hidden = true;
    $('#nuevo .campos').innerHTML = tipo === 'visita' ? campo('nombre', '¿Quién viene?', 'placeholder="Luis"') + `<label><span>¿Qué día?</span><input class="campo" type="date" name="dia" required min="${D.hoy.dia}" max="${suma(D.hoy.dia, 60)}" value="${d}" style="color-scheme:dark"></label>`
      : tipo === 'familiar' ? campo('nombre', '¿Quién es?', 'placeholder="Mamá"') + cifras(6, 'Sus 6 dígitos') + '<p class="nota" style="margin:0">Para quien viene seguido y no vive aquí. Sirve todos los días, hasta que lo quites.</p>'
        : campo('nombre', '¿Qué te traen?', 'placeholder="La cena"') + '<p class="nota" style="margin:0">Sirve una sola vez, durante una hora. El elevador espera 45 segundos a que dejen el paquete en tu lobby privado y se regresa solo.</p>';
  };
  pon(); $('#tipo').onclick = (e) => { if (e.target.dataset.t) { d = $('[name=dia]')?.value || d; tipo = e.target.dataset.t; pon(); } };
  envia($('#nuevo'), async (f) => {
    const n = (await api('codigo', { tipo, ...f })).codigo; await otra(); if (!sigo()) return;
    $('#creado').innerHTML = `<div class="caja nuevo" style="margin-top:16px"><p class="estado-t" style="font-size:22px">${esc(n.nombre)}</p><p class="codigo-g seis" style="margin-top:14px">${cifra(n.codigo)}</p><p class="nota">${n.tipo === 'familiar' ? 'Sirve hasta que lo quites.' : vence(n)}</p><div class="fila"><button class="boton" type="button">Compartir</button></div></div>`; $('#creado button').onclick = () => comparte(n); $('#creado').scrollIntoView({ block: 'center' });
  });
  const vuelve = async (dice) => { const y = scrollY; await otra(); if (sigo()) { scrollTo(0, y); avisa(dice); } }, todos = [...c.otros, ...c.personas, ...(c.casa ? [c.casa] : [])];
  V.querySelectorAll('[data-crea]').forEach((f) => envia(f, async (z) => { await api('codigo', { tipo: f.dataset.crea, ...z }); await vuelve('Listo. Ya abre el elevador.'); }));
  V.querySelectorAll('[data-cambia]').forEach((f) => { envia(f, async (z) => { await api('codigo/cambiar', { id: f.dataset.cambia, ...z }); await vuelve('Listo. El anterior ya no abre.'); }); $('[data-no]', f).onclick = () => { f.hidden = true; $(`[data-abre="${f.dataset.cambia}"]`).focus(); }; });
  V.querySelectorAll('[data-abre]').forEach((b) => { b.onclick = () => { const f = $(`[data-cambia="${b.dataset.abre}"]`); f.hidden = !f.hidden; if (!f.hidden) $('input', f).focus(); }; });
  V.querySelectorAll('[data-manda]').forEach((b) => { b.onclick = () => comparte(todos.find((k) => k.id === b.dataset.manda)); });
  V.querySelectorAll('[data-quita]').forEach((b) => { b.onclick = () => haz(b, async () => { await api('codigo/quitar', { id: b.dataset.quita }); await vuelve('Ese código ya no abre.'); }); });
  if ($('#agrega')) $('#agrega').onclick = (e) => { e.currentTarget.hidden = true; const f = $('[data-crea=persona]'); f.hidden = false; $('input', f).focus(); };
  V.addEventListener('input', solo); bitacora();

  function bitacora() {
    const B = $('#bitacora'), l = r.visitas.filter((v) => !filtro || (['casa', 'persona'].includes(v.tipo) ? 'casa' : 'visitas') === filtro);
    if (!r.visitas.length) { B.innerHTML = '<p class="nota">Aquí queda cada vez que alguien use un código: quién, qué día, a qué hora y su foto, que se toma en el elevador al marcarlo.</p>'; return; }
    B.innerHTML = `<div class="chips">${[['', 'Todos'], ['casa', 'Los de tu casa'], ['visitas', 'Visitas']].map(([k, n]) => `<button type="button" data-f="${k}" aria-pressed="${k === filtro}">${n}</button>`).join('')}</div>
      ${l.length ? `<ul class="lista bitacora">${l.slice(0, cuantas).map((v) => `<li>${v.foto ? `<button class="cara" type="button" data-foto="${v.id}" aria-label="Ver la foto de ${esc(v.nombre)}, ${cuando(v.cuando)}"><img src="/api/app/foto/${v.id}" alt="" loading="lazy"></button>` : `<span class="cara">${NADIE}</span>`}<span><b>${esc(v.nombre)}</b>${TIPO[v.tipo]}${v.carro ? `, elevador ${v.carro}` : ''}<br>${cuando(v.cuando)}${v.foto ? '' : '. Sin foto'}</span></li>`).join('')}</ul>` : '<p class="nota">Nadie todavía.</p>'}
      ${l.length > cuantas ? '<button class="boton quieto" type="button" id="mas">Ver más</button>' : ''}<p class="nota">Solo la ven los de tu departamento. Se borra sola a los 90 días, con todo y fotos.</p><button class="liga" type="button" id="borra">Borrar la bitácora ahora</button>`;
    B.querySelectorAll('[data-f]').forEach((b) => { b.onclick = () => { filtro = b.dataset.f; cuantas = 20; bitacora(); $(`[data-f="${filtro}"]`, B).focus(); }; }); if ($('#mas')) $('#mas').onclick = () => { cuantas += 40; bitacora(); };
    B.querySelectorAll('[data-foto]').forEach((b) => { b.onclick = () => { const v = r.visitas.find((z) => z.id === b.dataset.foto), g = document.createElement('dialog'), t = `${v.nombre}, ${cuando(v.cuando)}`; g.className = 'lupa'; g.setAttribute('aria-label', t); g.innerHTML = `<img src="/api/app/foto/${v.id}" alt="Quien usó el código"><div><b>${esc(t)}</b><button type="button" class="boton">Cerrar</button></div>`; document.body.append(g); $('button', g).onclick = () => g.close(); g.onclose = () => g.remove(); g.showModal(); }; });
    $('#borra').onclick = (e) => { if (confirm('Se borra toda la bitácora, con sus fotos. No se puede deshacer. ¿La borramos?')) haz(e.currentTarget, async () => { await api('visitas/borrar', {}); await vuelve('Bitácora borrada.'); }); };
  }
}
// En los campos de código solo caben números
const solo = (e) => { if (e.target.classList?.contains('cifras')) { const v = e.target.value.replace(/\D/g, ''); if (v !== e.target.value) e.target.value = v; } };
