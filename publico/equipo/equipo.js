// ─────────────────────────────────────────────────────────────────────────────
//  EQUIPO · el tablero del personal: los tickets en seis cuadros, las mudanzas y los uniformes. Lo urgente siempre va arriba.
// ─────────────────────────────────────────────────────────────────────────────
import { menu } from '/menu.js';
import { esc, pide } from '/forma.js';
import { ESTADOS, NECESITA, PASOS, estadoDe, nivel, queDe, tramo } from '/ayuda-datos.js';
import { SIN, alTocar, negado, puede, suscribe, suscrito } from '/avisa.js';
import { pinta as pintaUniformes } from '/equipo/uniformes.js';
const V = document.querySelector('#vista'), $ = (s) => V.querySelector(s), api = (r, d) => pide('equipo/' + r, d);
const queda = (k, v) => { try { if (v === undefined) return localStorage['di_' + k]; localStorage['di_' + k] = v; } catch {} };
const fecha = (d, o = { weekday: 'long', day: 'numeric', month: 'long' }) => new Date(d + 'T12:00:00Z').toLocaleDateString('es-MX', { ...o, timeZone: 'UTC' }).replace(',', ''), Alta = (t) => t[0].toUpperCase() + t.slice(1);
const cuando = (i) => new Date(i).toLocaleString('es-MX', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'America/Monterrey' });
const hace = (i) => { const m = Math.max(0, Math.round((Date.now() - Date.parse(i)) / 60000)), h = Math.round(m / 60), d = Math.round(h / 24); return m < 2 ? 'ahora' : m < 60 ? `hace ${m} minutos` : h < 24 ? `hace ${h === 1 ? 'una hora' : h + ' horas'}` : `hace ${d === 1 ? 'un día' : d + ' días'}`; };
const avisa = (t) => { document.querySelector('.avisa')?.remove(); const p = document.createElement('p'); p.className = 'avisa'; p.role = 'status'; p.textContent = t; document.body.append(p); setTimeout(() => p.remove(), 4500); };
let D, vista = '', arrastra = null, ve = queda('cuadro') || 'nuevo', sesion = 0;
const trae = async () => { D = await api('tablero' + (queda('edificio') ? '?edificio=' + encodeURIComponent(queda('edificio')) : '')); };
const edificios = () => (D.edificios.length > 1 ? `<div class="filtros">${D.edificios.map((e) => `<button type="button" data-e="${esc(e.clave)}" aria-pressed="${e.clave === D.edificio}">${esc(e.nombre)}</button>`).join('')}</div>` : '');
const alEdificio = () => V.querySelectorAll('[data-e]').forEach((b) => { b.onclick = async () => { queda('edificio', b.dataset.e); await trae(); VER[vista](); }; });
const haz = async (b, f) => { if (b) b.disabled = true; try { await f(); } catch (e) { if (e.estado === 401 || e.estado === 403) return location.reload(); avisa(e.message); if (e.estado === 409) { await trae().catch(() => {}); VER[vista](); } } finally { if (b?.isConnected) b.disabled = false; } };

// ── Tickets ──────────────────────────────────────────────────────────────────
const CERRO = { bien: 'La persona dijo que quedó bien', solo: 'Pasaron tres días y se cerró solo', quitado: 'La persona ya no lo necesitó', otro: 'No quedó bien: salió otro ticket', equipo: 'Lo cerró el personal' };
const TOCA = { fila: 'Ponerlo en fila', hoy: 'Hacerlo hoy', haciendo: 'Empezar', terminado: 'Ya quedó' };
const lugar = (t) => t.donde || `Departamento ${t.depto}`;
const ficha = (t) => {
  const s = estadoDe(t.estado)[3], toca = s && t.estado !== 'terminado', fijo = t.cierre === 'otro';
  return `<li class="tk n${t.nivel}" data-t="${t.id}"${fijo ? '' : ' draggable="true"'}><p class="tk-a"><b>${queDe(t.que)[1]}</b>${nivel(t.nivel)}</p><p class="tk-d">${lugar(t)}</p>
    ${t.detalle ? `<p class="tk-t">${esc(t.detalle)}</p>` : ''}${t.antes ? `<p class="tk-o">No quedó bien la vez pasada (#${t.antes}${t.lo_hizo ? `, lo hizo ${esc(t.lo_hizo)}` : ''})</p>` : ''}
    <p class="tk-p">${t.folio}${t.nombre ? `, ${esc(t.nombre)}` : ''}. ${Alta(hace(t.creado))}.${t.donde || t.estado === 'listo' ? '' : t.pasar ? ' <b>Pueden pasar.</b>' : ' Solo cuando esté en casa.'}${t.quien && t.estado !== 'nuevo' ? ` Lo lleva ${esc(t.quien)}.` : ''}${t.estado === 'listo' && CERRO[t.cierre] ? ` ${CERRO[t.cierre]}.` : ''}</p>
    <div class="tk-b">${toca ? `<button class="boton" type="button" data-a="${s}">${TOCA[s]}</button>` : ''}${fijo ? '' : `<label><span class="solo-l">Mover ${t.folio}</span><select class="campo" data-mueve><option value="">Mover a…</option>${ESTADOS.filter((e) => e[0] !== t.estado).map((e) => `<option value="${e[0]}">${e[1]}</option>`).join('')}</select></label>`}<button class="liga" type="button" data-pasos>Historia</button></div><ol class="tk-h" hidden></ol></li>`;
};
async function mueve(t, a, b) { await haz(b, async () => { await api('ticket', { id: t.id, de: t.estado, a }); const antes = t.estado; Object.assign(t, { estado: a, movido: new Date().toISOString() }); await trae(); VER.tickets(); avisa(a === 'terminado' && antes !== 'listo' ? 'Listo. Ya le avisamos a la persona.' : `${t.folio} quedó en «${estadoDe(a)[1]}».`); }); }
const abiertos = () => D.tickets.filter((t) => ['nuevo', 'fila', 'hoy', 'haciendo'].includes(t.estado));

const VER = {
  tickets() {
    const a = abiertos(), p = a[0], de = (e) => D.tickets.filter((t) => t.estado === e).sort((x, y) => (e === 'listo' || e === 'terminado' ? y.movido.localeCompare(x.movido) : 0));
    V.innerHTML = `<h1>Tickets</h1>${edificios()}<div class="caja primero${p ? p.nivel > 2 ? ' pega' : '' : ' bien'}">${p ? `<p>Lo primero</p><h2>${queDe(p.que)[1]}, ${lugar(p).replace('D', 'd')}${nivel(p.nivel)}</h2><p>${Alta(hace(p.creado))}. ${a.length > 1 ? `Hay ${a.length} abiertos.` : 'Es el único abierto.'}</p>` : '<p>Todo al día</p><h2>No hay nada pendiente</h2><p>En cuanto alguien pida algo, aparece aquí.</p>'}</div>
      <div class="cuadros-n" role="group" aria-label="Qué cuadro ver">${ESTADOS.map(([k, n]) => `<button type="button" data-v="${k}" aria-pressed="${k === ve}"><b>${de(k).length}</b>${n}</button>`).join('')}</div>
      <div class="cuadros">${ESTADOS.map(([k, n, d]) => { const l = de(k); return `<section class="cuadro${k === ve ? ' ve' : ''}" data-c="${k}" aria-label="${n}"><header><h2>${n}</h2><b>${l.length}</b><p>${d}</p></header><ul>${l.map(ficha).join('')}</ul></section>`; }).join('')}</div>
      <h2>Que te avise</h2><div class="caja" id="avisos"></div>`;
    alEdificio(); avisos($('#avisos'));
    V.querySelectorAll('[data-v]').forEach((b) => { b.onclick = () => { ve = b.dataset.v; queda('cuadro', ve); V.querySelectorAll('[data-v]').forEach((x) => x.setAttribute('aria-pressed', x === b)); V.querySelectorAll('.cuadro').forEach((c) => c.classList.toggle('ve', c.dataset.c === ve)); }; });
    V.querySelectorAll('.tk').forEach((li) => {
      const t = D.tickets.find((x) => x.id === li.dataset.t), b = li.querySelector('[data-a]'), s = li.querySelector('[data-mueve]'), h = li.querySelector('.tk-h'); if (b) b.onclick = () => mueve(t, b.dataset.a, b); if (s) s.onchange = () => s.value && mueve(t, s.value, s);
      li.querySelector('[data-pasos]').onclick = (e) => { if (!h.hidden) { h.hidden = true; return; } haz(e.currentTarget, async () => { const r = await api('pasos', { id: t.id }); h.innerHTML = r.pasos.map((x) => `<li><b>${estadoDe(x.estado)[1]}</b> ${cuando(x.cuando)}, ${esc(x.quien)}</li>`).join(''); h.hidden = false; }); };
      li.ondragstart = (e) => { arrastra = t; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', t.folio); li.classList.add('va'); }; li.ondragend = () => { arrastra = null; li.classList.remove('va'); V.querySelectorAll('.sobre').forEach((x) => x.classList.remove('sobre')); };
    });
    V.querySelectorAll('.cuadro').forEach((c) => { c.ondragover = (e) => { if (!arrastra || arrastra.estado === c.dataset.c) return; e.preventDefault(); c.classList.add('sobre'); }; c.ondragleave = (e) => { if (!c.contains(e.relatedTarget)) c.classList.remove('sobre'); }; c.ondrop = (e) => { e.preventDefault(); const t = arrastra; arrastra = null; if (t) mueve(t, c.dataset.c); }; });
  },
  mudanzas() {
    const hoy = D.hoy.dia, van = D.mudanzas.filter((m) => m.estado !== 'lista'), ya = D.mudanzas.filter((m) => m.estado === 'lista').reverse(), falta = (d) => Math.round((Date.parse(d) - Date.parse(hoy)) / 864e5), dentro = (d) => { const n = falta(d); return n < 0 ? 'Se pasó el día' : n < 1 ? 'Es hoy' : n < 2 ? 'Es mañana' : `Faltan ${n} días`; };
    const caja = (m) => { const l = PASOS[m.tipo], faltan = l.filter((x) => !m.hecho.includes(x[0])).length, curso = m.estado === 'curso'; return `<article class="caja mud${curso ? ' curso' : falta(m.dia) < 2 ? ' pronto' : ''}" data-m="${m.id}"><p class="mud-c">${curso ? `En curso. El elevador ${m.carro} es de ellos` : dentro(m.dia)}</p><h2>${m.tipo === 'sale' ? 'Se va' : 'Llega'} el ${m.depto}${m.muestra ? ' <i class="nivel">Muestra</i>' : ''}</h2>
      <dl class="datos una"><div><dt>Cuándo</dt><dd>${Alta(fecha(m.dia))}, ${tramo(m.hora)}</dd></div><div><dt>Elevador</dt><dd>El ${m.carro}. Los vecinos usan el ${3 - m.carro}</dd></div><div><dt>Quién</dt><dd>${esc(m.nombre) || 'Sin nombre'}</dd></div><div><dt>Pidió</dt><dd>${[...m.necesita.map((k) => NECESITA.find((n) => n[0] === k)[1]), ...(m.nota ? [esc(m.nota)] : [])].join('. ') || 'Nada'}</dd></div></dl>
      <h3>${faltan ? `Te ${faltan === 1 ? 'falta un pendiente' : `faltan ${faltan} pendientes`}` : 'Todo está listo'}</h3><ul class="pend">${l.map(([k, n]) => `<li><label><input type="checkbox" data-p="${k}"${m.hecho.includes(k) ? ' checked' : ''}><span>${k === 'pidio' && !m.necesita.length && !m.nota ? 'Confirmar que no necesita nada' : n}</span></label></li>`).join('')}</ul>
      ${curso ? '<div class="fila"><button class="boton" type="button" data-h="termina">Terminar y soltar el elevador</button></div>' : falta(m.dia) < 1 ? '<div class="fila"><button class="boton" type="button" data-h="empieza">Empezar y apartar el elevador</button></div>' : ''}</article>`; };
    V.innerHTML = `<h1>Mudanzas</h1><p class="bajo">Una a la vez. Toca «Empezar» cuando llegue la camioneta: el elevador queda para ellos y los vecinos ven en su app cuál usar.</p>${edificios()}
      ${van.length ? `<div class="muds">${van.map(caja).join('')}</div>` : '<p class="vacio">No hay mudanzas agendadas.</p>'}
      ${D.sinDia.length ? `<h2>Les falta escoger el día</h2><p class="bajo">Ya avisaron que se van, pero no han dicho qué día se mudan.</p><ul class="lista">${D.sinDia.map((x) => `<li><span><b>${x.depto}</b>Su contrato termina el ${fecha(x.hasta, { day: 'numeric', month: 'long', year: 'numeric' })}</span></li>`).join('')}</ul>` : ''}
      ${ya.length ? `<h2>Las que ya pasaron</h2><ul class="lista">${ya.map((m) => `<li><span><b>${m.tipo === 'sale' ? 'Se fue' : 'Llegó'} el ${m.depto}</b>${Alta(fecha(m.dia))}</span></li>`).join('')}</ul>` : ''}`;
    alEdificio();
    V.querySelectorAll('.mud').forEach((c) => { const id = c.dataset.m, m = D.mudanzas.find((x) => x.id === id);
      c.querySelectorAll('[data-p]').forEach((i) => { i.onchange = () => haz(i, async () => { try { await api('mudanza', { id, paso: i.dataset.p, si: i.checked }); } catch (e) { i.checked = !i.checked; throw e; } m.hecho = i.checked ? [...m.hecho, i.dataset.p] : m.hecho.filter((x) => x !== i.dataset.p); const n = PASOS[m.tipo].filter((x) => !m.hecho.includes(x[0])).length; c.querySelector('h3').textContent = n ? `Te ${n === 1 ? 'falta un pendiente' : `faltan ${n} pendientes`}` : 'Todo está listo'; }); });
      const b = c.querySelector('[data-h]'); if (b) b.onclick = () => haz(b, async () => { await api('mudanza', { id, hacer: b.dataset.h }); await trae(); VER.mudanzas(); avisa(b.dataset.h === 'empieza' ? 'Listo. El elevador quedó apartado.' : 'Listo. El elevador ya es de todos.'); }); });
  },
  uniformes: () => pintaUniformes(V),
  async accesos() {
    const mio = sesion, r = await api('accesos'); if (mio !== sesion) return;
    V.innerHTML = `<h1>Quién entra</h1><p class="bajo">El personal entra con su cuenta de Google en esta misma página. Ve tickets, mudanzas y uniformes. El gerente ve lo mismo y además los monitores de su oficina. Ninguno ve rentas, códigos ni correos de los vecinos.</p>
      <form class="alta-e"><label class="campos"><span>Correo de Google de la persona</span><input class="campo" type="email" name="correo" maxlength="120" autocomplete="off" required></label><label class="campos"><span>Qué puede ver</span><select class="campo" name="rol"><option value="personal">Personal</option><option value="gerente">Gerente, con monitores</option></select></label><button class="boton">Agregar</button></form><p class="falla" role="alert" hidden></p>
      ${r.accesos.length ? `<ul class="lista">${r.accesos.map(({ correo: c, rol }) => `<li><span><b style="overflow-wrap:anywhere">${esc(c)}</b>${rol === 'gerente' ? 'Gerente' : 'Personal'}</span><button class="liga" type="button" data-q="${esc(c)}">Quitar</button></li>`).join('')}</ul>` : '<p class="vacio">Todavía no agregas a nadie. Por lo pronto, solo entra el administrador.</p>'}`;
    const f = $('form'), x = $('.falla'); f.onsubmit = async (e) => { e.preventDefault(); x.hidden = true; try { await api('acceso', { correo: f.correo.value, rol: f.rol.value }); await VER.accesos(); avisa('Listo. Ya puede entrar.'); } catch (z) { x.textContent = z.message; x.hidden = false; } };
    V.querySelectorAll('[data-q]').forEach((b) => { b.onclick = () => { if (confirm(`${b.dataset.q} ya no va a poder entrar. ¿Lo quitamos?`)) haz(b, async () => { await api('acceso', { correo: b.dataset.q, quitar: true }); await VER.accesos(); avisa('Listo. Ya no entra.'); }); }; });
  },
};

// ── Que este equipo avise ────────────────────────────────────────────────────
async function avisos(e) {
  const s = await suscrito().catch(() => null), si = s && (await api('avisos/estado', { endpoint: s.endpoint }).catch(() => ({}))).si; if (!e.isConnected) return; const ok = puede() && !negado();
  e.innerHTML = `<p>${si ? '<b>Este equipo ya te avisa</b> cuando entra un ticket o se agenda una mudanza.' : ok ? 'Te avisamos cuando entre un ticket o se agende una mudanza, aunque esta página esté cerrada.' : SIN()}</p>${si ? '<div class="fila"><button class="boton quieto" type="button">Ya no me avises aquí</button></div>' : ok ? '<div class="fila"><button class="boton" type="button">Avísame</button></div>' : ''}`;
  const b = e.querySelector('button'); if (b) b.onclick = () => haz(b, async () => {
    if (si) { await api('avisos/quitar', { endpoint: s.endpoint }); await avisos(e); return avisa('Listo. Ya no te avisamos aquí.'); }
    const n = await suscribe(async () => (await api('avisos')).llave); if (!n) return avisos(e); avisa('En unos segundos te llega el primero.'); const r = await api('avisos', n.toJSON()); await avisos(e); if (!r.llego) avisa('Quedó activado, pero el primero no llegó. Revisa que tu equipo permita avisos.');
  });
}

try {
  await trae(); const abre = (k) => { vista = k; sesion++; Promise.resolve().then(() => VER[k]()).catch((e) => { V.innerHTML = `<h1>No pudimos abrir esta parte</h1><p class="bajo">${esc(e.message)}</p>`; }); };
  menu({ casa: 'Personal', yo: D.yo, ver: abre, grupos: [{ l: [['tickets', 'Tickets', 'ayuda'], ['mudanzas', 'Mudanzas', 'mudanza'], ['uniformes', 'Uniformes', 'uniforme']] }, ...(D.yo.gerente ? [{ t: 'Oficina', l: [['monitores', 'Monitores', 'monitores', { href: '/monitores' }]] }] : []), ...(D.yo.admin ? [{ t: 'Administrador', l: [['accesos', 'Quién entra', 'accesos'], ['app', 'App del residente', 'elevador', { href: '/app' }], ['tablero', 'Tablero', 'tablero', { href: '/admin' }]] }] : [])] });
  alTocar('/equipo');
  // Se pone al día solo, sin quitarle a nadie lo que está haciendo
  const ocupa = () => arrastra || V.contains(document.activeElement) && /SELECT|INPUT|BUTTON/.test(document.activeElement.tagName) && document.activeElement.matches('select, input, :active') || V.querySelector('.tk-h:not([hidden])');
  const alDia = async () => { if (document.hidden || !['tickets', 'mudanzas'].includes(vista) || ocupa()) return; const antes = JSON.stringify([D.tickets, D.mudanzas, D.sinDia]), y = scrollY; try { await trae(); } catch (e) { if (e.estado === 401 || e.estado === 403) location.reload(); return; } if (!ocupa() && JSON.stringify([D.tickets, D.mudanzas, D.sinDia]) !== antes) { VER[vista](); scrollTo(0, y); } };
  setInterval(alDia, 30000); document.addEventListener('visibilitychange', alDia);
} catch (e) { if (e.estado === 401 || e.estado === 403) location.reload(); else V.innerHTML = `<h1>No pudimos abrir el tablero</h1><p class="bajo">${esc(e.message)}</p>`; }
