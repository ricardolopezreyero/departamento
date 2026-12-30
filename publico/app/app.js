// ─────────────────────────────────────────────────────────────────────────────
//  APP DEL RESIDENTE · elevador, visitas, gimnasio, rooftop y contrato
// ─────────────────────────────────────────────────────────────────────────────
import { pide, esc } from '/forma.js';
import { menu } from '/menu.js';
import { ciclo, enCual, conIva, antes } from '/app/ciclos.js';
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
  if (v.otro) avisa(`Tu elevador está en mantenimiento. Va el ${v.carro}: sal por el lobby de enfrente.`);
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
const prueba = () => (D.real ? '' : '<p class="nota prueba">Modo de prueba: todavía no hay un elevador conectado. El tiempo se calcula con la velocidad que va a tener.</p>') + D.fuera.map((n) => `<p class="nota">El elevador ${n} está en mantenimiento.</p>`).join('');

// ── Compartir un código ──────────────────────────────────────────────────────
const vence = (c) => (c.tipo === 'casa' ? 'Sirve siempre.' : c.tipo === 'entrega' ? `Sirve una vez, hasta las ${cuando(c.hasta).split(', ')[1]}` : c.tipo === 'rooftop' ? `Sirve ${el(local(c.desde)[0])}, desde las ${hora(D.turno.abre)}` : `Sirve ${el(local(c.desde)[0])}, todo el día.`);
async function comparte(c) {
  const text = `Tu código para el elevador${D.edificio ? ` de ${D.edificio}` : ''} es ${c.codigo}. ${vence(c)} ${c.tipo === 'rooftop' ? 'Entra a cualquier elevador' : `Entra al elevador ${D.carro || 1}`} y márcalo en el teclado: te lleva directo.${c.tipo === 'entrega' ? ' Deja el paquete junto a la puerta. El elevador te espera y te regresa al lobby.' : ''}`;
  try { if (navigator.share) return await navigator.share({ text }); await navigator.clipboard.writeText(text); avisa('Copiado. Pégalo en un mensaje.'); } catch (e) { if (e.name !== 'AbortError') avisa(`El código es ${c.codigo}`); }
}
const campo = (n, t, o = '') => `<label><span>${t}</span><input class="campo" name="${n}" maxlength="40" autocomplete="off" required ${o}></label>`;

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
    V.innerHTML = `<h1>${D.yo.nombre ? 'Hola, ' + esc(D.yo.nombre.split(' ')[0]) : 'Hola'}</h1><p class="bajo">${D.edificio ? `${esc(D.edificio)}, departamento` : 'Departamento'} ${D.depto}${D.demo ? ', de muestra' : ''}</p><div id="viaje"></div>
      <div class="pide"><div class="fila"><button class="boton" data-de="${c.casa}" data-a="L">Bajar al lobby</button><button class="boton" data-de="${c.casa}" data-a="${c.auto}">Bajar a mi auto</button><button class="boton quieto" data-de="L" data-a="${c.casa}">Subir a casa</button></div>${prueba()}</div>
      <h2>Tu departamento</h2><div class="lista"><a href="#visitas"><span><b>Dar un código</b>${D.ultima ? `Última visita: ${esc(D.ultima.nombre)}, ${cuando(D.ultima.cuando)}` : 'Para visitas y entregas'}</span></a><a href="#gimnasio"><span><b>Gimnasio</b>Mira a qué hora hay lugar</span></a><a href="#rooftop"><span><b>Rooftop</b>${p ? `Te toca ${el(p.dia)}` : 'Tus turnos'}</span></a><a href="#contrato"><span><b>Mi contrato</b>Tu siguiente cobro y hasta cuándo te quedas</span></a></div>`;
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
  async visitas(mio) {
    const [c, r] = await Promise.all([api('codigos'), api('visitas')]); if (mio !== sesion) return; let tipo = 'visita', d = D.hoy.dia; const TIPO = { casa: 'Con tu código', visita: 'Visita', entrega: 'Entrega', rooftop: 'Invitado al rooftop' };
    V.innerHTML = `<h1>Visitas</h1><p class="bajo">Tu visita marca 4 dígitos adentro del elevador y llega a tu lobby privado. La pantalla no le dice en qué piso está.</p>
      <h2>Crear un código</h2><form class="caja" id="nuevo"><div class="chips" id="tipo"></div><div class="campos"></div><button class="boton" style="width:100%;margin-top:20px">Crear código</button></form><div id="creado"></div>
      ${c.otros.length ? `<h2>Códigos activos</h2><ul class="lista">${c.otros.map((x) => `<li><span><b>${esc(x.nombre)}</b>${vence(x)}</span><span class="cod">${x.codigo}</span><div class="acc"><button class="liga" type="button" data-manda="${x.id}">Compartir</button><button class="liga" type="button" data-quita="${x.id}">Quitar</button></div></li>`).join('')}</ul>` : ''}
      <h2>El de siempre</h2><div class="caja"><p class="codigo-g">${c.casa.codigo}</p><p class="nota">Para ti y los de tu casa. No cambia hasta que tú quieras.</p><div class="fila"><button class="boton quieto" type="button" id="manda">Compartir</button><button class="boton quieto" type="button" id="cambia">Cambiar</button></div></div>
      <h2>Quién ha venido</h2>${r.visitas.length ? `<ul class="lista">${r.visitas.map((x) => `<li><span><b>${esc(x.nombre)}</b>${TIPO[x.tipo]}</span><span>${cuando(x.cuando)}</span></li>`).join('')}</ul><p class="nota">Solo lo ven los de tu departamento. Se borra a los 90 días.</p><button class="liga" type="button" id="borra">Borrar el registro ahora</button>` : '<p class="nota">Aquí queda cada código que se use, con su día y su hora.</p>'}`;
    const pon = () => {
      $('#tipo').innerHTML = [['visita', 'Viene alguien'], ['entrega', 'Me traen algo']].map(([k, n]) => `<button type="button" data-t="${k}" aria-pressed="${k === tipo}">${n}</button>`).join('');
      $('.campos').innerHTML = tipo === 'visita' ? campo('nombre', '¿Quién viene?', 'placeholder="Mamá"') + `<label><span>¿Qué día?</span><input class="campo" type="date" name="dia" required min="${D.hoy.dia}" max="${suma(D.hoy.dia, 60)}" value="${d}" style="color-scheme:dark"></label>` : campo('nombre', '¿Qué te traen?', 'placeholder="La cena"') + '<p class="nota" style="margin:0">Sirve una sola vez, durante una hora. El elevador espera 45 segundos a que dejen el paquete en tu lobby privado y se regresa solo.</p>';
    };
    pon(); $('#tipo').onclick = (e) => { if (e.target.dataset.t) { d = $('[name=dia]')?.value || d; tipo = e.target.dataset.t; pon(); } };
    $('#nuevo').onsubmit = (e) => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); haz($('#nuevo > .boton'), async () => {
      const n = (await api('codigo', { tipo, ...f })).codigo; await VER.visitas(mio); if (mio !== sesion) return; $('#creado').innerHTML = `<div class="caja nuevo" style="margin-top:16px"><p class="estado-t" style="font-size:22px">${esc(n.nombre)}</p><p class="codigo-g" style="margin-top:14px">${n.codigo}</p><p class="nota">${vence(n)}</p><div class="fila"><button class="boton" type="button">Compartir</button></div></div>`; $('#creado button').onclick = () => comparte(n); $('#creado').scrollIntoView({ block: 'center' }); }); };
    V.querySelectorAll('[data-manda]').forEach((b) => { b.onclick = () => comparte(c.otros.find((x) => x.id === b.dataset.manda)); }); V.querySelectorAll('[data-quita]').forEach((b) => { b.onclick = () => haz(b, async () => { await api('codigo/quitar', { id: b.dataset.quita }); await VER.visitas(mio); avisa('Ese código ya no abre.'); }); });
    $('#manda').onclick = () => comparte(c.casa); $('#cambia').onclick = (e) => { if (confirm('El código actual deja de servir para todos los que lo tienen. ¿Lo cambiamos?')) haz(e.currentTarget, async () => { await api('codigo/cambiar', {}); await VER.visitas(mio); avisa('Listo. Este es tu código nuevo.'); }); };
    if ($('#borra')) $('#borra').onclick = (e) => { if (confirm('Se borra todo el registro de visitas. No se puede deshacer. ¿Lo borramos?')) haz(e.currentTarget, async () => { await api('visitas/borrar', {}); await VER.visitas(mio); }); };
  },
  async gimnasio(mio, d = D.hoy.dia, elige = null, n = 1) {
    const g = await api('gimnasio?dia=' + d); if (mio !== sesion) return; const van = (h) => g.horas[h].van, vivas = g.horas.filter((x) => !x.paso), pico = Math.max(...g.horas.map((x) => x.van)), hp = g.horas.find((x) => x.van === pico), W = Math.max(280, Math.min(780, V.clientWidth - 2 * parseFloat(getComputedStyle(V).paddingLeft))), H = 210, hueco = W < 500 ? 3 : 8, base = 172, px = W / 24, alto = (v) => v / g.aforo * 140;
    const libre = vivas.filter((x) => x.hora >= 6 && x.hora <= 22).sort((x, y) => x.van - y.van)[0], x0 = (h) => h * px + hueco / 2, barra = (h, y, v, col, tapa) => { const t = alto(v), x = x0(h), w = px - hueco, r = tapa ? Math.min(4, t) : 0; return v ? `<path fill="${col}" d="M${x} ${y}v${-(t - r)}q0 ${-r} ${r} ${-r}h${w - 2 * r}q${r} 0 ${r} ${r}v${t - r}z"/>` : ''; };
    V.innerHTML = `<h1>Gimnasio</h1><p class="bajo">Está abierto las 24 horas. Di a qué hora vas y todos ven cuánta gente va a haber. Nadie ve quién.</p><div class="chips" id="dias">${Array.from({ length: 7 }, (_, i) => suma(D.hoy.dia, i)).map((x, i) => `<button type="button" data-d="${x}" aria-pressed="${x === d}">${i === 0 ? 'Hoy' : i === 1 ? 'Mañana' : fecha(x, { weekday: 'short', day: 'numeric' })}</button>`).join('')}</div>
      <h2 style="margin-top:24px">${pico ? `Lo más lleno: ${hora(hp.hora)}` : 'Todavía nadie aparta'}</h2>${pico && libre ? `<p class="nota" style="margin:-6px 0 18px">Lo más tranquilo: ${hora(libre.hora)}, ${libre.van ? `van ${libre.van}` : 'no va nadie'}.</p>` : ''}
      <div class="leyenda"><span><i style="background:#3987e5"></i>Los demás</span><span><i style="background:#d9801a"></i>Tú</span><span>Caben ${g.aforo}</span></div>
      <svg class="graf" viewBox="0 0 ${W} ${H}" role="img" aria-label="Personas por hora, ${dia(d)}. ${g.horas.filter((x) => x.van).map((x) => `${hora(x.hora)}: ${x.van}`).join(', ') || 'Nadie ha apartado'}"><line x1="0" x2="${W}" y1="${base - alto(g.aforo)}" y2="${base - alto(g.aforo)}" stroke="#4b5160" stroke-dasharray="3 5"/><line x1="0" x2="${W}" y1="${base}" y2="${base}" stroke="#4b5160"/>
        ${g.horas.map((x) => { const o = x.van - x.mias, y2 = base - (o ? alto(o) + 2 : 0); return `<g opacity="${x.paso ? 0.35 : 1}"><title>${hora(x.hora)}: van ${x.van} de ${g.aforo}</title><rect x="${x.hora * px}" y="20" width="${px}" height="${base - 20}" fill="transparent"/>${barra(x.hora, base, o, '#3987e5', !x.mias)}${barra(x.hora, y2, x.mias, '#d9801a', true)}</g>`; }).join('')}
        ${pico ? `<text class="pico" x="${x0(hp.hora) + (px - hueco) / 2}" y="${base - alto(pico) - 9}" text-anchor="middle">${pico}</text>` : ''}${[0, 6, 12, 18].map((h) => `<text x="${h * px + 2}" y="${H - 14}">${hora(h)}</text>`).join('')}</svg>
      <h2>¿A qué hora vas?</h2><div class="horas">${vivas.map((x) => `<button type="button" data-h="${x.hora}" aria-pressed="${x.hora === elige}" class="${x.mias ? 'mia' : ''}"${x.van >= g.aforo && !x.mias ? ' disabled' : ''}>${hora(x.hora)}<small>${x.mias ? 'Vas tú' : x.van >= g.aforo ? 'Lleno' : x.van ? `Van ${x.van}` : 'Libre'}</small></button>`).join('')}</div><div class="aparta" hidden></div>`;
    $('#dias').onclick = (e) => { const x = e.target.dataset.d; if (x) VER.gimnasio(mio, x).catch(falla); };
    const abajo = () => {
      const p = $('.aparta'); p.hidden = elige === null; if (elige === null) return; const mia = g.horas[elige].mias, caben = Math.min(4, g.aforo - van(elige) + mia); n = Math.min(n, Math.max(1, caben));
      p.innerHTML = mia ? `<button class="boton quieto" type="button" data-q>Ya no voy a las ${hora(elige)}</button>` : `<div class="cuenta"><button type="button" data-n="-1" aria-label="Una persona menos"${n <= 1 ? ' disabled' : ''}>−</button><output>${n === 1 ? 'Solo yo' : `Somos ${n}`}</output><button type="button" data-n="1" aria-label="Una persona más"${n >= caben ? ' disabled' : ''}>+</button></div><button class="boton" type="button" data-ok>Voy a las ${hora(elige)}</button>`;
      p.querySelectorAll('[data-n]').forEach((b) => { b.onclick = () => { n += +b.dataset.n; abajo(); }; }); const ok = $('[data-ok]', p), q = $('[data-q]', p);
      if (ok) ok.onclick = () => haz(ok, async () => { await api('gimnasio', { dia: d, hora: elige, personas: n }); await VER.gimnasio(mio, d); avisa(`Listo. Te esperamos a las ${hora(elige)}`); }); if (q) q.onclick = () => haz(q, async () => { await api('gimnasio', { dia: d, hora: elige, quitar: true }); await VER.gimnasio(mio, d); avisa('Quitamos tu lugar.'); });
    };
    $('.horas').onclick = (e) => { const b = e.target.closest('[data-h]'); if (!b) return; elige = +b.dataset.h; V.querySelectorAll('.horas button').forEach((x) => x.setAttribute('aria-pressed', x === b)); abajo(); }; abajo();
  },
  async rooftop(mio) {
    const r = await api('rooftop'); if (mio !== sesion) return; const p = r.turnos.find((t) => t.estado === 'tuyo' && !t.cedido), otros = r.turnos.filter((t) => t !== p), quien = (t) => ({ dia: t.dia, de: t.de }), termina = D.turno.abre + D.turno.horas - 24;
    V.innerHTML = `<h1>Rooftop</h1><p class="bajo">Cada 11 días una terraza es solo tuya, ${D.turno.horas} horas. Tres de cada cuatro turnos son con alberca.</p>
      ${p ? `<article class="turno"><img src="/fotos/${p.alberca ? 'alberca' : 'terraza-atardecer'}-800.webp" alt=""><div><h2>${dia(p.dia)}</h2><p>${p.terraza}. De ${hora(D.turno.abre)} a ${hora(termina)} del día siguiente.</p>${p.alberca ? `<div class="cuenta"><button type="button" data-g="-1" aria-label="Un grado menos"${p.grados <= D.grados.min ? ' disabled' : ''}>−</button><output>${p.grados} °C</output><button type="button" data-g="1" aria-label="Un grado más"${p.grados >= D.grados.max ? ' disabled' : ''}>+</button></div><p>Así va a estar el agua cuando llegues.</p>` : ''}<div class="fila" style="margin-top:22px"><button class="boton" type="button" id="invita">Código para invitados</button><button class="boton quieto" type="button" data-suelta='${JSON.stringify(quien(p))}'>No voy a ir</button></div></div></article><div id="creado"></div>` : ''}
      <h2>Los que siguen</h2><ul class="lista">${otros.map((t) => `<li><span><b>${dia(t.dia)}</b>${t.terraza}</span>${t.cedido ? '<span>Lo tomó un vecino</span>' : `<button class="liga" style="margin:0;min-height:44px" type="button" data-${t.estado === 'libre' ? 'recupera' : 'suelta'}='${JSON.stringify(quien(t))}'>${t.estado === 'libre' ? 'Sí voy a ir' : 'No voy a ir'}</button>`}</li>`).join('')}</ul>
      <h2>Turnos libres</h2>${r.libres.length ? `<ul class="lista">${r.libres.map((t) => `<li><span><b>${dia(t.dia)}</b>${t.terraza}</span><button class="boton quieto" style="min-height:48px" type="button" data-toma='${JSON.stringify(quien(t))}'>Tomar</button></li>`).join('')}</ul>` : '<p class="nota">Cuando un vecino no puede ir a su turno, aparece aquí y lo puedes tomar.</p>'}`;
    const accion = (q, k, dice) => V.querySelectorAll(`[data-${q}]`).forEach((b) => { b.onclick = () => haz(b, async () => { await api('rooftop', { accion: k, ...JSON.parse(b.dataset[q]) }); await VER.rooftop(mio); avisa(dice); }); });
    accion('suelta', 'soltar', 'Listo. Un vecino lo puede tomar.'); accion('recupera', 'recuperar', 'Listo. Es tuyo otra vez.'); accion('toma', 'tomar', 'Listo. Ese turno es tuyo.');
    V.querySelectorAll('[data-g]').forEach((b) => { b.onclick = () => haz(b, async () => { await api('rooftop', { accion: 'grados', ...quien(p), grados: p.grados + +b.dataset.g }); await VER.rooftop(mio); }); });
    if ($('#invita')) $('#invita').onclick = (e) => haz(e.currentTarget, async () => { const n = (await api('codigo', { tipo: 'rooftop', nombre: 'Invitados al rooftop', dia: p.dia })).codigo; $('#creado').innerHTML = `<div class="caja nuevo" style="margin-top:16px"><p class="codigo-g">${n.codigo}</p><p class="nota">Los lleva directo al rooftop. ${vence(n)}</p><div class="fila"><button class="boton" type="button">Compartir</button></div></div>`; $('#creado button').onclick = () => comparte(n); });
  },
};

try {
  D = await api('mia');
  const abre = (k) => { vista = k; const mio = ++sesion; V.setAttribute('aria-busy', 'true'); VER[k](mio).catch((e) => { if (e.estado === 401) return location.reload(); if (mio === sesion) V.innerHTML = `<h1>No pudimos abrir esta parte</h1><p class="bajo">${esc(e.message)}</p>`; }).finally(() => V.removeAttribute('aria-busy')); };
  if (new URLSearchParams(location.search).has('elevador') && !location.hash) history.replaceState(null, '', location.pathname + location.search + '#elevador');
  menu({ yo: D.yo, ver: abre, grupos: [{ l: [['inicio', 'Inicio', 'propuesta'], ['elevador', 'Elevador', 'elevador'], ['visitas', 'Visitas', 'accesos'], ['gimnasio', 'Gimnasio', 'gimnasio'], ['rooftop', 'Rooftop', 'amenidades'], ['contrato', 'Mi contrato', 'meses']] }, ...(D.yo.admin ? [{ t: 'Administrador', l: [['cabina', 'Teclado del elevador', 'teclado', { href: '/cabina' }], ['tablero', 'Tablero', 'tablero', { href: '/admin' }]] }] : [])] });
  // Al volver a la app se pregunta otra vez por el viaje: el teléfono pudo dormirse
  document.addEventListener('visibilitychange', async () => { if (!document.hidden && viaje) try { sigue((await api('elevador')).viaje); } catch {} });
} catch (e) { if (e.estado === 401 || e.estado === 403) location.reload(); else V.innerHTML = `<h1>No pudimos abrir tu departamento</h1><p class="bajo">${esc(e.message)}</p>`; }
