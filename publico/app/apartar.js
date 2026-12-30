// ─────────────────────────────────────────────────────────────────────────────
//  APARTAR · gimnasio, oficina y cine. Se escoge la hora una vez y se tocan los días: cada toque aparta y otro toque quita.
//  Lo que se toca se pinta al momento y se manda junto en una sola petición, para poder apartar quince días sin esperar entre uno y otro.
// ─────────────────────────────────────────────────────────────────────────────
import { LUGARES, DIAS, MAX_HORAS, MAX_PERSONAS } from '/app/lugares.js';
const PARTES = [['Mañana', 6], ['Tarde', 12], ['Noche', 18], ['Madrugada', 0]];
// Título, explicación, a qué hora empieza la primera vez y cuántas horas
const DICE = {
  gimnasio: ['Gimnasio', 'Abierto las 24 horas. Escoge tu hora y toca los días que vas. Tus vecinos ven cuántos van, nunca quién.', 7, 1],
  oficina: ['Oficina', 'Escoge la hora y toca los días. El work space se comparte; la sala de juntas es solo tuya.', 10, 1],
  cine: ['Cine', 'Escoge la hora y toca el día. La sala completa es solo tuya.', 20, 2],
};
// Lo que escogió cada quien se queda puesto: el lugar, la hora y cuántos van
const queda = (k, v) => { try { if (v === undefined) return localStorage['di_' + k]; localStorage['di_' + k] = v; } catch {} };
// Antes de abrir otra página se manda lo que falte, para que ahí ya se vea
let cierra = null; export const termina = async () => cierra?.();

export async function aparta(V, x, grupo) {
  const { D, api, haz, avisa, falla, fecha, hora, suma, cuando, sigo, baja } = x, $ = (s, e = V) => e.querySelector(s), $$ = (s) => [...V.querySelectorAll(s)];
  const suyos = LUGARES.filter((y) => y.grupo === grupo), l = suyos.find((y) => y.id === queda(grupo)) || suyos[0]; let g = await api(`apartar?lugar=${l.id}`); if (!sigo()) return;
  const entre = (v, a, b, si) => (Number.isInteger(+v) && v !== undefined && +v >= a && +v <= b ? +v : si), quiere = new Map(), dias = Array.from({ length: DIAS }, (_, i) => suma(g.hoy, i));
  let h = entre(queda('hora_' + grupo), 0, 23, DICE[grupo][2]), n = l.juntos ? entre(queda('van'), 1, MAX_PERSONAS, 1) : 1, largo = l.juntos ? 1 : entre(queda('largo_' + grupo), 1, MAX_HORAS, DICE[grupo][3]), reloj, corre = null, ultimo = 0;

  // ── Qué hay en cada día a la hora escogida ─────────────────────────────────
  const corto = (d) => (d === g.hoy ? 'hoy' : fecha(d, { weekday: 'short', day: 'numeric' })), llave = (d, t) => d + '|' + t, mio = (d, t) => g.mios.find((y) => y.lugar === l.id && y.dia === d && y.hora === t), tuyo = (d, t) => quiere.get(llave(d, t))?.si ?? !!mio(d, t);
  const ranuras = (d) => Array.from({ length: largo }, (_, i) => (h + i < 24 ? [d, h + i] : [suma(d, 1), h + i - 24])), otros = (d, t) => { const y = g.dias.find((z) => z.dia === d); return y ? y.van[t] - y.mias[t] : 0; };
  const como = (d) => {
    const r = ranuras(d), van = Math.max(...r.map(([a, t]) => otros(a, t))); if (r.some(([a, t]) => a > dias.at(-1) || (a === g.hoy && t < g.ahora))) return { no: true, dice: d === g.hoy ? 'Pasó' : 'Aún no' };
    if (r.every(([a, t]) => tuyo(a, t))) { const p = quiere.get(llave(d, h))?.personas ?? mio(d, h)?.personas ?? 1; return { tuya: true, dice: l.juntos && p + van > 1 ? `Van ${p + van}` : 'Vas' }; }
    return l.juntos ? (van + n > l.cupo ? { no: true, dice: van >= l.cupo ? 'Lleno' : `Queda${l.cupo - van > 1 ? 'n' : ''} ${l.cupo - van}` } : { dice: van ? `Van ${van}` : 'Libre' }) : van ? { no: true, dice: 'No hay' } : { dice: 'Libre' };
  };

  // ── Mandar ─────────────────────────────────────────────────────────────────
  const dice = (t) => { const e = $('#estado'); if (e && sigo()) e.textContent = t; }, lote = () => [...quiere].filter(([, q]) => q.si !== !!mio(q.dia, q.hora));
  const paquete = (va) => ({ lugar: l.id, pon: va.filter(([, q]) => q.si).map(([, { dia, hora: t, personas }]) => ({ dia, hora: t, personas })), quita: va.filter(([, q]) => !q.si).map(([, q]) => mio(q.dia, q.hora).id) });
  const agenda = (ms = 600) => { clearTimeout(reloj); reloj = setTimeout(envia, Math.max(ms, ultimo + 3500 - Date.now())); };       // el servidor acepta veinte envíos por minuto
  function envia() {
    clearTimeout(reloj); return corre ??= (async () => {
      const va = lote(), listo = () => va.forEach(([k, q]) => { if (quiere.get(k) === q) quiere.delete(k); }); if (!va.length) { quiere.clear(); dice(''); return; } ultimo = Date.now(); dice('Guardando…');
      try {
        const r = await api('apartar', paquete(va)); g = r; listo(); const bien = new Set(r.apartados.map((y) => y.dia)).size, fuera = va.filter(([, q]) => !q.si).length, no = [...new Set(r.fallas.map((y) => y.error))].map((e) => [e, r.fallas.filter((y) => y.error === e)]);
        dice([bien && `Listo: ${bien === 1 ? 'un día apartado' : `${bien} días apartados`}.`, fuera && !bien && 'Listo, ya lo quitamos.', ...no.map(([e, y]) => `${[...new Set(y.map((z) => corto(z.dia)))].join(', ')}: ${e}`)].filter(Boolean).join(' '));
      } catch (e) { if (e.estado === 429) return void agenda(8000); listo(); dice(''); if (sigo()) falla(e); }
      if (sigo()) pinta(); if (quiere.size) agenda();
    })().finally(() => { corre = null; });
  }
  cierra = async () => { await corre; if (quiere.size) await envia(); };
  const alCerrar = () => { const va = lote(); if (va.length && !corre) fetch('/api/app/apartar', { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json' }, body: JSON.stringify(paquete(va)) }).catch(() => {}); if (!sigo()) removeEventListener('pagehide', alCerrar); }; addEventListener('pagehide', alCerrar);
  const pon = (ds, si) => { for (const d of ds) for (const [a, t] of ranuras(d)) if (tuyo(a, t) !== si) quiere.set(llave(a, t), { dia: a, hora: t, personas: n, si }); pinta(); agenda(); };

  // ── La página se arma una vez; después solo cambia lo que cambió, para no estorbar a quien va tocando rápido ──
  V.innerHTML = `<h1>${DICE[grupo][0]}</h1><p class="bajo">${DICE[grupo][1]}</p>
    ${suyos.length > 1 ? `<div class="chips dobla" id="lugares">${suyos.map((y) => `<button type="button" data-l="${y.id}" aria-pressed="${y === l}">${y.nombre}</button>`).join('')}</div>` : ''}
    <h2 class="paso-a">¿A qué hora?</h2><div class="partes">${PARTES.map(([t, a]) => `<div role="group" aria-label="${t}"><p>${t}</p><div>${Array.from({ length: 6 }, (_, i) => a + i).map((t2) => `<button type="button" data-h="${t2}">${t2 % 12 || 12}</button>`).join('')}</div></div>`).join('')}</div>
    <div class="van"><span>${l.juntos ? '¿Cuántos van?' : '¿Cuántas horas?'}</span><div class="cuenta"><button type="button" data-n="-1" aria-label="${l.juntos ? 'Una persona menos' : 'Una hora menos'}">−</button><output></output><button type="button" data-n="1" aria-label="${l.juntos ? 'Una persona más' : 'Una hora más'}">+</button></div></div>
    <h2 class="paso-a" id="que-dias"></h2>${l.juntos ? '<div class="chips dobla" id="atajos"><button type="button" data-t="todos">Todos los días</button><button type="button" data-t="semana">Lunes a viernes</button></div>' : `<p class="nota" style="margin:0 0 14px">Caben ${l.cupo} personas.</p>`}
    <div class="dias15">${dias.map((d) => `<button type="button" data-d="${d}"><small>${d === g.hoy ? 'hoy' : fecha(d, { weekday: 'short' })}</small><b>${+d.slice(8)}</b><i></i></button>`).join('')}</div><p class="nota" id="estado" role="status"></p>
    <div id="lista-a"></div><div id="graf-a"></div>`;
  const habiles = dias.filter((d) => ![0, 6].includes(new Date(d + 'T12:00:00Z').getUTCDay())), cambia = (e, t) => { if (e.dataset.v !== t) { e.dataset.v = t; e.innerHTML = t; } };
  function pinta() {
    const son = new Set(g.mios.filter((y) => y.lugar === l.id).map((y) => y.hora));
    $$('[data-h]').forEach((b) => { const t = +b.dataset.h; b.setAttribute('aria-pressed', t === h); b.classList.toggle('hay', son.has(t)); b.setAttribute('aria-label', hora(t) + (son.has(t) ? ', tienes días apartados' : '')); });
    $('.van output').textContent = l.juntos ? (n === 1 ? 'Solo yo' : `Somos ${n}`) : `${largo} ${largo === 1 ? 'hora' : 'horas'}`; const v = l.juntos ? n : largo; $('[data-n="-1"]').disabled = v <= 1; $('[data-n="1"]').disabled = v >= (l.juntos ? MAX_PERSONAS : MAX_HORAS);
    $('#que-dias').textContent = `¿Qué días, ${h === 13 || h === 1 ? 'a la' : 'a las'} ${hora(h)}?`; const c = Object.fromEntries(dias.map((d) => [d, como(d)]));
    $$('[data-d]').forEach((b) => { const d = b.dataset.d, y = c[d]; b.setAttribute('aria-pressed', !!y.tuya); b.disabled = !!y.no; b.lastElementChild.textContent = y.dice; b.setAttribute('aria-label', `${d === g.hoy ? 'Hoy' : fecha(d)}. ${y.tuya ? 'Apartado. ' : ''}${y.dice}`); });
    $$('[data-t]').forEach((b) => { const s = de(b.dataset.t).filter((d) => !c[d].no); b.disabled = !s.length; b.setAttribute('aria-pressed', !!s.length && s.every((d) => c[d].tuya)); });
    cambia($('#lista-a'), lista()); cambia($('#graf-a'), l.juntos ? grafica() : '');
  }
  const de = (t) => (t === 'todos' ? dias : habiles);

  // Lo apartado, junto por hora: quince días a la misma hora son un solo renglón
  function bloques() {
    const r = new Map(); let u = null;
    for (const y of g.mios.filter((z) => suyos.some((s) => s.id === z.lugar)).sort((a, b) => a.lugar.localeCompare(b.lugar) || a.dia.localeCompare(b.dia) || a.hora - b.hora)) { if (u && u.lugar === y.lugar && u.dia === y.dia && u.fin === y.hora && u.personas === y.personas) { u.fin++; u.ids.push(y.id); } else { u = { ...y, fin: y.hora + 1, ids: [y.id] }; r.set(u, u); } }
    const j = new Map(); for (const y of r.values()) { const k = [y.lugar, y.hora, y.fin, y.personas].join(), z = j.get(k); if (z) { z.dias.push(y.dia); z.ids.push(...y.ids); if (y.creado > z.creado) z.creado = y.creado; } else j.set(k, { ...y, dias: [y.dia] }); }
    return [...j.values()].sort((a, b) => a.dias[0].localeCompare(b.dias[0]) || a.hora - b.hora);
  }
  const lista = () => { const b = bloques(); return `<h2>Lo que apartaste</h2>${b.length ? `<ul class="lista apartados">${b.map((y) => `<li><span><b>${hora(y.hora)}${y.fin - y.hora > 1 ? ` a ${hora(y.fin)}` : ''}${y.dias.length > 1 ? `, ${y.dias.length} días` : ''}</b>${suyos.length > 1 ? y.nombre + '. ' : ''}${y.dias.map(corto).join(', ').replace(/^./, (z) => z.toUpperCase())}${suyos.find((s) => s.id === y.lugar).juntos && y.personas > 1 ? `. Van ${y.personas}` : ''}<br>Registrado ${cuando(y.creado)}</span><button class="liga" type="button" data-fuera="${y.ids.join()}" data-son="${y.dias.length}">${y.dias.length > 1 ? 'Quitar todos' : 'Quitar'}</button></li>`).join('')}</ul><div class="fila pide" style="margin-top:18px"><button class="boton quieto" type="button" id="baja">Pedir elevador a amenidades</button></div>` : '<p class="nota">Aquí queda el registro de cada hora que apartes.</p>'}`; };
  // Cuántos vecinos van a cada hora, en promedio de los quince días. Con muy pocos datos no se dibuja: no diría nada
  function grafica() {
    const prom = Array.from({ length: 24 }, (_, t) => { const y = g.dias.filter((z) => z.dia !== g.hoy || t >= g.ahora); return y.length ? y.reduce((s, z) => s + z.van[t] - z.mias[t], 0) / y.length : 0; }), pico = Math.max(...prom); if (g.dias.reduce((s, z) => s + z.van.reduce((a, b, i) => a + b - z.mias[i], 0), 0) < 10) return '';
    const num = (v) => v.toLocaleString('es-MX', { maximumFractionDigits: 1 }), hp = prom.indexOf(pico), libre = prom.map((v, t) => [v, t]).filter(([, t]) => t >= 6 && t <= 22).sort((a, b) => a[0] - b[0])[0], W = Math.max(280, Math.min(780, V.clientWidth - 2 * parseFloat(getComputedStyle(V).paddingLeft))), H = 200, base = 162, px = W / 24, hueco = W < 500 ? 3 : 8;
    return `<h2>Lo más lleno: ${hora(hp)}</h2><p class="nota" style="margin:-6px 0 18px">Van ${num(pico)} de ${l.cupo}, en promedio de estos ${DIAS} días. Lo más tranquilo: ${hora(libre[1])}, ${libre[0] ? `van ${num(libre[0])}` : 'no va nadie'}.</p>
      <svg class="graf" viewBox="0 0 ${W} ${H}" role="img" aria-label="Vecinos por hora, en promedio. ${prom.map((v, t) => (v ? `${hora(t)}: ${num(v)}` : '')).filter(Boolean).join(', ')}"><line x1="0" x2="${W}" y1="${base}" y2="${base}" stroke="#4b5160"/>${prom.map((v, t) => { const a = v / pico * 128, w = px - hueco, r = Math.min(4, a), X = t * px + hueco / 2; return `<g><title>${hora(t)}: van ${num(v)} en promedio</title><rect x="${t * px}" y="20" width="${px}" height="${base - 20}" fill="transparent"/>${v ? `<path fill="${t === h ? '#d9801a' : '#3987e5'}" d="M${X} ${base}v${-(a - r)}q0 ${-r} ${r} ${-r}h${w - 2 * r}q${r} 0 ${r} ${r}v${a - r}z"/>` : ''}</g>`; }).join('')}
        <text class="pico" x="${Math.min(W - 14, Math.max(14, (hp + 0.5) * px))}" y="${base - 137}" text-anchor="middle">${num(pico)}</text>${[0, 6, 12, 18].map((t) => `<text x="${t * px + 2}" y="${H - 14}">${hora(t)}</text>`).join('')}</svg>`;
  }

  V.onclick = (e) => {
    if (!sigo()) return; const b = e.target.closest('button'); if (!b || b.disabled) return; const q = b.dataset;
    if (q.h) { h = +q.h; queda('hora_' + grupo, h); pinta(); }
    else if (q.d) pon([q.d], b.getAttribute('aria-pressed') !== 'true');
    else if (q.t) { const s = de(q.t).filter((d) => !como(d).no); pon(s, !s.every((d) => como(d).tuya)); }
    else if (q.n) { if (l.juntos) queda('van', n += +q.n); else queda('largo_' + grupo, largo += +q.n); pinta(); }
    else if (q.l) haz(b, async () => { await cierra(); queda(grupo, q.l); await aparta(V, x, grupo); });
    else if (q.fuera) { if (+q.son > 1 && !confirm(`Se quitan los ${q.son} días. ¿Los quitamos?`)) return; haz(b, async () => { await cierra(); g = await api('apartar', { lugar: l.id, quita: q.fuera.split(',') }); if (!sigo()) return; pinta(); avisa('Listo, ya lo quitamos.'); }); }
    else if (b.id === 'baja') haz(b, baja);
  };
  pinta();
}
