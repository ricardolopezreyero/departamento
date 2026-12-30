// ─────────────────────────────────────────────────────────────────────────────
//  CONSUMOS · luz, agua e internet, mes por mes. Primero lo más importante; luego cada servicio con su gráfica de trece meses,
//  para ver el mismo mes del año pasado. Lo que pasa de lo incluido va en rojo, con su precio.
// ─────────────────────────────────────────────────────────────────────────────
import { MIDE, diasDe } from '/app/gasto.js';
const AZUL = '#3987e5', ROJO = '#e66767', BAJA = '#199e70', SUBE = '#9085e9';
const n = (x) => x.toLocaleString('en-US', { maximumFractionDigits: x < 100 ? 1 : 0 }), pesos = (x) => '$' + x.toLocaleString('en-US', Number.isInteger(x) ? {} : { minimumFractionDigits: 2 }), mes = (m, o = { month: 'long' }) => new Date(m + '-15T12:00:00').toLocaleDateString('es-MX', o).replace('.', ''), largo = (m) => mes(m, { month: 'long', year: 'numeric' }).replace(' de ', ' ');
const NOMBRE = { luz: 'Luz', agua: 'Agua' }, DE = { luz: 'de luz', agua: 'de agua' };
const HABITO = { luz: 'El clima es lo que más luz gasta en una casa. Súbelo un par de grados y apágalo cuando salgas.', agua: 'La regadera es donde más agua se va. Báñate un poco más rápido y revisa que ningún baño se quede tirando agua.' };

export function pinta(V, d) {
  const hay = d.meses.filter((m) => ['luz', 'agua', 'baja', 'sube'].some((q) => m[q] !== null)), hoy = d.hoy.slice(0, 7);
  if (!hay.length) { V.innerHTML = '<h1>Consumos</h1><p class="bajo">Aquí vas a ver tu luz, tu agua y tu internet, mes por mes.</p><p class="nota">Todavía no llega ninguna lectura de tus medidores. En cuanto llegue la primera, aparece aquí.</p>'; return; }
  let cual = hay.at(-1).mes;
  const dato = (m) => d.meses.find((x) => x.mes === m), indice = () => d.meses.findIndex((x) => x.mes === cual);
  // Contra qué se compara. El mes que va a la mitad, contra los mismos días del otro
  const contra = (q, m) => { const i = d.meses.indexOf(m), corre = m.mes === hoy, va = (t, x, y) => ({ t, x, y }); return [
    i > 0 && va(corre ? `A estas alturas de ${mes(d.meses[i - 1].mes)}` : `Contra ${mes(d.meses[i - 1].mes)}`, corre ? d.corte.mes[q] : d.meses[i - 1][q]),
    i === 12 && va(corre ? `A estas alturas de ${largo(d.meses[0].mes)}` : `Contra ${largo(d.meses[0].mes)}`, corre ? d.corte.anio[q] : d.meses[0][q]),
    m.promedio[q] !== null && va('El promedio de tu edificio', m.promedio[q])].filter((c) => c && c.x); };
  const cambio = (v, x) => Math.round((v / x - 1) * 100), dice = (p) => (p === 0 ? 'igual' : `${Math.abs(p)} % ${p > 0 ? 'más' : 'menos'}`), tono = (p) => (p >= 5 ? 'mal' : p <= -5 ? 'bien' : '');
  const paso = (q, m) => (m.mes === hoy && m[q] !== null && d.dias >= 5 ? m[q] / d.dias * diasDe(m.mes) : null);                      // a este ritmo, cómo cierra el mes

  function primero(m) {
    const l = ['luz', 'agua'].filter((q) => m[q] !== null), corre = m.mes === hoy, pasado = l.filter((q) => m.excede[q].mas > 0), total = pasado.reduce((s, q) => s + (m.excede[q].total || 0), 0), falta = pasado.some((q) => m.excede[q].total === null);
    if (pasado.length) return ['mal', `${corre ? 'Ya te pasaste' : 'Te pasaste'} ${pasado.map((q) => DE[q]).join(' y ')}`, `${pasado.map((q) => `${n(m.excede[q].mas)} ${MIDE[q]} ${DE[q]} más de lo incluido`).join(' y ')}. ${total ? `Son ${pesos(total)} con IVA, y se suman a tu siguiente pago.` : ''}${falta ? ' El precio aparece aquí en cuanto llegue el recibo.' : ''}`, HABITO[pasado[0]]];
    const va = l.find((q) => m.incluye[q] !== null && paso(q, m) > m.incluye[q]); if (va) return ['ojo', `A este paso te pasas ${DE[va]}`, `Llevas ${n(m[va])} ${MIDE[va]} y tu renta incluye ${n(m.incluye[va])}. Si sigues igual, cierras el mes en ${n(paso(va, m))}.`, HABITO[va]];
    const c = l.map((q) => { const x = contra(q, m)[0]; return x && !x.t.startsWith('El promedio') ? [q, cambio(m[q], x.x)] : null; }).filter(Boolean).sort((a, b) => b[1] - a[1]), otro = d.meses[d.meses.indexOf(m) - 1], dicho = (x) => `${corre ? 'Llevas' : 'Gastaste'} ${dice(x[1])} ${DE[x[0]].slice(3)} que ${corre ? 'a estas alturas de' : 'en'} ${mes(otro.mes)}.`;
    if (c[0]?.[1] >= 10) return ['ojo', `Subió tu ${NOMBRE[c[0][0]].toLowerCase()}`, dicho(c[0]), HABITO[c[0][0]]];
    if (c.at(-1)?.[1] <= -5) return ['bien', `Vas bien: bajó tu ${NOMBRE[c.at(-1)[0]].toLowerCase()}`, dicho(c.at(-1)), 'Sigue así.'];
    if (!c.length) return ['', corre ? 'Aquí empieza tu historia' : 'Tu primer mes', 'Desde el siguiente mes vas a ver si gastas más o menos.', ''];
    return ['bien', corre ? 'Vas parejo' : 'Mes parejo', `${corre ? 'Llevas' : 'Gastaste'} casi lo mismo que ${corre ? 'a estas alturas de' : 'en'} ${mes(otro.mes)}, y no tienes excedentes.`, ''];
  }
  function estado(q, m) {
    const v = m[q], tope = m.incluye[q], x = m.excede[q], p = m.precio[q], pre = p === null ? '' : ` Cada ${MIDE[q]} de más cuesta ${pesos(p)} más IVA.`;
    if (tope === null) return ['', 'Viene incluida en tu renta.'];
    if (x.mas) return ['mal', `Te pasaste por ${n(x.mas)} ${MIDE[q]}. ${x.total === null ? 'Falta el precio de este mes.' : `Son ${pesos(x.total)} con IVA.`}`];
    if (paso(q, m) > tope) return ['ojo', `Te quedan ${n(tope - v)} de ${n(tope)} ${MIDE[q]} y vas rápido.${pre}`];
    return ['bien', `${m.mes === hoy ? `Te quedan ${n(tope - v)} de` : 'Dentro de los'} ${n(tope)} ${MIDE[q]} incluidos.${pre}`];
  }
  // Barras: lo incluido en azul y lo que se pasó en rojo. En internet, lo que bajó y lo que subió
  function grafica(partes, unidad, tope, alt) {
    const W = Math.max(280, Math.min(780, V.clientWidth - 2 * parseFloat(getComputedStyle(V).paddingLeft))), H = 218, base = 184, px = W / 13, hueco = W < 500 ? 5 : 14, l = d.meses.map((m) => ({ m, p: partes(m), t: partes(m).reduce((s, x) => s + (x[0] || 0), 0) })), topes = tope ? d.meses.map((m) => m.incluye[tope]).filter((x) => x !== null) : [], maximo = Math.max(1, ...l.map((x) => x.t), ...topes) * 1.04, alto = (v) => v / maximo * 148, ti = tope && dato(cual).incluye[tope];
    return `<svg class="graf gasto-g" viewBox="0 0 ${W} ${H}" role="img" aria-label="${alt}. ${l.filter((x) => x.t).map((x) => `${largo(x.m.mes)}: ${n(x.t)} ${unidad}`).join(', ')}">
      ${ti ? `<line x1="0" x2="${W}" y1="${base - alto(ti)}" y2="${base - alto(ti)}" stroke="#8b92a3" stroke-dasharray="3 5"/>` : ''}<line x1="0" x2="${W}" y1="${base}" y2="${base}" stroke="#4b5160"/>
      ${l.map((x, i) => { let y = base; const X = i * px + hueco / 2, w = px - hueco, v = x.p.filter((z) => z[0] > 0); return `<g data-mes="${x.m.mes}" class="${x.m.mes === cual ? 'este' : ''}"><title>${largo(x.m.mes)}: ${x.t ? `${n(x.t)} ${unidad}` : 'sin lecturas'}</title><rect x="${i * px}" y="0" width="${px}" height="${H}" fill="transparent"/>${v.map((z, k) => { const h = Math.max(z[1] === ROJO ? 5 : 1.5, alto(z[0]) - (k ? 2 : 0)), r = k === v.length - 1 ? Math.min(4, h) : 0; y -= k ? 2 : 0; const s = `<path${z[1] === ROJO ? ' class="de-mas"' : ''} fill="${z[1]}" d="M${X} ${y}v${-(h - r)}q0 ${-r} ${r} ${-r}h${w - 2 * r}q${r} 0 ${r} ${r}v${h - r}z"/>`; y -= h; return s; }).join('')}${x.m.mes === cual && x.t ? `<text class="pico" x="${Math.min(W - 18, Math.max(18, i * px + px / 2))}" y="${y - 7}" text-anchor="middle">${n(x.t)}</text>` : ''}${px >= 44 || (12 - i) % 2 === 0 ? `<text x="${i * px + px / 2}" y="${H - 14}" text-anchor="middle">${mes(x.m.mes, { month: 'short' }).slice(0, 3)}</text>` : ''}</g>`; }).join('')}</svg>`;
  }
  const lineas = (q, m, v) => { const l = contra(q, m); return l.length ? `<ul class="contra">${l.map((c) => { const p = cambio(v, c.x); return `<li><span>${c.t}<small>${n(c.x)} ${MIDE[q]}</small></span><b class="${tono(p)}">${p > 0 ? '▲ ' : p < 0 ? '▼ ' : ''}${dice(p)}</b></li>`; }).join('')}</ul>` : ''; };
  const bloque = (q, m) => { const [t, s] = estado(q, m), v = m[q], dias = m.mes === hoy ? d.dias : diasDe(m.mes); return `<section class="gasto"><h2>${NOMBRE[q]}</h2>${v === null ? '<p class="nota">Este mes no tiene lecturas.</p>' : `<p class="num-g">${n(v)} <small>${MIDE[q]}</small></p>${q === 'agua' && v ? `<p class="nota al-dia">Son unos ${n(Math.round(v * 1000 / Math.max(1, dias) / 10) * 10)} litros al día.</p>` : ''}<p class="estado-g ${t}">${s}</p>`}
      ${m.incluye[q] === null ? '' : `<div class="leyenda"><span><i style="background:${AZUL}"></i>Incluido</span><span><i style="background:${ROJO}"></i>De más</span><span><i class="raya"></i>Hasta aquí incluye: ${n(m.incluye[q])} ${MIDE[q]}</span></div>`}${grafica((x) => [[(x[q] || 0) - x.excede[q].mas, AZUL], [x.excede[q].mas, ROJO]], MIDE[q], q, `${NOMBRE[q]} por mes`)}${v === null ? '' : lineas(q, m, v)}</section>`; };
  function todo() {
    const m = dato(cual), i = indice(), [t, h, s, x] = primero(m), red = m.baja === null && m.sube === null ? null : (m.baja || 0) + (m.sube || 0), antes = i ? (m.mes === hoy ? d.corte.mes : d.meses[i - 1]) : null, rantes = antes && antes.baja !== null ? antes.baja + (antes.sube || 0) : 0, corre = m.mes === hoy, primerMes = d.meses.indexOf(hay[0]);
    V.innerHTML = `<h1>Consumos</h1><p class="bajo">Lo que gasta tu departamento, mes por mes.</p>${d.ejemplo ? '<p class="nota prueba">Departamento de muestra: estos números son de ejemplo.</p>' : ''}
      <div class="mes-g"><button type="button" data-m="-1" aria-label="Mes anterior"${i <= primerMes ? ' disabled' : ''}>←</button><b aria-live="polite">${largo(m.mes)}${corre ? '<small>Va en curso</small>' : ''}</b><button type="button" data-m="1" aria-label="Mes siguiente"${i >= 12 ? ' disabled' : ''}>→</button></div>
      <div class="primero ${t}"><p><b>${h}</b></p><p>${s}</p>${x ? `<p>${x}</p>` : ''}</div>
      ${bloque('luz', m)}${bloque('agua', m)}
      <section class="gasto"><h2>Internet</h2>${red === null ? '<p class="nota">Este mes no tiene lecturas.</p>' : `<p class="num-g">${n(red)} <small>GB</small></p><p class="estado-g">Bajaste ${n(m.baja || 0)} GB y subiste ${n(m.sube || 0)} GB. Viene incluido: no se cobra aparte.</p>`}
      <div class="leyenda"><span><i style="background:${BAJA}"></i>Bajaste</span><span><i style="background:${SUBE}"></i>Subiste</span></div>${grafica((y) => [[y.baja, BAJA], [y.sube, SUBE]], 'GB', '', 'Internet por mes')}${red !== null && rantes ? `<ul class="contra"><li><span>${corre ? 'A estas alturas de' : 'Contra'} ${mes(d.meses[i - 1].mes)}<small>${n(rantes)} GB</small></span><b>${dice(cambio(red, rantes))}</b></li></ul>` : ''}</section>
      <details class="tabla-g"><summary>Ver todos los meses en una tabla</summary><div><table><thead><tr><th scope="col">Mes</th><th scope="col">Luz</th><th scope="col">Agua</th><th scope="col">Bajó</th><th scope="col">Subió</th><th scope="col">Excedente</th></tr></thead><tbody>${[...hay].reverse().map((y) => { const e = [y.excede.luz, y.excede.agua], c = e[0].total === null || e[1].total === null ? 'Falta precio' : pesos(e[0].total + e[1].total), z = (q) => (y[q] === null ? '' : `${n(y[q])} ${MIDE[q]}`); return `<tr><th scope="row">${mes(y.mes, { month: 'short', year: 'numeric' })}</th><td>${z('luz')}</td><td>${z('agua')}</td><td>${z('baja')}</td><td>${z('sube')}</td><td>${c}</td></tr>`; }).join('')}</tbody></table></div></details>
      ${d.actualizado && !d.ejemplo ? `<p class="nota">Última lectura: ${new Date(d.actualizado).toLocaleString('es-MX', { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit', timeZone: 'America/Monterrey' })}</p><p class="nota">Los excedentes se cobran al costo, como dice tu contrato.</p>` : '<p class="nota">Los excedentes se cobran al costo, como dice tu contrato.</p>'}`;
    const ve = (k) => { const y = scrollY, abierta = V.querySelector('.tabla-g').open; cual = k; todo(); V.querySelector('.tabla-g').open = abierta; scrollTo(0, y); };
    V.querySelectorAll('[data-m]').forEach((b) => { b.onclick = () => { const s2 = b.dataset.m; ve(d.meses[indice() + +s2].mes); const o = V.querySelector(`[data-m="${s2}"]`); (o.disabled ? V.querySelector('[data-m]:not(:disabled)') : o)?.focus({ preventScroll: true }); }; }); V.querySelectorAll('[data-mes]').forEach((g) => { g.onclick = () => hay.includes(dato(g.dataset.mes)) && ve(g.dataset.mes); });
  }
  todo();
}
