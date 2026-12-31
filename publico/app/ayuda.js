// ─────────────────────────────────────────────────────────────────────────────
//  AYUDA · pedir en dos toques: qué pasa y mandar. Lo demás es opcional. Aquí llega quien escanea el código QR.
// ─────────────────────────────────────────────────────────────────────────────
import { esc } from '/forma.js';
import { AREAS, DICE, ESTADOS, NIVELES, QUE, nivel, queDe } from '/ayuda-datos.js';
const ico = (d) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const chips = (id, l, v) => `<div class="chips dobla" id="${id}">${l.map(([k, n]) => `<button type="button" data-k="${k}" aria-pressed="${String(k) === String(v)}">${n}</button>`).join('')}</div>`;

// Lo que ya quedó y falta que la persona lo revise. También sale en el inicio de la app
export const revisa = (l) => l.map((t) => `<div class="caja nuevo quedo" data-t="${t.id}"><p class="estado-t">Ya quedó: ${queDe(t.que)[1].toLowerCase()}</p><p>${t.quien ? `Lo hizo ${esc(t.quien)}. ` : ''}Revísalo y dinos.</p><div class="fila"><button class="boton" type="button" data-bien>Quedó bien</button><button class="boton quieto" type="button" data-mal>No quedó bien</button></div></div>`).join('');
export function alRevisar(V, { api, haz, avisa }, otra) {
  V.querySelectorAll('.quedo').forEach((e) => {
    const id = e.dataset.t; e.querySelector('[data-bien]').onclick = (x) => haz(x.currentTarget, async () => { await api('ayuda/bien', { id }); await otra(); avisa('Gracias. Queda cerrado.'); });
    e.querySelector('[data-mal]').onclick = () => {
      e.querySelector('.fila').outerHTML = '<label class="campos" style="margin-top:18px"><span>¿Qué faltó? (opcional)</span><textarea class="campo" maxlength="500" rows="3"></textarea></label><div class="fila"><button class="boton" type="button">Pedirlo otra vez</button></div><p class="nota">Sale un ticket nuevo, con un nivel más de urgencia.</p>';
      e.querySelector('textarea').focus(); e.querySelector('.boton').onclick = (x) => haz(x.currentTarget, async () => { const r = await api('ayuda', { previo: id, detalle: e.querySelector('textarea').value }); await otra(); avisa(`Listo. Va otra vez, nivel ${NIVELES[r.ticket.nivel].toLowerCase()}.`); });
    };
  });
}

const PASOS = ESTADOS.slice(0, 5).map((x) => x[0]);
const barra = (e) => `<span class="va-en" aria-hidden="true">${PASOS.map((p, i) => `<i${i <= PASOS.indexOf(e) ? ' class="ya"' : ''}></i>`).join('')}</span>`;
export async function pinta(V, X, g = null) {
  const { D, api, haz, avisa, cuando, sigo, avisos } = X, $ = (s) => V.querySelector(s); g ??= await api('ayuda'); if (!sigo()) return;
  const otra = async () => pinta(V, X, await api('ayuda')), abiertos = g.tickets.filter((t) => !['terminado', 'listo'].includes(t.estado)), cerrados = g.tickets.filter((t) => t.estado === 'listo'), P = { que: '', nivel: 1, comun: 0, donde: '', pasar: 0 };
  const lugar = (t) => t.donde || 'En tu departamento', ficha = (t) => `<b>${queDe(t.que)[1]}${nivel(t.nivel)}</b>`, dijo = (t) => (t.detalle ? `<br>${esc(t.detalle)}` : '');
  V.innerHTML = `<h1>Ayuda</h1><p class="bajo">Escoge qué pasa y mándalo. Te avisamos cuando quede.</p>${revisa(g.tickets.filter((t) => t.estado === 'terminado'))}
    <h2 class="paso-a">¿Qué necesitas?</h2><div class="que-a" id="que">${QUE.map(([k, n, d]) => `<button type="button" data-k="${k}" aria-pressed="false">${ico(d)}<span>${n}</span></button>`).join('')}</div>
    <div id="pide" hidden><h2 class="paso-a">¿Qué tan urgente es?</h2>${chips('nivel', NIVELES.map((n, i) => [i, n]).slice(1), 1)}<p class="nota" id="ojo" hidden></p>
      <label class="campos paso-a"><span>Cuéntanos más <em id="opc">(opcional)</em></span><textarea class="campo" id="detalle" maxlength="500" rows="3" placeholder="Por ejemplo: hace ruido y no enfría"></textarea></label>
      <h2 class="paso-a">¿Dónde?</h2>${chips('comun', [[0, 'En mi departamento'], [1, 'En un área común']], 0)}<label class="campos" id="cual" hidden><span>¿Cuál?</span><select class="campo" id="donde">${AREAS.map((a) => `<option>${a}</option>`).join('')}</select></label>
      <div id="paso"><h2 class="paso-a">¿Pasamos si no estás?</h2>${chips('pasar', [[0, 'Mejor cuando esté'], [1, 'Sí, pasen']], 0)}</div>
      <div class="aparta"><button class="boton" type="button" id="manda"></button></div></div>
    ${abiertos.length ? `<h2>Lo que pediste</h2><ul class="lista tickets">${abiertos.map((t) => `<li><span>${ficha(t)}${lugar(t)}. ${cuando(t.creado)}${t.antes ? `<br>Es la segunda vez que lo pides` : ''}${dijo(t)}</span><span class="como"><b>${DICE[t.estado]}</b>${t.quien ? esc(t.quien) : ''}</span>${barra(t.estado)}${t.estado === 'haciendo' ? '' : `<button class="liga" type="button" data-quita="${t.id}">Ya no lo necesito</button>`}</li>`).join('')}</ul>` : ''}
    <h2>Que te avise</h2><div class="caja" id="avisos"></div>
    ${cerrados.length ? `<h2>Lo que ya quedó</h2><ul class="lista tickets">${cerrados.map((t) => `<li><span>${ficha(t)}${lugar(t)}. ${cuando(t.movido)}${dijo(t)}</span><span class="como">${t.cierre === 'quitado' ? 'Ya no lo necesitaste' : t.cierre === 'otro' ? 'Se pidió otra vez' : t.quien ? `Lo hizo ${esc(t.quien)}` : 'Cerrado'}</span></li>`).join('')}</ul>` : ''}
    <p class="nota">¿Hay peligro, fuego o alguien herido? Marca 911 y luego avisa en recepción.</p>`;
  alRevisar(V, X, otra); avisos($('#avisos'));
  const pon = () => {
    $('#pide').hidden = !P.que; for (const [id, v] of [['que', P.que], ['nivel', P.nivel], ['comun', P.comun], ['pasar', P.pasar]]) V.querySelectorAll(`#${id} button`).forEach((b) => b.setAttribute('aria-pressed', b.dataset.k === String(v)));
    $('#cual').hidden = !P.comun; $('#paso').hidden = !!P.comun; $('#opc').hidden = P.que === 'otro'; $('#manda').textContent = P.que ? `Pedir ayuda: ${queDe(P.que)[1].toLowerCase()}` : '';
    const o = $('#ojo'), t = P.que === 'fuga' && P.nivel < 4 ? 'Si el agua está saliendo ahora, escoge Urgente.' : P.nivel === 4 ? 'Va hasta arriba de la lista del personal.' : ''; o.hidden = !t; o.textContent = t;
  };
  $('#que').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; const nueva = !P.que; P.que = P.que === b.dataset.k ? '' : b.dataset.k; pon(); if (P.que && nueva) $('#nivel').scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
  for (const id of ['nivel', 'comun', 'pasar']) $('#' + id).onclick = (e) => { const k = e.target.dataset.k; if (k === undefined) return; P[id] = +k; pon(); };
  $('#manda').onclick = (e) => haz(e.currentTarget, async () => {
    const r = await api('ayuda', { que: P.que, nivel: P.nivel, detalle: $('#detalle').value, donde: P.comun ? $('#donde').value : '', pasar: !!P.pasar }); if (!sigo()) return;
    await pinta(V, X, r); scrollTo(0, 0); avisa(`Listo. Es tu ticket ${r.ticket.folio}.`);
  });
  V.querySelectorAll('[data-quita]').forEach((b) => { b.onclick = () => haz(b, async () => { const r = await api('ayuda/quitar', { id: b.dataset.quita }); await pinta(V, X, r); avisa('Listo, ya lo quitamos.'); }); });
}
