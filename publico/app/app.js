// ─────────────────────────────────────────────────────────────────────────────
//  APP DEL RESIDENTE · elevador, visitas, ayuda, rooftop, gimnasio, oficina, cine, consumos, contrato y mudanza
// ─────────────────────────────────────────────────────────────────────────────
import { pide, esc } from '/forma.js';
import { menu } from '/menu.js';
import { ciclo, enCual, conIva, antes } from '/app/ciclos.js';
import { LUGARES } from '/app/lugares.js';
import { aparta as pintaAparta, termina } from '/app/apartar.js';
import { pinta as pintaConsumos } from '/app/consumos.js';
import { pinta as pintaVisitas, cifra } from '/app/visitas.js';
import { pinta as pintaAyuda, revisa, alRevisar } from '/app/ayuda.js';
import { pinta as pintaMudanza } from '/app/mudanza.js';
import { APPLE, SIN, alTocar, negado, puede, suscribe, suscrito } from '/avisa.js';
import { tramo } from '/ayuda-datos.js';
const V = document.querySelector('#vista'), $ = (s, e = V) => e.querySelector(s);
let D, viaje = null, reloj = null, vista = '', sesion = 0;
const api = (r, d) => pide('app/' + r, d);

// ── Palabras ─────────────────────────────────────────────────────────────────
const fecha = (d, o = { weekday: 'long', day: 'numeric', month: 'long' }) => new Date(d + 'T12:00:00').toLocaleDateString('es-MX', o).replace(',', '');
const hora = (h) => `${h % 12 || 12}\u00a0${h % 24 < 12 ? 'a.m.' : 'p.m.'}`;
const suma = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const dia = (d) => (d === D.hoy.dia ? 'hoy' : d === suma(D.hoy.dia, 1) ? 'mañana' : fecha(d));
const el = (d) => (d <= suma(D.hoy.dia, 1) ? dia(d) : 'el ' + dia(d));
const local = (iso) => { const t = new Date(Date.parse(iso) - 216e5).toISOString(); return [t.slice(0, 10), +t.slice(11, 13), t.slice(14, 16)]; };
const cuando = (iso) => { const [d, h, m] = local(iso); return `${d === suma(D.hoy.dia, -1) ? 'ayer' : dia(d)}, ${h % 12 || 12}:${m} ${h < 12 ? 'a.m.' : 'p.m.'}`; };
const LUGAR = { L: 'el lobby', A: 'amenidades', PQ: 'el parque', RT: 'el rooftop' }, piso = (n) => LUGAR[n] || (n === D.lugares.casa ? 'tu casa' : n[0] === 'E' ? `el estacionamiento −${n.slice(1)}` : `el piso ${n.slice(1)}`);
const a = (n) => ('a ' + piso(n)).replace(/^a el /, 'al '), del = (n) => ('de ' + piso(n)).replace(/^de el /, 'del ');
const avisa = (t) => { document.querySelector('.avisa')?.remove(); const p = document.createElement('p'); p.className = 'avisa'; p.role = 'status'; p.textContent = t; document.body.append(p); setTimeout(() => p.remove(), 3500); };
const falla = (e) => { if (e.estado === 401) location.reload(); else avisa(e.message); };
// Un botón que espera su respuesta: no se puede picar dos veces
const haz = async (b, f) => { if (b.disabled) return; b.disabled = true; try { await f(); } catch (e) { falla(e); } if (b.isConnected) b.disabled = false; };

// ── Elevador ─────────────────────────────────────────────────────────────────
let audio, luz; const despierta = () => { try { audio ??= new AudioContext(); audio.resume(); } catch {} };
function suena(notas) { try { navigator.vibrate?.(notas.map(() => 160).flatMap((x) => [x, 90])); } catch {} try { notas.forEach((n, i) => { const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * 0.24; o.frequency.value = n; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 0.55); }); } catch {} }
const pide1 = async (de, hasta, adentro = 0) => { despierta(); sigue((await api('elevador/pedir', { de, a: hasta, adentro })).viaje); try { luz = await navigator.wakeLock?.request('screen'); } catch {} };       // la pantalla no se apaga mientras llega
function sigue(v) {
  if (!v) { luz?.release?.(); luz = null; } clearInterval(reloj); viaje = v && { ...v, desde: performance.now(), avisos: 0 }; if (!v) return pintaViaje();
  if (v.otro) avisa(`Tu elevador está en ${v.otro === 'mudanza' ? 'una mudanza' : 'mantenimiento'}. Va el ${v.carro}: sal por el lobby de enfrente.`);
  reloj = setInterval(pintaViaje, 500); pintaViaje();
}
function pintaViaje() {
  const hueco = $('#viaje'), v = viaje; if (!v) { clearInterval(reloj); document.title = 'Tu departamento'; if (hueco) hueco.innerHTML = ''; V.querySelectorAll('.pide').forEach((x) => { x.hidden = false; }); return; }
  const van = (performance.now() - v.desde) / 1000, f = Math.max(0, Math.ceil(v.faltan - van)), s = v.sale - van, l = Math.max(0, Math.ceil(v.destino - van)), estado = f > 0 ? 'viene' : s > 0 ? 'abierto' : l > 0 ? 'viaja' : 'llego';
  if (v.avisos < 1 && f <= 10 && f > 0 && v.total > 14) { v.avisos = 1; suena([660]); }
  if (v.avisos < 2 && estado === 'abierto') { v.avisos = 2; suena([660, 880]); }
  if (estado === 'llego' && van > v.destino + 6) return sigue(null);
  document.title = estado === 'viene' ? `${f} s · Elevador` : estado === 'abierto' ? 'Ya llegó · Elevador' : 'Tu departamento';
  if (!hueco) return; V.querySelectorAll('.pide').forEach((x) => { x.hidden = true; });
  const enCasa = v.de === D.lugares.casa, T = {
    viene: [`${f}<small>s</small>`, f <= 10 && enCasa ? 'Ya puedes salir a tu lobby' : `El elevador ${v.carro} viene en camino`, v.viene === v.de ? `Está en tu piso. Vas ${a(v.a)}.` : `Viene ${del(v.viene)}. Vas ${a(v.a)}.`],
    abierto: ['Ya llegó', 'La puerta está abierta', `Vas ${a(v.a)}. No tienes que marcar nada.`], viaja: [`${l}<small>s</small>`, `Vas ${a(v.a)}`, `Elevador ${v.carro}`], llego: ['Llegaste', `Estás en ${piso(v.a)}`, ''] }[estado];
  if (hueco.dataset.e !== v.id + estado || !hueco.firstChild) {
    hueco.dataset.e = v.id + estado; hueco.innerHTML = `<div class="viaje ${estado}"><p class="cuanto"></p><p class="que" role="status"></p><p class="mas"></p>${estado === 'viene' ? '<div class="barra-v"><i></i></div><button class="boton quieto" type="button">Cancelar</button>' : ''}</div>`;
    const b = $('button', hueco); if (b) b.onclick = () => haz(b, async () => { await api('elevador/cancelar', {}); sigue(null); });
  }
  const pon = (q, t) => { const e = $(q, hueco); if (e.innerHTML !== t) e.innerHTML = t; }; pon('.cuanto', T[0]); $('.cuanto', hueco).style.fontSize = T[0].includes('small') ? '' : 'clamp(48px, 13vw, 76px)'; pon('.que', T[1]); pon('.mas', T[2]);
  const i = $('i', hueco); if (i) i.style.width = Math.min(100, 100 * (1 - f / v.total)) + '%';
}
const prueba = () => (D.real ? '' : '<p class="nota prueba">Modo de prueba: todavía no hay un elevador conectado. El tiempo se calcula con la velocidad que va a tener.</p>') + D.fuera.map((n) => `<p class="nota">El elevador ${n} está en mantenimiento.</p>`).join('') + D.mudan.map((m) => `<p class="nota">${m.curso ? `Hay una mudanza en el elevador ${m.carro}. Usa el ${3 - m.carro}.` : `Hoy hay una mudanza ${tramo(m.hora)}, en el elevador ${m.carro}. El ${3 - m.carro} queda libre.`}</p>`).join('');

// ── Compartir un código ──────────────────────────────────────────────────────
const vence = (c) => (['casa', 'persona', 'familiar'].includes(c.tipo) ? 'Sirve siempre.' : c.tipo === 'entrega' ? `Sirve una vez, hasta las ${cuando(c.hasta).split(', ')[1]}` : c.tipo === 'rooftop' ? `Sirve ${el(local(c.desde)[0])}, desde las ${hora(D.turno.abre)}` : `Sirve ${el(local(c.desde)[0])}, todo el día.`);
async function comparte(c) {
  const text = `Tu código para el elevador${D.edificio ? ` de ${D.edificio}` : ''} es ${cifra(c.codigo)}. ${vence(c)} ${c.tipo === 'rooftop' ? 'Entra a cualquier elevador' : `Entra al elevador ${D.carro || 1}`} y márcalo en el teclado: te lleva directo y te avisa cuando llegues. Al marcarlo se toma una foto.${c.tipo === 'entrega' ? ' Deja el paquete junto a la puerta. El elevador te espera y te regresa al lobby.' : ''}`;
  try { if (navigator.share) return await navigator.share({ text }); await navigator.clipboard.writeText(text); avisa('Copiado. Pégalo en un mensaje.'); } catch (e) { if (e.name !== 'AbortError') avisa(`El código es ${cifra(c.codigo)}`); }
}
const campo = (n, t, o = '') => `<label><span>${t}</span><input class="campo" name="${n}" maxlength="40" autocomplete="off" required ${o}></label>`;

// ── Lo que se aparta por hora ────────────────────────────────────────────────
const faltan = (d) => Math.round((Date.parse(d) - Date.parse(D.hoy.dia)) / 864e5);
const cuantos = (x) => (LUGARES.find((l) => l.id === x.lugar)?.juntos ? (x.personas === 1 ? ', solo tú' : `, van ${x.personas}`) : '');
const renglones = (l) => `<ul class="lista apartados">${l.map((x) => `<li><span><b>${dia(x.dia)}, ${hora(x.hora)}</b>${x.nombre}${cuantos(x)}<br>Registrado ${cuando(x.creado)}</span><button class="liga" type="button" data-fuera="${x.id}">Quitar</button></li>`).join('')}</ul>`;
const quitables = (otra) => V.querySelectorAll('[data-fuera]').forEach((b) => { b.onclick = () => haz(b, async () => { await api('apartar', { quita: [b.dataset.fuera] }); await otra(); avisa('Listo, ya lo quitamos.'); }); });
const aparta = (mio, grupo) => pintaAparta(V, { D, api, haz, avisa, falla, fecha, hora, suma, cuando, sigo: () => mio === sesion, baja: async () => { await pide1(D.lugares.casa, 'A'); location.hash = '#elevador'; } }, grupo);

// ── Que avise ────────────────────────────────────────────────────────────────
// Las cuatro terrazas vistas desde arriba, con la suya encendida. A y B van del lado del amanecer; C y D, del atardecer
const mapa = (t) => `<div class="terrazas" role="img" aria-label="Te toca la ${['terraza A', 'terraza B', 'terraza C', 'terraza del atardecer'][t]}">${['Terraza A', 'Terraza B', 'Terraza C', 'Atardecer'].map((n, i) => `<span class="${i === t ? 'tuya' : ''}"><b>${n}</b>${i < 3 ? 'Con alberca' : 'Sin alberca'}</span>`).join('')}</div>`;
// `dice`: de qué avisa en esa página. `cal`: si ofrece además el calendario
async function pintaAvisos(e, dice = 'La tarde anterior y la mañana de tu día.', cal = true) {
  const s = await suscrito().catch(() => null), otra = () => pintaAvisos(e, dice, cal); if (!e?.isConnected) return; const no = negado();
  e.innerHTML = `<p>${s ? `<b>Este equipo ya te avisa.</b> ${dice}` : puede() && !no ? `Te avisamos aunque la app esté cerrada. ${dice}` : SIN() + (cal ? ' También puedes poner tus turnos en tu calendario.' : '')}</p>
    <div class="fila">${s ? '<button class="boton quieto" type="button" data-a="no">Ya no me avises aquí</button>' : puede() && !no ? '<button class="boton" type="button" data-a="si">Avísame</button>' : ''}${cal ? '<button class="boton quieto" type="button" data-a="cal">Ponerlo en mi calendario</button>' : ''}</div>`;
  const b = (k) => $(`[data-a="${k}"]`, e); if (!e.querySelector('button')) e.querySelector('.fila').remove();
  if (b('si')) b('si').onclick = (x) => haz(x.currentTarget, async () => {
    const n = await suscribe(async () => (await api('avisos')).llave); if (!n) return otra();
    await api('avisos', { ...n.toJSON(), callado: true }); await otra(); avisa('Listo. En unos segundos te llega el primero.'); api('avisos', n.toJSON()).catch(() => {});      // el primero tarda: no se le hace esperar
  });
  if (b('no')) b('no').onclick = (x) => haz(x.currentTarget, async () => { await api('avisos/quitar', { endpoint: s.endpoint }); await s.unsubscribe(); await otra(); avisa('Listo. Ya no te avisamos aquí.'); });
  if (b('cal')) b('cal').onclick = (x) => haz(x.currentTarget, async () => { const { ruta } = await api('calendario', {}), w = `webcal://${location.host}${ruta}`; location.href = APPLE ? w : 'https://calendar.google.com/calendar/r?cid=' + encodeURIComponent(w); });
}

const VER = {
  // La renta es por mes. El residente marca el primer mes que ya no quiere y desde ese día no se cobra
  async contrato(mio, r = null, ve = 12) {
    r ??= await api('contrato'); if (mio !== sesion) return; const c = r.contrato, f = (d) => fecha(d, { day: 'numeric', month: 'long', year: 'numeric' }), $$ = (x) => '$' + x.toLocaleString('en-US');
    if (!c) { V.innerHTML = '<h1>Mi contrato</h1><p class="bajo">Todavía no está cargado. Pregunta en recepción.</p>'; return; }
    const n = enCual(c.inicio, r.hoy), acabo = c.hasta && c.hasta <= r.hoy, tope = c.hasta ? enCual(c.inicio, c.hasta) : null, desde = Math.max(0, n), cuantos = Math.max(ve, tope === null ? 0 : Math.min(36, tope - desde + 3)); let elige = c.hasta;
    V.innerHTML = `<h1>Mi contrato</h1><p class="bajo">Rentas por mes. Te quedas mientras quieras y tú decides hasta cuándo.</p>
      <div class="caja contrato"><p class="nota" style="margin:0">${acabo ? 'Tu contrato terminó' : c.siguiente ? 'Siguiente cobro' : 'Ya no hay más cobros'}</p><p class="estado-t">${acabo ? f(c.hasta) : c.siguiente ? f(c.siguiente) : 'Tu último mes ya está cubierto'}</p>${c.siguiente ? `<p class="precio-c">${$$(conIva(c.renta))}</p><p class="nota" style="margin:4px 0 0">${$$(c.renta)} más IVA. Se cobra completo, cada mes, el mismo día.</p>` : ''}
        <dl><div><dt>Entraste</dt><dd>${f(c.inicio)}</dd></div><div><dt>${n < 0 ? 'Empiezas' : acabo ? 'Estuviste' : 'Vas en tu mes'}</dt><dd>${n < 0 ? 'pronto' : acabo ? `${tope} ${tope === 1 ? 'mes' : 'meses'}` : n + 1}</dd></div><div><dt>Te quedas hasta</dt><dd>${c.hasta ? f(antes(c.hasta)) : 'Sin fecha'}</dd></div></dl></div>
      ${acabo ? '' : `<h2>¿Hasta cuándo te quedas?</h2><p class="nota" style="margin:-6px 0 18px">Toca el primer mes que ya no quieres. Desde ahí queda en rojo y no se te cobra.</p><div class="meses-c" id="meses"></div>${cuantos < 36 ? '<button class="liga" type="button" id="mas" style="min-height:44px">Ver más meses</button>' : ''}<div class="aparta" id="sale" hidden></div>`}
      ${r.firma?.firmada ? `<p class="nota" style="margin-top:22px">Firmaste tu contrato el ${new Date(r.firma.firmada.cuando).toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' })}${r.firma.vigente ? '' : '. Hay una versión nueva que te falta aceptar'}. <a href="/ingreso#contrato">Leerlo</a></p>` : r.firma?.hay ? '<p class="nota" style="margin-top:22px"><a href="/ingreso#contrato">Te falta firmar tu contrato</a>. Es una sola vez.</p>' : ''}
      <p class="nota prueba">Todavía no se cobra desde aquí. Tu fecha de salida sí queda guardada y la ve la administración.</p>`;
    if (c.hasta && !acabo) $('#meses').insertAdjacentHTML('beforebegin', `<p class="caja" style="margin-bottom:18px;padding:18px 22px">${r.sale ? `Tu mudanza es el ${fecha(r.sale.dia)}. <a href="#mudanza">Verla</a>` : 'Te falta escoger el día de tu mudanza. <a href="#mudanza">Escogerlo</a>'}</p>`);
    if (acabo) return;
    const pon = () => {
      $('#meses').innerHTML = Array.from({ length: cuantos }, (_, i) => desde + i).map((k) => { const d = ciclo(c.inicio, k), fin = antes(ciclo(c.inicio, k + 1)), rojo = elige && d >= elige, ya = k <= n || k === 0; return `<button type="button" data-d="${d}" class="${rojo ? 'rojo' : ''}"${ya ? ' disabled' : ''} aria-pressed="${!!rojo}"><b>${fecha(d, { month: 'long' })}${d.slice(0, 4) === r.hoy.slice(0, 4) ? '' : ' ' + d.slice(0, 4)}</b><small>${fecha(d, { day: 'numeric', month: 'short' })} al ${fecha(fin, { day: 'numeric', month: 'short' })}</small><i>${k === n ? 'Vas aquí' : rojo ? 'Ya no' : k === 0 ? 'Tu primer mes' : 'Se cobra'}</i></button>`; }).join('');
      const s = $('#sale'); s.hidden = elige === c.hasta && !c.hasta; if (s.hidden) return;
      s.innerHTML = elige === c.hasta ? '<button class="boton quieto" type="button">Me quedo: quitar la fecha</button>' : elige ? `<button class="boton" type="button">Me voy el ${fecha(elige, { day: 'numeric', month: 'long' })}. Guardar</button>` : '';
      $('button', s).onclick = (e) => haz(e.currentTarget, async () => { const h = elige === c.hasta ? null : elige, q = await api('contrato', { hasta: h }); if (mio !== sesion) return; await VER.contrato(mio, q, ve); avisa(h ? `Guardado. Desde el ${fecha(h, { day: 'numeric', month: 'long' })} ya no se te cobra.` : 'Listo. Te quedas sin fecha de salida.'); });
    };
    pon(); $('#meses').onclick = (e) => { const b = e.target.closest('[data-d]'); if (!b || b.disabled) return; elige = elige === b.dataset.d ? c.hasta : b.dataset.d; pon(); }; if ($('#mas')) $('#mas').onclick = () => VER.contrato(mio, r, Math.min(36, cuantos + 12));
  },
  // Lo primero que se necesita con prisa: el elevador
  async inicio(mio) {
    D = await api('mia'); if (mio !== sesion) return; const c = D.lugares, p = D.proximo;
    V.innerHTML = `<h1>${D.yo.nombre ? 'Hola, ' + esc(D.yo.nombre.split(' ')[0]) : 'Hola'}</h1><p class="bajo">${D.edificio ? `${esc(D.edificio)}, departamento` : 'Departamento'} ${D.depto}${D.demo ? ', de muestra' : ''}</p><div id="viaje"></div>${revisa(D.listos)}
      <div class="pide"><div class="fila"><button class="boton" data-de="${c.casa}" data-a="L">Bajar al lobby</button><button class="boton" data-de="${c.casa}" data-a="${c.auto}">Bajar a mi auto</button><button class="boton quieto" data-de="L" data-a="${c.casa}">Subir a casa</button></div>${prueba()}</div>
      ${D.mudanzas.map((m) => `<a class="toca${faltan(m.dia) < 2 ? ' ya' : ''}" href="#mudanza"><small>Tu mudanza</small><b>${m.estado === 'curso' ? 'Va en curso' : faltan(m.dia) < 0 ? 'Escoge otro día' : faltan(m.dia) < 1 ? 'Es hoy' : faltan(m.dia) < 2 ? 'Es mañana' : `Es en ${faltan(m.dia)} días`}</b><span>${dia(m.dia)}, ${tramo(m.hora)}</span></a>`).join('')}
      <a class="toca" href="#ayuda"><small>¿Se descompuso algo?</small><b>Pide ayuda</b><span>Dos toques, y te avisamos cuando quede</span></a>
      ${p ? `<a class="toca${faltan(p.dia) < 2 ? ' ya' : ''}" href="#rooftop"><small>Tu rooftop</small><b>${faltan(p.dia) < 1 ? 'Te toca hoy' : faltan(p.dia) < 2 ? 'Te toca mañana' : `Te toca en ${faltan(p.dia)} días`}</b><span>${dia(p.dia)}. ${p.terraza}</span></a>${D.rooftop ? `<div class="fila" style="margin-top:14px"><button class="boton" data-de="${c.casa}" data-a="RT">Subir al rooftop</button></div>` : ''}` : ''}
      ${D.apartados.length ? `<h2>Lo que apartaste</h2>${renglones(D.apartados.slice(0, 4))}${D.apartados.length > 4 ? `<p class="nota">Y ${D.apartados.length - 4} más. Cada uno está en su página.</p>` : ''}` : ''}
      <h2>Aparta con un toque</h2><div class="lista"><a href="#gimnasio"><span><b>Gimnasio</b>Tus próximos 15 días</span></a><a href="#oficina"><span><b>Oficina</b>Work space y tres salas de juntas</span></a><a href="#cine"><span><b>Cine</b>La sala completa, para ti</span></a></div>
      <h2>Tu departamento</h2><div class="lista"><a href="#visitas"><span><b>Dar un código</b>${D.ultima ? `Última visita: ${esc(D.ultima.nombre)}, ${cuando(D.ultima.cuando)}` : 'Para visitas y entregas'}</span></a><a href="#consumos"><span><b>Consumos</b>Tu luz, tu agua y tu internet, mes por mes</span></a><a href="#contrato"><span><b>Mi contrato</b>Tu siguiente cobro y hasta cuándo te quedas</span></a><a href="#mudanza"><span><b>Mudanza</b>Qué día llegas o qué día te vas</span></a></div>`;
    alRevisar(V, { api, haz, avisa }, () => VER.inicio(mio));
    quitables(() => VER.inicio(mio));
    V.querySelectorAll('[data-de]').forEach((b) => { b.onclick = () => haz(b, () => pide1(b.dataset.de, b.dataset.a)); }); if (D.viaje && !viaje) sigue(D.viaje); else pintaViaje();
  },
  async elevador(mio) {
    const r = await api('elevador'); if (mio !== sesion) return; const c = D.lugares, l = [[c.casa, 'Mi departamento'], ['L', 'Lobby'], [c.auto, 'Mi auto'], ['A', 'Amenidades'], ['PQ', 'Parque'], ...(r.rooftop ? [['RT', 'Rooftop']] : [])];
    const adentro = [1, 2].find((n) => n === +new URLSearchParams(location.search).get('elevador')) || 0; let de = adentro ? 'L' : c.casa, hasta = adentro ? c.casa : 'L';           // la etiqueta de la cabina abre la app con ?elevador=1
    V.innerHTML = `<h1>Elevador</h1><p class="bajo">Pídelo antes de salir. Suena 10 segundos antes de llegar y otra vez cuando abre.</p><div id="viaje"></div><div class="pide">${adentro ? `<p class="caja" style="margin-bottom:24px;padding:18px 22px">Estás en el elevador ${adentro}.</p>` : ''}<fieldset${adentro ? ' hidden' : ''}><legend>¿Dónde estás?</legend><div class="chips dobla" id="de"></div></fieldset><fieldset><legend>¿A dónde vas?</legend><div class="chips dobla" id="a"></div></fieldset><button class="boton" id="pedir" style="width:100%">${adentro ? 'Vamos' : 'Pedir elevador'}</button>${prueba()}</div>
      <h2>Al subirte</h2><ul class="lista"><li><span><b>Ya sabe a dónde vas</b>Lo pediste desde aquí, así que no marcas nada.</span></li><li><span><b>¿Vienes llegando?</b>Acerca tu celular a la placa del teclado y toca «Vamos».</span></li><li><span><b>¿Sin pila?</b>Marca tu código de siempre.</span></li></ul>`;
    const pon = () => { for (const [q, v, no] of [['#de', de, null], ['#a', hasta, de]]) $(q).innerHTML = l.filter((x) => x[0] !== no).map(([k, n]) => `<button type="button" data-k="${k}" aria-pressed="${k === v}">${n}</button>`).join(''); };
    $('#de').onclick = (e) => { const k = e.target.dataset.k; if (!k) return; if (k === hasta) hasta = k === c.casa ? 'L' : c.casa; de = k; pon(); }; $('#a').onclick = (e) => { const k = e.target.dataset.k; if (k) { hasta = k; pon(); } };
    pon(); $('#pedir').onclick = (e) => haz(e.currentTarget, () => pide1(de, hasta, adentro)); if (r.viaje && !viaje) sigue(r.viaje); else pintaViaje();
  },
  visitas: (mio) => pintaVisitas(V, { D, api, haz, avisa, comparte, vence, cuando, suma, campo, sigo: () => mio === sesion }),
  ayuda: (mio) => pintaAyuda(V, { D, api, haz, avisa, cuando, sigo: () => mio === sesion, avisos: (e) => pintaAvisos(e, 'Cuando vayamos a verlo y cuando quede.', false) }),
  mudanza: (mio) => pintaMudanza(V, { D, api, haz, avisa, fecha, suma, sigo: () => mio === sesion }),
  async consumos(mio) { const d = await api('consumos'); if (mio === sesion) pintaConsumos(V, d); },
  gimnasio: (mio) => aparta(mio, 'gimnasio'), oficina: (mio) => aparta(mio, 'oficina'), cine: (mio) => aparta(mio, 'cine'),
  async rooftop(mio) {
    const r = await api('rooftop'); if (mio !== sesion) return; const p = r.turnos.find((t) => t.estado === 'tuyo' && !t.cedido), otros = r.turnos.filter((t) => t !== p), quien = (t) => ({ dia: t.dia, de: t.de }), termina = D.turno.abre + D.turno.horas - 24, n = p && faltan(p.dia);
    V.innerHTML = `<h1>Rooftop</h1><p class="bajo">Cada 11 días te toca una terraza, solo para ti, ${D.turno.horas} horas. No tienes que apartarla.</p>
      ${p ? `<article class="turno"><img src="/fotos/${p.alberca ? 'alberca' : 'terraza-atardecer'}-800.webp" alt=""><div><p class="falta">${n < 1 ? 'Te toca hoy' : n < 2 ? 'Te toca mañana' : `Te toca en ${n} días`}</p><h2>${dia(p.dia)}</h2><p>De ${hora(D.turno.abre)} a ${hora(termina)} del día siguiente.</p>${mapa(p.t)}${p.alberca ? `<div class="cuenta"><button type="button" data-g="-1" aria-label="Un grado menos"${p.grados <= D.grados.min ? ' disabled' : ''}>−</button><output>${p.grados} °C</output><button type="button" data-g="1" aria-label="Un grado más"${p.grados >= D.grados.max ? ' disabled' : ''}>+</button></div><p>Así va a estar el agua cuando llegues.</p>` : ''}<div class="fila" style="margin-top:22px">${D.rooftop ? `<button class="boton" type="button" id="sube">Subir al rooftop</button>` : ''}<button class="boton${D.rooftop ? ' quieto' : ''}" type="button" id="invita">Código para invitados</button><button class="boton quieto" type="button" data-suelta='${JSON.stringify(quien(p))}'>No voy a ir</button></div></div></article><div id="creado"></div>` : ''}
      <h2>Que te avise</h2><div class="caja" id="avisos"></div>
      <h2>Los que siguen</h2><p class="nota" style="margin:-6px 0 14px">Siempre son 11 días, caiga en el día que caiga. Cada vuelta te toca otra terraza: tres con alberca y luego la del atardecer.</p><ul class="lista">${otros.map((t) => `<li><span><b>${dia(t.dia)}</b>${t.terraza}</span>${t.cedido ? '<span>Lo tomó un vecino</span>' : `<button class="liga" style="margin:0;min-height:44px" type="button" data-${t.estado === 'libre' ? 'recupera' : 'suelta'}='${JSON.stringify(quien(t))}'>${t.estado === 'libre' ? 'Sí voy a ir' : 'No voy a ir'}</button>`}</li>`).join('')}</ul>
      <h2>Turnos libres</h2>${r.libres.length ? `<ul class="lista">${r.libres.map((t) => `<li><span><b>${dia(t.dia)}</b>${t.terraza}</span><button class="boton quieto" style="min-height:48px" type="button" data-toma='${JSON.stringify(quien(t))}'>Tomar</button></li>`).join('')}</ul>` : '<p class="nota">Cuando un vecino no puede ir a su turno, aparece aquí y lo puedes tomar. El tuyo no se mueve.</p>'}`;
    pintaAvisos($('#avisos')); if ($('#sube')) $('#sube').onclick = (e) => haz(e.currentTarget, async () => { await pide1(D.lugares.casa, 'RT'); location.hash = '#elevador'; });
    const accion = (q, k, dice) => V.querySelectorAll(`[data-${q}]`).forEach((b) => { b.onclick = () => haz(b, async () => { await api('rooftop', { accion: k, ...JSON.parse(b.dataset[q]) }); await VER.rooftop(mio); avisa(dice); }); });
    accion('suelta', 'soltar', 'Listo. Un vecino lo puede tomar.'); accion('recupera', 'recuperar', 'Listo. Es tuyo otra vez.'); accion('toma', 'tomar', 'Listo. Ese turno es tuyo.');
    V.querySelectorAll('[data-g]').forEach((b) => { b.onclick = () => haz(b, async () => { await api('rooftop', { accion: 'grados', ...quien(p), grados: p.grados + +b.dataset.g }); await VER.rooftop(mio); }); });
    if ($('#invita')) $('#invita').onclick = (e) => haz(e.currentTarget, async () => { const n = (await api('codigo', { tipo: 'rooftop', nombre: 'Invitados al rooftop', dia: p.dia })).codigo; $('#creado').innerHTML = `<div class="caja nuevo" style="margin-top:16px"><p class="codigo-g seis">${cifra(n.codigo)}</p><p class="nota">Los lleva directo al rooftop. ${vence(n)}</p><div class="fila"><button class="boton" type="button">Compartir</button></div></div>`; $('#creado button').onclick = () => comparte(n); });
  },
};

try {
  D = await api('mia');
  const abre = (k) => { vista = k; const mio = ++sesion; V.setAttribute('aria-busy', 'true'); termina().catch(() => {}).then(() => mio === sesion && VER[k](mio)).catch((e) => { if (e.estado === 401) return location.reload(); if (mio === sesion) V.innerHTML = `<h1>No pudimos abrir esta parte</h1><p class="bajo">${esc(e.message)}</p>`; }).finally(() => V.removeAttribute('aria-busy')); };
  if (new URLSearchParams(location.search).has('elevador') && !location.hash) history.replaceState(null, '', location.pathname + location.search + '#elevador');
  menu({ yo: D.yo, ver: abre, grupos: [{ l: [['inicio', 'Inicio', 'propuesta'], ['elevador', 'Elevador', 'elevador'], ['ayuda', 'Ayuda', 'ayuda'], ['visitas', 'Visitas', 'accesos'], ['rooftop', 'Rooftop', 'amenidades'], ['gimnasio', 'Gimnasio', 'gimnasio'], ['oficina', 'Oficina', 'oficina'], ['cine', 'Cine', 'cine'], ['consumos', 'Consumos', 'consumos'], ['contrato', 'Mi contrato', 'meses'], ['mudanza', 'Mudanza', 'mudanza']] }, ...(D.yo.admin ? [{ t: 'Administrador', l: [['equipo', 'Tablero del personal', 'lista', { href: '/equipo' }], ['cabina', 'Teclado del elevador', 'teclado', { href: '/cabina' }], ['tablero', 'Tablero', 'tablero', { href: '/admin' }]] }] : [])] });
  alTocar('/app');
  // Si este equipo ya recibe avisos, se queda a nombre de quien entró
  suscrito().then((s) => s && api('avisos', { ...s.toJSON(), callado: true })).catch(() => {});
  // Al volver a la app se pregunta otra vez por el viaje: el teléfono pudo dormirse
  document.addEventListener('visibilitychange', async () => { if (!document.hidden && viaje) try { sigue((await api('elevador')).viaje); } catch {} });
} catch (e) { if (e.estado === 401 || e.estado === 403) location.reload(); else V.innerHTML = `<h1>No pudimos abrir tu departamento</h1><p class="bajo">${esc(e.message)}</p>`; }
