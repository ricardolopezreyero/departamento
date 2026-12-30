// ─────────────────────────────────────────────────────────────────────────────
//  APP DEL RESIDENTE · elevador, visitas, rooftop, gimnasio, oficina, cine, consumos y contrato
// ─────────────────────────────────────────────────────────────────────────────
import { pide, esc } from '/forma.js';
import { menu } from '/menu.js';
import { ciclo, enCual, conIva, antes } from '/app/ciclos.js';
import { LUGARES, DIAS, MAX_PERSONAS } from '/app/lugares.js';
import { pinta as pintaConsumos } from '/app/consumos.js';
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

// ── Lo que se aparta por hora ────────────────────────────────────────────────
const faltan = (d) => Math.round((Date.parse(d) - Date.parse(D.hoy.dia)) / 864e5);
const cuantos = (x) => (LUGARES.find((l) => l.id === x.lugar)?.juntos ? (x.personas === 1 ? ', solo tú' : `, van ${x.personas}`) : '');
const renglones = (l) => `<ul class="lista apartados">${l.map((x) => `<li><span><b>${dia(x.dia)}, ${hora(x.hora)}</b>${x.nombre}${cuantos(x)}<br>Registrado ${cuando(x.creado)}</span><button class="liga" type="button" data-fuera="${x.id}">Quitar</button></li>`).join('')}</ul>`;
const quitables = (otra) => V.querySelectorAll('[data-fuera]').forEach((b) => { b.onclick = () => haz(b, async () => { await api('apartar/quitar', { id: b.dataset.fuera }); await otra(); avisa('Listo, ya lo quitamos.'); }); });
// Un toque aparta y otro toque quita. Lo último que escogió cada quien se queda puesto: el lugar y cuántos van
const queda = (k, v) => { try { if (v === undefined) return localStorage['di_' + k]; localStorage['di_' + k] = v; } catch {} };
const DICE = {
  gimnasio: ['Gimnasio', 'Abierto las 24 horas. Toca una hora y queda apartada. Tus vecinos ven cuántos van, nunca quién.'],
  oficina: ['Oficina', 'Toca una hora y queda apartada. El work space se comparte; la sala de juntas es solo tuya.'],
  cine: ['Cine', 'Toca una hora y la sala es solo tuya. Si la película es larga, toca dos o tres.'],
};
async function aparta(mio, grupo, d = D.hoy.dia) {
  const suyos = LUGARES.filter((x) => x.grupo === grupo), l = suyos.find((x) => x.id === queda(grupo)) || suyos[0], g = await api(`apartar?lugar=${l.id}&dia=${d}`); if (mio !== sesion) return;
  let n = l.juntos ? Math.min(MAX_PERSONAS, Math.max(1, +queda('van') || 1)) : 1; const otra = () => aparta(mio, grupo, d), lista = g.mios.filter((x) => suyos.some((y) => y.id === x.lugar));
  V.innerHTML = `<h1>${DICE[grupo][0]}</h1><p class="bajo">${DICE[grupo][1]}</p>
    ${suyos.length > 1 ? `<div class="chips dobla" id="lugares">${suyos.map((x) => `<button type="button" data-l="${x.id}" aria-pressed="${x === l}">${x.nombre}</button>`).join('')}</div>` : ''}
    <div class="chips" id="dias">${Array.from({ length: DIAS }, (_, i) => suma(D.hoy.dia, i)).map((x, i) => `<button type="button" data-d="${x}" aria-pressed="${x === d}">${i === 0 ? 'Hoy' : i === 1 ? 'Mañana' : fecha(x, { weekday: 'short', day: 'numeric' })}</button>`).join('')}</div>
    ${l.juntos ? '<div class="van"><span>¿Cuántos van?</span><div class="cuenta"></div></div>' : `<p class="nota" style="margin:10px 0 18px">Caben ${l.cupo} personas.</p>`}
    <div class="horas">${g.horas.filter((x) => !x.paso).map((x) => `<button type="button" data-h="${x.hora}" aria-pressed="${!!x.mias}"${x.lleno && !x.mias ? ' disabled' : ''}>${hora(x.hora)}<small>${x.mias ? (l.juntos && x.mias > 1 ? `Van ${x.mias} tuyos` : 'Es tuya') : x.lleno ? (l.juntos ? 'Lleno' : 'Ocupada') : l.juntos && x.van ? `Van ${x.van} de ${l.cupo}` : 'Libre'}</small></button>`).join('')}</div>
    <h2>Lo que apartaste</h2>${lista.length ? renglones(lista) : '<p class="nota">Aquí queda el registro de cada hora que apartes.</p>'}
    ${lista.length ? `<div class="fila pide" style="margin-top:18px"><button class="boton quieto" type="button" id="baja">Pedir elevador a amenidades</button></div>` : ''}
    ${l.juntos ? grafica(g, l, d) : ''}`;
  const pon = () => { const c = $('.van .cuenta'); if (!c) return; c.innerHTML = `<button type="button" data-n="-1" aria-label="Una persona menos"${n <= 1 ? ' disabled' : ''}>−</button><output>${n === 1 ? 'Solo yo' : `Somos ${n}`}</output><button type="button" data-n="1" aria-label="Una persona más"${n >= MAX_PERSONAS ? ' disabled' : ''}>+</button>`; c.querySelectorAll('button').forEach((b) => { b.onclick = () => { n += +b.dataset.n; queda('van', n); pon(); }; }); };
  pon(); quitables(otra);
  if ($('#lugares')) $('#lugares').onclick = (e) => { const x = e.target.dataset.l; if (x) { queda(grupo, x); otra().catch(falla); } };
  $('#dias').onclick = (e) => { const x = e.target.dataset.d; if (x) aparta(mio, grupo, x).catch(falla); };
  if ($('#baja')) $('#baja').onclick = (e) => haz(e.currentTarget, async () => { await pide1(D.lugares.casa, 'A'); location.hash = '#elevador'; });
  $('.horas').onclick = (e) => { const b = e.target.closest('[data-h]'); if (!b) return; const h = +b.dataset.h, ya = g.mios.find((x) => x.lugar === l.id && x.dia === d && x.hora === h);
    haz(b, async () => { try { if (ya) await api('apartar/quitar', { id: ya.id }); else await api('apartar', { lugar: l.id, dia: d, hora: h, personas: n }); } catch (x) { if (x.estado !== 409 && x.estado !== 404) throw x; await otra(); return avisa(x.message); }        // alguien se adelantó: se ve cómo quedó
      const y = scrollY; await otra(); scrollTo(0, y); $(`[data-h="${h}"]`)?.focus({ preventScroll: true }); avisa(ya ? 'Listo, ya lo quitamos.' : `Quedó apartado: ${l.nombre}, ${dia(d)} a las ${hora(h)}`); }); };
}
function grafica(g, l, d) {
  const vivas = g.horas.filter((x) => !x.paso), pico = Math.max(...g.horas.map((x) => x.van)); if (!pico) return '';
  const hp = g.horas.find((x) => x.van === pico), W = Math.max(280, Math.min(780, V.clientWidth - 2 * parseFloat(getComputedStyle(V).paddingLeft))), H = 210, hueco = W < 500 ? 3 : 8, base = 172, px = W / 24, alto = (v) => v / l.cupo * 140;
  const libre = vivas.filter((x) => x.hora >= 6 && x.hora <= 22).sort((x, y) => x.van - y.van)[0], x0 = (h) => h * px + hueco / 2, barra = (h, y, v, col, tapa) => { const t = alto(v), x = x0(h), w = px - hueco, r = tapa ? Math.min(4, t) : 0; return v ? `<path fill="${col}" d="M${x} ${y}v${-(t - r)}q0 ${-r} ${r} ${-r}h${w - 2 * r}q${r} 0 ${r} ${r}v${t - r}z"/>` : ''; };
  return `<h2>Lo más lleno: ${hora(hp.hora)}</h2>${libre ? `<p class="nota" style="margin:-6px 0 18px">Lo más tranquilo: ${hora(libre.hora)}, ${libre.van ? `van ${libre.van}` : 'no va nadie'}.</p>` : ''}
      <div class="leyenda"><span><i style="background:#3987e5"></i>Los demás</span><span><i style="background:#d9801a"></i>Tú</span><span>Caben ${l.cupo}</span></div>
      <svg class="graf" viewBox="0 0 ${W} ${H}" role="img" aria-label="Personas por hora, ${dia(d)}. ${g.horas.filter((x) => x.van).map((x) => `${hora(x.hora)}: ${x.van}`).join(', ')}"><line x1="0" x2="${W}" y1="${base - alto(l.cupo)}" y2="${base - alto(l.cupo)}" stroke="#4b5160" stroke-dasharray="3 5"/><line x1="0" x2="${W}" y1="${base}" y2="${base}" stroke="#4b5160"/>
        ${g.horas.map((x) => { const o = x.van - x.mias, y2 = base - (o ? alto(o) + 2 : 0); return `<g opacity="${x.paso ? 0.35 : 1}"><title>${hora(x.hora)}: van ${x.van} de ${l.cupo}</title><rect x="${x.hora * px}" y="20" width="${px}" height="${base - 20}" fill="transparent"/>${barra(x.hora, base, o, '#3987e5', !x.mias)}${barra(x.hora, y2, x.mias, '#d9801a', true)}</g>`; }).join('')}
        <text class="pico" x="${x0(hp.hora) + (px - hueco) / 2}" y="${base - alto(pico) - 9}" text-anchor="middle">${pico}</text>${[0, 6, 12, 18].map((h) => `<text x="${h * px + 2}" y="${H - 14}">${hora(h)}</text>`).join('')}</svg>`;
}

// ── Que avise ────────────────────────────────────────────────────────────────
// Las cuatro terrazas vistas desde arriba, con la suya encendida. A y B van del lado del amanecer; C y D, del atardecer
const mapa = (t) => `<div class="terrazas" role="img" aria-label="Te toca la ${['terraza A', 'terraza B', 'terraza C', 'terraza del atardecer'][t]}">${['Terraza A', 'Terraza B', 'Terraza C', 'Atardecer'].map((n, i) => `<span class="${i === t ? 'tuya' : ''}"><b>${n}</b>${i < 3 ? 'Con alberca' : 'Sin alberca'}</span>`).join('')}</div>`;
const APPLE = /iPhone|iPad|Macintosh/.test(navigator.userAgent), IPHONE = /iPhone|iPad/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const bytes = (t) => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const puede = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const suscrito = async () => (puede() ? (await navigator.serviceWorker.getRegistration('/app/'))?.pushManager.getSubscription() : null);
const activo = async (r) => { if (r.active) return r; const w = r.installing || r.waiting; await new Promise((si) => { w.onstatechange = () => w.state === 'activated' && si(); }); return r; };
async function pintaAvisos() {
  const e = $('#avisos'), s = await suscrito().catch(() => null); if (!e?.isConnected) return; const no = puede() && Notification.permission === 'denied';
  e.innerHTML = `<p>${s ? '<b>Este equipo ya te avisa.</b> La tarde anterior y la mañana de tu día.' : no ? 'Los avisos de esta app están apagados en este equipo. Préndelos en los ajustes de tu navegador.' : puede() ? 'Te avisamos la tarde anterior y la mañana de tu día, aunque la app esté cerrada.' : IPHONE ? 'Para que tu iPhone te avise, toca Compartir y luego «Agregar a inicio». Abre la app desde ahí y vuelve a esta parte.' : 'Este navegador no recibe avisos. Pon tus turnos en tu calendario.'}</p>
    <div class="fila">${s ? '<button class="boton quieto" type="button" data-a="no">Ya no me avises aquí</button>' : puede() && !no ? '<button class="boton" type="button" data-a="si">Avísame</button>' : ''}<button class="boton quieto" type="button" data-a="cal">Ponerlo en mi calendario</button></div>`;
  const b = (k) => $(`[data-a="${k}"]`, e);
  if (b('si')) b('si').onclick = (x) => haz(x.currentTarget, async () => {
    if (await Notification.requestPermission() !== 'granted') return pintaAvisos();
    const { llave } = await api('avisos'), r = await activo(await navigator.serviceWorker.register('/app/sw.js')), n = await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(llave) }).catch(() => { throw new Error('Este navegador no pudo activar los avisos. Pon tus turnos en tu calendario.'); });
    await api('avisos', { ...n.toJSON(), callado: true }); await pintaAvisos(); avisa('Listo. En unos segundos te llega el primero.'); api('avisos', n.toJSON()).catch(() => {});      // el primero tarda: no se le hace esperar
  });
  if (b('no')) b('no').onclick = (x) => haz(x.currentTarget, async () => { await api('avisos/quitar', { endpoint: s.endpoint }); await s.unsubscribe(); await pintaAvisos(); avisa('Listo. Ya no te avisamos aquí.'); });
  b('cal').onclick = (x) => haz(x.currentTarget, async () => { const { ruta } = await api('calendario', {}), w = `webcal://${location.host}${ruta}`; location.href = APPLE ? w : 'https://calendar.google.com/calendar/r?cid=' + encodeURIComponent(w); });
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
      ${p ? `<a class="toca${faltan(p.dia) < 2 ? ' ya' : ''}" href="#rooftop"><small>Tu rooftop</small><b>${faltan(p.dia) < 1 ? 'Te toca hoy' : faltan(p.dia) < 2 ? 'Te toca mañana' : `Te toca en ${faltan(p.dia)} días`}</b><span>${dia(p.dia)}. ${p.terraza}</span></a>${D.rooftop ? `<div class="fila" style="margin-top:14px"><button class="boton" data-de="${c.casa}" data-a="RT">Subir al rooftop</button></div>` : ''}` : ''}
      ${D.apartados.length ? `<h2>Lo que apartaste</h2>${renglones(D.apartados)}` : ''}
      <h2>Aparta con un toque</h2><div class="lista"><a href="#gimnasio"><span><b>Gimnasio</b>Mira a qué hora hay lugar</span></a><a href="#oficina"><span><b>Oficina</b>Work space y tres salas de juntas</span></a><a href="#cine"><span><b>Cine</b>La sala completa, para ti</span></a></div>
      <h2>Tu departamento</h2><div class="lista"><a href="#visitas"><span><b>Dar un código</b>${D.ultima ? `Última visita: ${esc(D.ultima.nombre)}, ${cuando(D.ultima.cuando)}` : 'Para visitas y entregas'}</span></a><a href="#consumos"><span><b>Consumos</b>Tu luz, tu agua y tu internet, mes por mes</span></a><a href="#contrato"><span><b>Mi contrato</b>Tu siguiente cobro y hasta cuándo te quedas</span></a></div>`;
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
  async consumos(mio) { const d = await api('consumos'); if (mio === sesion) pintaConsumos(V, d); },
  gimnasio: (mio) => aparta(mio, 'gimnasio'), oficina: (mio) => aparta(mio, 'oficina'), cine: (mio) => aparta(mio, 'cine'),
  async rooftop(mio) {
    const r = await api('rooftop'); if (mio !== sesion) return; const p = r.turnos.find((t) => t.estado === 'tuyo' && !t.cedido), otros = r.turnos.filter((t) => t !== p), quien = (t) => ({ dia: t.dia, de: t.de }), termina = D.turno.abre + D.turno.horas - 24, n = p && faltan(p.dia);
    V.innerHTML = `<h1>Rooftop</h1><p class="bajo">Cada 11 días te toca una terraza, solo para ti, ${D.turno.horas} horas. No tienes que apartarla.</p>
      ${p ? `<article class="turno"><img src="/fotos/${p.alberca ? 'alberca' : 'terraza-atardecer'}-800.webp" alt=""><div><p class="falta">${n < 1 ? 'Te toca hoy' : n < 2 ? 'Te toca mañana' : `Te toca en ${n} días`}</p><h2>${dia(p.dia)}</h2><p>De ${hora(D.turno.abre)} a ${hora(termina)} del día siguiente.</p>${mapa(p.t)}${p.alberca ? `<div class="cuenta"><button type="button" data-g="-1" aria-label="Un grado menos"${p.grados <= D.grados.min ? ' disabled' : ''}>−</button><output>${p.grados} °C</output><button type="button" data-g="1" aria-label="Un grado más"${p.grados >= D.grados.max ? ' disabled' : ''}>+</button></div><p>Así va a estar el agua cuando llegues.</p>` : ''}<div class="fila" style="margin-top:22px">${D.rooftop ? `<button class="boton" type="button" id="sube">Subir al rooftop</button>` : ''}<button class="boton${D.rooftop ? ' quieto' : ''}" type="button" id="invita">Código para invitados</button><button class="boton quieto" type="button" data-suelta='${JSON.stringify(quien(p))}'>No voy a ir</button></div></div></article><div id="creado"></div>` : ''}
      <h2>Que te avise</h2><div class="caja" id="avisos"></div>
      <h2>Los que siguen</h2><p class="nota" style="margin:-6px 0 14px">Siempre son 11 días, caiga en el día que caiga. Cada vuelta te toca otra terraza: tres con alberca y luego la del atardecer.</p><ul class="lista">${otros.map((t) => `<li><span><b>${dia(t.dia)}</b>${t.terraza}</span>${t.cedido ? '<span>Lo tomó un vecino</span>' : `<button class="liga" style="margin:0;min-height:44px" type="button" data-${t.estado === 'libre' ? 'recupera' : 'suelta'}='${JSON.stringify(quien(t))}'>${t.estado === 'libre' ? 'Sí voy a ir' : 'No voy a ir'}</button>`}</li>`).join('')}</ul>
      <h2>Turnos libres</h2>${r.libres.length ? `<ul class="lista">${r.libres.map((t) => `<li><span><b>${dia(t.dia)}</b>${t.terraza}</span><button class="boton quieto" style="min-height:48px" type="button" data-toma='${JSON.stringify(quien(t))}'>Tomar</button></li>`).join('')}</ul>` : '<p class="nota">Cuando un vecino no puede ir a su turno, aparece aquí y lo puedes tomar. El tuyo no se mueve.</p>'}`;
    pintaAvisos(); if ($('#sube')) $('#sube').onclick = (e) => haz(e.currentTarget, async () => { await pide1(D.lugares.casa, 'RT'); location.hash = '#elevador'; });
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
  menu({ yo: D.yo, ver: abre, grupos: [{ l: [['inicio', 'Inicio', 'propuesta'], ['elevador', 'Elevador', 'elevador'], ['visitas', 'Visitas', 'accesos'], ['rooftop', 'Rooftop', 'amenidades'], ['gimnasio', 'Gimnasio', 'gimnasio'], ['oficina', 'Oficina', 'oficina'], ['cine', 'Cine', 'cine'], ['consumos', 'Consumos', 'consumos'], ['contrato', 'Mi contrato', 'meses']] }, ...(D.yo.admin ? [{ t: 'Administrador', l: [['cabina', 'Teclado del elevador', 'teclado', { href: '/cabina' }], ['tablero', 'Tablero', 'tablero', { href: '/admin' }]] }] : [])] });
  // Si este equipo ya recibe avisos, se queda a nombre de quien entró
  suscrito().then((s) => s && api('avisos', { ...s.toJSON(), callado: true })).catch(() => {});
  // Al volver a la app se pregunta otra vez por el viaje: el teléfono pudo dormirse
  document.addEventListener('visibilitychange', async () => { if (!document.hidden && viaje) try { sigue((await api('elevador')).viaje); } catch {} });
} catch (e) { if (e.estado === 401 || e.estado === 403) location.reload(); else V.innerHTML = `<h1>No pudimos abrir tu departamento</h1><p class="bajo">${esc(e.message)}</p>`; }
