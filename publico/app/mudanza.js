// ─────────────────────────────────────────────────────────────────────────────
//  MUDANZA · «tal fecha me voy». Se escoge el día y la hora, y con eso el personal, el elevador y la renta quedan acomodados. Sirve igual para llegar.
// ─────────────────────────────────────────────────────────────────────────────
import { esc } from '/forma.js';
import { LEJOS, NECESITA, TRAMOS, hora, tramo, DURA } from '/ayuda-datos.js';
import { antes, ciclo, cierra, enCual } from '/app/ciclos.js';
const MES = (m, n) => { const d = new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7) - 1 + n, 1)); return d.toISOString().slice(0, 7); };

export async function pinta(V, X, g = null, cambia = '') {
  const { api, haz, avisa, fecha, suma, sigo } = X, $ = (s) => V.querySelector(s); g ??= await api('mudanza'); if (!sigo()) return;
  const largo = (d) => fecha(d, { weekday: 'long', day: 'numeric', month: 'long', ...(d.slice(0, 4) === g.hoy.dia.slice(0, 4) ? {} : { year: 'numeric' }) }), corto = (d) => fecha(d, { day: 'numeric', month: 'long' }), c = g.contrato;
  const pasado = (m) => m && m.estado === 'pendiente' && m.dia < g.hoy.dia, hechas = [g.llega, g.sale].filter(Boolean), acabo = c?.hasta && c.hasta <= g.hoy.dia;
  let tipo = cambia || (g.puedeLlegar && !g.llega ? 'llega' : hechas.length ? '' : 'sale');
  const caja = (m) => `<article class="caja mudo"><p class="nota" style="margin:0">${m.estado === 'curso' ? 'Tu mudanza va en curso' : pasado(m) ? 'Se pasó el día. Escoge otro.' : m.tipo === 'sale' ? 'Te vas' : 'Llegas'}</p><p class="estado-t">${largo(m.dia)}</p><p>${tramo(m.hora).replace(/^d/, 'D').replace(/\.$/, '')}.${m.tipo === 'sale' && c?.hasta ? ` Tu renta se paga hasta el ${corto(antes(c.hasta))}.` : ''}</p>
    ${m.necesita.length || m.nota ? `<p>Pediste: ${[...m.necesita.map((k) => NECESITA.find((n) => n[0] === k)[1].toLowerCase()), ...(m.nota ? [esc(m.nota)] : [])].join('; ')}.</p>` : ''}${m.estado === 'curso' ? '<p>El elevador es para ustedes hasta que terminen.</p>' : `<div class="fila"><button class="boton quieto" type="button" data-cambia="${m.tipo}">Cambiar</button><button class="boton quieto" type="button" data-quita="${m.tipo}">${m.tipo === 'sale' ? 'Ya no me voy' : 'Quitar la fecha'}</button></div>`}</article>`;
  V.innerHTML = `<h1>Mudanza</h1><p class="bajo">Dinos qué día y a qué hora. Te esperamos con el elevador, el lugar de carga y quien te reciba.</p>${hechas.map(caja).join('')}${g.llega && !g.sale && !acabo && tipo !== 'sale' ? '<button class="liga" type="button" data-cambia="sale" style="margin:0;min-height:44px">También ya sé cuándo me voy</button>' : ''}
    ${acabo ? '<p class="nota">Tu contrato ya terminó. Habla con recepción.</p>' : tipo ? `<div id="agenda">${g.puedeLlegar && !cambia && !hechas.length ? `<div class="chips dobla" id="tipo"><button type="button" data-k="llega" aria-pressed="${tipo === 'llega'}">Voy llegando</button><button type="button" data-k="sale" aria-pressed="${tipo === 'sale'}">Me voy</button></div>` : ''}
      <h2 class="paso-a" id="cuando-t"></h2><div class="mes-g"><button type="button" data-m="-1" aria-label="Mes anterior">‹</button><b id="mes-n" aria-live="polite"></b><button type="button" data-m="1" aria-label="Mes siguiente">›</button></div><div class="almanaque" id="dias"></div>
      <div id="resto" hidden><h2 class="paso-a">¿A qué hora empiezas?</h2><div class="chips dobla" id="horas"></div>
        <h2 class="paso-a">¿Necesitas algo?</h2><div class="chips dobla" id="necesita">${NECESITA.map(([k, n]) => `<button type="button" data-k="${k}" aria-pressed="false">${n}</button>`).join('')}</div><label class="campos" style="margin-top:14px"><span>Otra cosa (opcional)</span><input class="campo" id="nota" maxlength="300" autocomplete="off"></label>
        <div class="caja" id="renta" hidden></div><div class="aparta"><button class="boton" type="button" id="guarda"></button></div></div></div>` : ''}
    <h2>Cómo funciona</h2><ul class="lista"><li><span><b>Una mudanza a la vez</b>Dura hasta ${DURA} horas. A tus vecinos siempre les queda un elevador.</span></li><li><span><b>El elevador es tuyo mientras subes o bajas</b>El personal lo aparta cuando llegas y lo suelta cuando terminas.</span></li><li><span><b>Puedes cambiarla</b>Hasta que empiece, desde aquí.</span></li></ul>`;
  V.querySelectorAll('[data-cambia]').forEach((b) => { b.onclick = () => { pinta(V, X, g, b.dataset.cambia).then(() => $('#agenda')?.scrollIntoView({ block: 'start' })); }; });
  V.querySelectorAll('[data-quita]').forEach((b) => { b.onclick = () => { const s = b.dataset.quita === 'sale'; if (!confirm(s ? 'Te quedas: se quitan tu mudanza y tu fecha de salida, y tu renta sigue cada mes. ¿Los quitamos?' : 'Se quita la fecha en que llegas. ¿La quitamos?')) return; haz(b, async () => { const r = await api('mudanza/quitar', { tipo: b.dataset.quita }); await pinta(V, X, r); avisa(s ? 'Listo. Te quedas.' : 'Listo. Escoge otra cuando quieras.'); }); }; });
  if (acabo || !tipo) return;

  let elige = '', h = 0, mes = ''; const pide = new Set(), previo = () => (tipo === 'sale' ? g.sale : g.llega), desde = () => { const m = suma(g.hoy.dia, 1); return c && c.inicio > m ? c.inicio : m; }, hasta = suma(g.hoy.dia, LEJOS), libres = (d) => TRAMOS.filter((x) => !g.ocupadas.some((o) => o.dia === d && o.hora === x));
  const abre = () => { const p = previo(); elige = p && !pasado(p) ? p.dia : ''; h = p?.hora || 0; pide.clear(); p?.necesita.forEach((k) => pide.add(k)); $('#nota').value = p?.nota || ''; mes = (elige || desde()).slice(0, 7); };
  const pon = () => {
    $('#cuando-t').textContent = tipo === 'sale' ? '¿Qué día te vas?' : '¿Qué día llegas?'; $('#tipo')?.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.k === tipo)); $('#mes-n').textContent = fecha(mes + '-01', { month: 'long', year: 'numeric' });
    const lunes = (new Date(mes + '-01T12:00:00Z').getUTCDay() + 6) % 7, son = new Date(Date.UTC(+mes.slice(0, 4), +mes.slice(5, 7), 0)).getUTCDate();
    $('#dias').innerHTML = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'].map((x) => `<small aria-hidden="true">${x}</small>`).join('') + '<i></i>'.repeat(lunes) + Array.from({ length: son }, (_, i) => { const d = `${mes}-${String(i + 1).padStart(2, '0')}`, no = d < desde() || d > hasta || !libres(d).length; return `<button type="button" data-d="${d}" aria-label="${largo(d)}" aria-pressed="${d === elige}"${no ? ' disabled' : ''}>${i + 1}</button>`; }).join('');
    V.querySelector('[data-m="-1"]').disabled = mes <= desde().slice(0, 7); V.querySelector('[data-m="1"]').disabled = mes >= hasta.slice(0, 7);
    $('#resto').hidden = !elige; if (!elige) return; const l = libres(elige); if (!l.includes(h)) h = l[0];
    $('#horas').innerHTML = TRAMOS.map((x) => `<button type="button" data-h="${x}" aria-pressed="${x === h}"${l.includes(x) ? '' : ' disabled'}>${hora(x)} a ${hora(x + DURA)}</button>`).join('');
    $('#necesita').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', pide.has(b.dataset.k)));
    $('#guarda').textContent = `${tipo === 'sale' ? 'Me voy' : 'Llego'} el ${corto(elige)}. Guardar`;
    const r = $('#renta'); r.hidden = tipo !== 'sale' || !c; if (r.hidden) return; const fin = cierra(c.inicio, elige), ini = ciclo(c.inicio, enCual(c.inicio, elige)), un = antes(ini), poco = (Date.parse(elige) - Date.parse(ini)) / 864e5 < 7 && un > g.hoy.dia && ini > c.inicio;
    r.innerHTML = `<p><b>Tu último mes va del ${corto(ini)} al ${corto(antes(fin))}.</b> Desde el ${corto(fin)} ya no se te cobra.</p>${poco ? `<p class="nota">Si te mudas a más tardar el ${corto(un)}, te ahorras ese mes completo.</p>` : ''}`;
  };
  abre(); pon();
  $('#agenda').onclick = (e) => { const b = e.target.closest('button'); if (!b || b.disabled) return; const q = b.dataset;
    if (q.m) mes = MES(mes, +q.m); else if (q.d) elige = q.d; else if (q.h) h = +q.h; else if (b.parentElement.id === 'tipo') { tipo = q.k; abre(); } else if (b.parentElement.id === 'necesita') { if (!pide.delete(q.k)) pide.add(q.k); }
    else if (b.id === 'guarda') return haz(b, async () => { const r = await api('mudanza', { tipo, dia: elige, hora: h, necesita: [...pide], nota: $('#nota').value }).catch(async (x) => { g = await api('mudanza'); pon(); throw x; }); if (!sigo()) return; await pinta(V, X, r); scrollTo(0, 0); avisa('Listo. Ya lo sabe el personal.'); });
    pon(); };
}
