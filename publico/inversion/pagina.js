// ─────────────────────────────────────────────────────────────────────────────
//  INVERSIONISTA · la propuesta, los 240 meses y las cuentas. El administrador además mueve los números y da acceso.
//  Los montos llegan de /api/inversion; las fórmulas están en corrida.js. Aquí no hay ninguna cifra escrita.
// ─────────────────────────────────────────────────────────────────────────────
import { pide, esc } from '/forma.js';
import { menu } from '/menu.js';
import { MESES, corrida, inversion, presupuesto, nomina, rentaPara, inversionPara, salida, saleParejo, alFinal, tasa } from '/inversion/corrida.js';

const V = document.querySelector('#vista'), C = { tuyo: '#d9801a', iva: '#3987e5', sueldos: '#199e70', gastos: '#9085e9', operador: '#d55181' };
let D, G, yo, vista = 'propuesta', limpiar = () => {};
const pesos = (x) => (x < 0 ? '−$' : '$') + Math.round(Math.abs(x)).toLocaleString('en-US'), mill = (x) => `$${(x / 1e6).toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} millones`, corto = (x) => (x < 0 ? '−' : '') + (Math.abs(x) >= 1e6 ? `$${+(Math.abs(x) / 1e6).toFixed(1)} M` : `$${Math.round(Math.abs(x) / 1000)} mil`);
const pct = (x, d = 0) => (x * 100).toFixed(d) + '\u00a0%', anio = (m) => Math.ceil(m / 12), plural = (n, u, v) => n + ' ' + (n === 1 ? u : v);
const lleno = (p) => p.arranque.length + 1;                                              // primer mes con el edificio en su ocupación meta
const ANIOS = MESES / 12, cambia = () => (D.despues ?? D.parte) !== D.parte;                  // ¿el reparto cambia cuando se recupera la inversión?
const tabla = (cab, cuerpo, pie) => `<div class="tabla"><table><thead><tr>${cab.map((c) => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${cuerpo.map((f) => `<tr>${f.map((c, i) => i ? `<td>${c}</td>` : `<th scope="row">${c}</th>`).join('')}</tr>`).join('')}</tbody>${pie ? `<tfoot><tr>${pie.map((c, i) => i ? `<td>${c}</td>` : `<th scope="row">${c}</th>`).join('')}</tr></tfoot>` : ''}</table></div>`;
const marca = (c, t) => `<span class="llave"><i style="background:${c}"></i>${t}</span>`;

// ── Gráficas ────────────────────────────────────────────────────────────────
const escala = (max, n = 4) => { const b = max / n, p = 10 ** Math.floor(Math.log10(b)), s = [1, 2, 2.5, 5, 10].find((k) => k * p >= b) * p; return Array.from({ length: Math.ceil(max / s) + 1 }, (_, i) => i * s); };
const globo = (caja, x, html) => { const g = caja.querySelector('.globo'); if (html === null) { g.hidden = true; return; } g.innerHTML = html; g.hidden = false; const w = g.offsetWidth, vis = caja.scrollLeft; g.style.left = Math.max(vis + 4, Math.min(vis + caja.clientWidth - w - 4, x - w / 2)) + 'px'; };
// `alMover` recibe un índice y devuelve [x, html]; también se recorre con las flechas del teclado
function interactua(caja, svg, n, indice, alMover) {
  let i = -1; const guia = svg.querySelector('.guia'), pon = (k) => { i = Math.max(0, Math.min(n - 1, k)); const [x, html] = alMover(i); guia.setAttribute('x1', x); guia.setAttribute('x2', x); guia.style.display = ''; globo(caja, x, html); }, quita = () => { guia.style.display = 'none'; globo(caja, 0, null); };
  svg.onpointermove = svg.onpointerdown = (e) => pon(indice(e.clientX - svg.getBoundingClientRect().left)); svg.onpointerleave = quita; svg.onblur = quita;
  svg.onkeydown = (e) => { const p = { ArrowRight: 1, ArrowLeft: -1, PageDown: 12, PageUp: -12 }[e.key]; if (p) { e.preventDefault(); pon(i < 0 ? 0 : i + p); } };
}
const porAnio = (r) => Array.from({ length: ANIOS }, (_, a) => r.filas.slice(a * 12, a * 12 + 12).reduce((s, x) => ({ tuyo: s.tuyo + x.tuyo, iva: s.iva + x.iva, recibe: s.recibe + x.recibe }), { tuyo: 0, iva: 0, recibe: 0 }));
function barras(caja, r) {
  const f = porAnio(r), W = Math.max(330, caja.clientWidth), chico = W < 620, H = 300, L = 74, B = 30, T = 14, t = escala(Math.max(...f.map((x) => x.recibe))), max = t.at(-1), ab = (W - L) / f.length, y = (v) => T + (H - T - B) * (1 - v / max), an = Math.min(24, ab - (chico ? 3 : 8));
  const col = (x, v0, v1, c, punta) => { const h = y(v0) - y(v1); if (h < 0.5) return ''; const q = punta ? Math.min(4, an / 2, h) : 0; return `<path fill="${c}" d="M${x} ${y(v0)}V${y(v1) + q}q0 ${-q} ${q} ${-q}h${an - 2 * q}q${q} 0 ${q} ${q}V${y(v0)}z"/>`; };
  caja.innerHTML = `<svg width="${W}" height="${H}" tabindex="0" role="img" aria-label="Lo que recibes cada año durante ${ANIOS} años. La tabla completa está en Los ${MESES} meses.">${t.map((v) => `<line class="reja" x1="${L}" x2="${W}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 10}" y="${y(v) + 5}" text-anchor="end">${v ? corto(v) : '$0'}</text>`).join('')}
    ${f.map((x, i) => { const px = L + i * ab + (ab - an) / 2, hueco = x.iva > 0 ? max * 2 / (H - T - B) : 0; return col(px, 0, Math.max(0, x.tuyo), C.tuyo, !x.iva) + (x.iva > 0 && x.recibe > 0 ? col(px, Math.max(0, x.tuyo) + hueco, x.recibe, C.iva, true) : ''); }).join('')}
    ${f.map((_, a) => (chico ? (a + 1) % 5 && a : (a + 1) % 2 && a !== 0) ? '' : `<text x="${L + (a + .5) * ab}" y="${H - 8}" text-anchor="middle">${a ? a + 1 : 'Año 1'}</text>`).join('')}<line class="guia" y1="${T}" y2="${H - B}" style="display:none"/></svg><div class="globo" hidden></div>`;
  interactua(caja, caja.querySelector('svg'), f.length, (x) => Math.floor((x - L) / ab), (i) => { const x = f[i]; return [L + (i + .5) * ab, `<b>${pesos(x.recibe)}</b>En el año ${i + 1}, ${pesos(x.recibe / 12)} al mes<br>${marca(C.tuyo, 'Tu parte de la renta ' + pesos(x.tuyo))}${x.iva > 0 ? '<br>' + marca(C.iva, 'IVA de la obra ' + pesos(x.iva)) : ''}`]; });
}
function saldo(caja, r) {
  const obra = D.obra, fin = Math.max(MESES, r.pago ? Math.ceil(r.pago * 1.12) : 600), p = [[-obra, 0]]; const pon = r.pone;
  for (let m = 0; m <= obra; m += Math.max(1, obra / 12)) if (m) p.push([m - obra, -pon * m / obra]);
  if (p.at(-1)[0] !== 0) p.push([0, -pon]);
  const filas = fin > r.filas.length ? corrida(D, fin).filas : r.filas; for (let i = 0; i < Math.min(fin, filas.length); i++) p.push([i + 1, filas[i].acumulado - pon]);
  const W = Math.max(330, caja.clientWidth), chico = W < 620, H = chico ? 320 : 380, L = 74, R = 16, T = 34, B = 34, arriba = Math.max(p.at(-1)[1], pon * .12), y = (v) => T + (H - T - B) * (arriba - v) / (arriba + pon), x = (m) => L + (W - L - R) * (m + obra) / (fin + obra);
  const cero = y(0), linea = (q) => q.map((a, i) => (i ? 'L' : 'M') + x(a[0]).toFixed(1) + ' ' + y(a[1]).toFixed(1)).join(''), pago = r.pago, ti = escala(pon, 4).filter((v) => v <= pon), paso = [12, 24, 60, 120, 240].find((s) => (W - L - R) / ((fin) / s) > (chico ? 58 : 74)) || 240;
  const ult = p.find((a) => a[0] === MESES);
  caja.innerHTML = `<svg width="${W}" height="${H}" tabindex="0" role="img" aria-label="${pago ? `La inversión se termina de pagar en el mes ${pago}, año ${anio(pago)}` : 'Con estos números la inversión no se paga'}">
    <defs><clipPath id="neg"><rect x="0" y="${cero}" width="${W}" height="${H}"/></clipPath><clipPath id="posi"><rect x="0" y="0" width="${W}" height="${cero}"/></clipPath></defs>
    ${ti.map((v) => `<line class="${v ? 'reja' : 'cero'}" x1="${L}" x2="${W - R}" y1="${y(-v)}" y2="${y(-v)}"/><text x="${L - 10}" y="${y(-v) + 5}" text-anchor="end">${v ? corto(-v) : '$0'}</text>`).join('')}
    <rect class="diez" x="${x(0)}" y="${T}" width="${x(MESES) - x(0)}" height="${H - T - B}"/><text x="${x(0) + 6}" y="${T - 12}" class="t">${chico ? ANIOS + ' años' : `Los primeros ${ANIOS} años`}</text>
    <path d="${linea(p)}L${x(fin)} ${cero}L${x(-obra)} ${cero}z" fill="${C.iva}" opacity=".12" clip-path="url(#neg)"/><path d="${linea(p)}L${x(fin)} ${cero}z" fill="${C.tuyo}" opacity=".3" clip-path="url(#posi)"/>
    <path d="${linea(p)}" class="trazo" stroke="${C.iva}" clip-path="url(#neg)"/><path d="${linea(p)}" class="trazo" stroke="${C.tuyo}" clip-path="url(#posi)"/>
    ${Array.from({ length: Math.floor(fin / paso) + 1 }, (_, i) => i * paso).map((m) => `<text x="${x(m)}" y="${H - 8}" text-anchor="middle">${m ? 'Año ' + m / 12 : 'Abre'}</text>`).join('')}
    ${pago && pago <= MESES * 1.02 ? '' : `<circle class="punto" cx="${x(MESES)}" cy="${y(ult[1])}" r="5" fill="${C.iva}"/>`}
    ${pago ? `<circle class="punto" cx="${x(pago)}" cy="${cero}" r="6" fill="${C.tuyo}"/><text x="${Math.min(x(pago), W - R)}" y="${cero - 14}" text-anchor="end" class="t">Se paga: mes ${pago}, año ${anio(pago)}</text>` : ''}
    <line class="guia" y1="${T}" y2="${H - B}" style="display:none"/></svg><div class="globo" hidden></div>`;
  interactua(caja, caja.querySelector('svg'), p.length, (px) => { const m = (px - L) / (W - L - R) * (fin + obra) - obra; let k = 0, d = 1e9; p.forEach((a, i) => { const e = Math.abs(a[0] - m); if (e < d) { d = e; k = i; } }); return k; }, (i) => { const [m, v] = p[i]; return [x(m), m <= 0 ? `<b>${pesos(-v)}</b>Invertido, ${m === 0 ? 'al abrir' : plural(Math.round(-m), 'mes', 'meses') + ' antes de abrir'}` : `<b>${pesos(Math.abs(v))}</b>${v < 0 ? 'Falta por recuperar' : 'Ganado después de recuperar'}<br>Mes ${m}, año ${anio(m)}`]; });
}

// ── Vistas ──────────────────────────────────────────────────────────────────
const frase = (r) => {
  const f = r.filas[MESES - 1], q = f.acumulado / r.pone;
  if (r.pago && r.pago <= MESES) return `Tu inversión se termina de pagar en el <b>mes ${r.pago}</b>. De ahí en adelante, todo lo que recibes es ganancia.`;
  return `En los primeros ${MESES} meses recuperas <b>${pct(q)}</b> de lo que pusiste. ${r.pago ? `Al ritmo de esta corrida, tu inversión se termina de pagar en el <b>mes ${r.pago}, año ${anio(r.pago)}</b>.` : 'Con estos números la inversión no se termina de pagar.'} En todo ese tiempo recibes tu parte cada mes y el edificio sigue en tu patrimonio.`;
};
// Corto, mediano y largo plazo, y qué pasa si alguien quiere salir
function plazos(r) {
  const T = [[1, 5], [6, 10], [11, ANIOS]], suma = (a, b, f) => r.filas.slice(a * 12 - 12, b * 12).reduce((s, x) => s + f(x), 0), al = (a, b, f) => pesos(suma(a, b, f) / ((b - a + 1) * 12)), fondo = D.gastos.findIndex((g) => g.pct), sale = saleParejo(D, r), t = tasa(D, r, alFinal(D, r)), t0 = tasa(D, r, salida(D, r, MESES));
  const S = [3, 5, 10, 15, ANIOS].map((a) => { const m = a * 12, s = salida(D, r, m), g = r.filas[m - 1].acumulado; return [`Al terminar el año ${a}`, mill(g), mill(s), mill(g + s), pct((g + s) / r.pone)]; });
  return `<h2>Corto, mediano y largo plazo</h2>${tabla(['', ...T.map(([a, b]) => `Años ${a} a ${b}`)], [['Recibes al mes, en promedio', ...T.map(([a, b]) => al(a, b, (x) => x.recibe))], ['Llevas recuperado al final', ...T.map(([, b]) => pct(r.filas[b * 12 - 1].acumulado / r.pone))], ['Recibe el operador al mes, en promedio', ...T.map(([a, b]) => al(a, b, (x) => x.operador))], ...(fondo >= 0 ? [['Se aparta para renovar el edificio', ...T.map(([a, b]) => mill(suma(a, b, (x) => x.lista[fondo])))]] : [])])}
    <h2>Si quieres salir</h2><p class="lee">Cuando el edificio cumple dos años abierto puedes pedir tu liquidación: <b>${D.salida.veces} veces</b> lo que recibiste de utilidad en los últimos 12 meses. Sale de la misma renta, así que se paga por turnos y en hasta 48 mensualidades. También puedes venderle tu parte a alguien más, al precio que acuerden.</p>${tabla(['', 'Ya recibiste', 'Te liquidan con', 'Suma', 'Contra lo que pusiste'], S)}
    <p class="lee">Salir pronto cuesta: el precio depende de lo que el edificio gana, no de lo que costó. ${sale ? `Sales a mano desde el año ${anio(sale)}.` : `En ${ANIOS} años no llegas a salir a mano.`}</p>
    <h2>Cuánto rinde</h2><p class="lee">En ${ANIOS} años, ${t0 === null ? 'si te liquidan al final no recuperas todo' : `<b>${pct(t0, 1)}</b> al año si te liquidan al final`}${D.valor?.m2 && t !== null ? `, o <b>${pct(t, 1)}</b> al año si el edificio se vende a precio de la zona` : ''}. ${D.valor?.m2 ? `Para lo segundo usamos ${pesos(D.valor.precio)} por m² de hoy, que sube ${pct(D.valor.sube, 1)} al año. ` : ''}Es un negocio de largo plazo: paga cada mes y conserva el edificio, no es para ganar rápido.</p>`;
}
const confianza = (r, m) => `<h2>Tu dinero y el terreno los cuida un banco</h2><div class="razones"><div><h3>Un fideicomiso, no una promesa</h3><p>El terreno, el dinero y el edificio quedan a nombre de un fideicomiso que administra un banco. Nosotros no tocamos tu dinero: el banco le paga directo a cada proveedor.</p></div><div><h3>Revisado todos los días</h3><p>La plataforma de capitaltorreon.com compara lo que cobra el edificio con lo que llega al banco. Una vez al año lo revisa un auditor que no trabaja con nosotros.</p></div><div><h3>Con el terreno o sin él</h3><p>El dueño del terreno puede aportarlo y recibir su porcentaje, o los inversionistas lo compran. Cada quien tiene lo que puso, entre el total.</p></div><div><h3>Un extra comprometido</h3><p>El presupuesto es una estimación de buena fe. Si la obra sube, los inversionistas ponen hasta ${pct(D.colchon)} más. Las cuentas de esta página ya lo incluyen.</p></div></div>
      <h2>Solo o con otros</h2>${tabla(['', 'Pone cada quien', 'Recibe al mes', 'Su parte'], [1, 3, 6].map((n) => [n === 1 ? 'Una persona' : `${n} personas`, mill(r.pone / n), pesos(m.tuyo / n), pct(1 / n, n === 1 ? 0 : 1)]))}`;
const VER = {
  propuesta() {
    const r = corrida(D), m = r.filas[lleno(D) - 1], partes = [['Sueldos', m.sueldos, C.sueldos], ['Servicios y gastos', m.gastos - m.sueldos, C.gastos], ['Nosotros', m.operador, C.operador], ['Tú', m.tuyo, C.tuyo]].filter((x) => x[1] > 0);
    V.innerHTML = `<header class="abre"><img src="/fotos/portada-1400.webp" alt="El edificio al atardecer" width="1400" height="788"><div><h1>Un edificio que te paga cada mes.</h1><p>Tú pones el capital. Nosotros ponemos la idea, el proyecto, la obra y la operación. El ${pct(D.parte)} de la utilidad es tuyo${cambia() ? ` hasta que recuperas lo que pusiste. Después, el ${pct(D.despues)}` : ''}.</p></div></header>
      <dl class="cifras"><div class="gran"><dt>Tu parte, al mes</dt><dd>${pesos(m.tuyo)}</dd><p>Desde el mes ${m.m}, con ${pct(m.ocupacion)} de los departamentos rentados.${m.iva > 0 ? ` Además recuperas ${pesos(m.iva)} al mes del IVA de la obra.` : ''}</p></div><div><dt>Inviertes</dt><dd>${mill(r.pone)}</dd><p>El presupuesto completo más ${pct(D.colchon)} de colchón.</p></div><div><dt>Se paga</dt><dd>${r.pago ? (r.pago <= MESES ? 'Mes ' + r.pago : 'Año ' + anio(r.pago)) : 'No se paga'}</dd><p>${r.pago ? `Contado desde que abre el edificio${r.pago > MESES ? `. Es el mes ${r.pago}` : ''}.` : 'Con los números de esta corrida.'}</p></div></dl>
      <h2>Lo que recibes cada año</h2><p class="llaves">${marca(C.tuyo, 'Tu parte de la renta')}${D.iva.usar ? marca(C.iva, 'IVA de la obra que recuperas') : ''}</p><div class="graf" id="g1"></div><p class="pie-g"><a href="#meses">Ver los ${MESES} meses, uno por uno</a></p>
      <h2>Cuándo se paga tu inversión</h2><p class="lee">${frase(r)}</p><div class="graf" id="g2"></div><p class="pie-g">Primero se construye, ${D.obra} meses. Los ${MESES} meses empiezan cuando abre.</p>
      ${plazos(r)}
      <h2>A dónde va la renta de un mes</h2><p class="lee">Con ${pct(m.ocupacion)} rentado entran <b>${pesos(m.cobrado)}</b>. Primero se paga todo lo que cuesta operar. Lo que queda se reparte.</p>
      <div class="reparte" role="img" aria-label="${partes.map((x) => x[0] + ' ' + pct(x[1] / m.cobrado)).join(', ')}">${partes.map(([, v, c]) => `<i style="flex:${v};background:${c}"></i>`).join('')}</div><dl class="partes">${partes.map(([n, v, c]) => `<div><dt>${marca(c, n)}</dt><dd>${pesos(v)}</dd><p>${pct(v / m.cobrado)} de la renta</p></div>`).join('')}</dl><p class="pie-g"><a href="#cuentas">Ver cada sueldo y cada gasto</a></p>
      <h2>Tú inviertes. Lo demás es nuestro trabajo.</h2><div class="dos"><div><h3>Nosotros</h3><ul><li>Permisos, proyecto y dirección de la obra</li><li>Muebles, equipos y puesta en marcha</li><li>Lista de espera, contratos y cobranza</li><li>Personal, mantenimiento y proveedores</li><li>La plataforma donde ves cada ingreso y cada gasto</li></ul></div><div><h3>Tú</h3><ul><li>Pones el capital, conforme avanza la obra</li><li>Recibes el ${pct(D.parte)} de la utilidad cada mes${cambia() ? `, y el ${pct(D.despues)} cuando ya recuperaste todo` : ''}</li><li>Revisas las cuentas cuando quieras</li><li>El edificio y el terreno son de quienes aportan, según lo que puso cada quien</li></ul></div></div>
      ${confianza(r, m)}
      <h2>Por qué puedes confiar en la cuenta</h2><div class="razones"><div><h3>Ganamos si tú ganas</h3><p>Nuestro ${pct(1 - D.parte)} sale de la utilidad, después de pagar todos los gastos. Si un mes no hay utilidad, no cobramos.${cambia() ? ` Subimos al ${pct(1 - D.despues)} solo cuando ya te devolvimos todo.` : ''}</p></div><div><h3>Todo auditado</h3><p>La corrida ya incluye una auditoría externa al año, el seguro del edificio y un fondo para reponer muebles y equipos.</p></div><div><h3>Lista de espera</h3><p>Cuando alguien se va, otra persona ya está formada. Por eso la meta es rentar ${pct(D.ocupacion)} o más.</p></div><div><h3>${plural(D.garantia, 'mes', 'meses')} de garantía</h3><p>Cada departamento deja ${pesos(D.renta * D.garantia)}. Cubre el tiempo entre una persona y la siguiente. No se cuenta como ingreso porque se devuelve.</p></div></div>
      <p class="letra">Es una proyección con datos del ${new Date(D.fecha + 'T12:00').toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' })}, no una garantía de rendimiento. Los montos son antes de tu impuesto sobre la renta. La renta sube ${pct(D.alzas.renta, 1)} al año, los gastos ${pct(D.alzas.gastos, 1)} y los sueldos ${pct(D.alzas.sueldos, 1)}. La recuperación del IVA la confirma un fiscalista; el contrato del fideicomiso lo revisan la notaría y el banco antes de firmar.</p>`;
    const pinta = () => { barras(V.querySelector('#g1'), r); saldo(V.querySelector('#g2'), r); }; pinta();
    let an = innerWidth; const re = () => { if (innerWidth !== an) { an = innerWidth; pinta(); } }; addEventListener('resize', re); limpiar = () => removeEventListener('resize', re);
  },
  meses() {
    const r = corrida(D), f = r.filas.slice(0, MESES), extra = r.pago > MESES ? r.filas.slice(r.pago - 1, r.pago) : [], todas = [...f, ...extra], tope = Math.max(...f.map((x) => x.recibe));
    const fila = (n, v, c = '') => `<tr class="${c}"><th scope="row">${n}</th>${todas.map((x) => `<td${x.m === r.pago ? ' class="paga"' : ''}>${v(x)}</td>`).join('')}</tr>`, titulo = (t) => `<tr class="grupo"><th scope="rowgroup">${t}</th><td colspan="${todas.length}"></td></tr>`;
    V.innerHTML = `<h1>Los ${MESES} meses</h1><p class="bajo">${frase(r)}</p><div class="barra"><div class="filtros" aria-label="Ir a un año">${Array.from({ length: ANIOS }, (_, a) => `<button type="button" data-anio="${a}">Año ${a + 1}</button>`).join('')}${r.pago ? '<button type="button" data-pago>Cuando se paga</button>' : ''}</div><button type="button" class="boton quieto" id="baja">Descargar para Excel</button></div>
      <div class="larga" tabindex="0" role="region" aria-label="Tabla de ${MESES} meses, se recorre de izquierda a derecha"><table><thead><tr><th>Mes</th>${todas.map((x) => `<th scope="col" data-m="${x.m}"${x.m === r.pago ? ' class="paga"' : ''}>${x.m}<small>${x.m === r.pago ? 'Aquí se paga' : 'Año ' + anio(x.m)}</small></th>`).join('')}</tr></thead><tbody>
      ${fila('Recibes', (x) => `<span class="col"><i style="height:${Math.max(0, x.tuyo < 0 ? x.recibe : x.iva) / tope * 64}px;background:${C.iva}"></i><i style="height:${Math.max(0, x.tuyo) / tope * 64}px;background:${C.tuyo}"></i></span>${pesos(x.recibe)}`, 'fuerte')}
      ${fila('Llevas recuperado', (x) => `${pct(Math.max(0, x.acumulado) / r.pone, 1)}<span class="avance"><i style="width:${Math.max(0, Math.min(100, x.acumulado / r.pone * 100))}%"></i></span>`, 'fuerte')}
      ${titulo('Entra')}${fila('Departamentos rentados', (x) => pct(x.ocupacion))}${fila('Renta de cada uno', (x) => pesos(x.renta))}${fila('Renta cobrada', (x) => pesos(x.cobrado), 'suma')}
      ${titulo('Sale')}${fila('Sueldos y prestaciones', (x) => pesos(x.sueldos))}${D.gastos.map((g, i) => fila(esc(g.nombre), (x) => pesos(x.lista[i]))).join('')}${fila('Total de gastos', (x) => pesos(x.gastos), 'suma')}
      ${titulo('Se reparte')}${fila('Utilidad', (x) => pesos(x.utilidad), 'suma')}${cambia() ? fila('Qué parte es tuya', (x) => pct(x.parte)) : ''}${fila('Operador', (x) => pesos(x.operador))}${fila('Tu parte', (x) => pesos(x.tuyo))}${D.iva.usar ? fila('IVA de la obra que recuperas', (x) => pesos(x.iva)) : ''}
      ${titulo('Tu inversión')}${fila('Llevas recibido', (x) => pesos(x.acumulado))}${fila('Te falta por recuperar', (x) => pesos(x.falta))}</tbody></table></div><p class="letra">Mes 1 es cuando abre el edificio, después de ${D.obra} meses de obra.${f.some((x) => x.tuyo < 0) ? ' En los meses en que el edificio se va llenando, los gastos pueden ser más que la renta: ese faltante se resta de lo que recibes.' : ''} Es una proyección, no una garantía, y es antes de tu impuesto sobre la renta.</p>`;
    const t = V.querySelector('.larga'), va = (m) => { const c = t.querySelector(`[data-m="${m}"]`); t.scrollTo({ left: c.offsetLeft - t.querySelector('th').offsetWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
    V.querySelector('.barra').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.anio) va(b.dataset.anio * 12 + 1); if ('pago' in b.dataset) va(r.pago); if (b.id === 'baja') bajar(r, todas); };
  },
  cuentas() {
    const m = corrida(D).filas[lleno(D) - 1], tot = nomina(D), g0 = D.gastos.map((g) => g.pct ? m.cobrado * g.pct : g.monto), pre = presupuesto(D), gastos = tot + g0.reduce((s, x) => s + x, 0), gente = D.sueldos.reduce((s, x) => s + x.n, 0);
    const con = (n, nota) => `${esc(n)}${nota ? `<small>${esc(nota)}</small>` : ''}`;
    V.innerHTML = `<h1>Ingresos y gastos</h1><p class="bajo">Un mes normal del primer año, con ${pct(D.ocupacion)} rentado. Precios de hoy, sin IVA.</p>
      <h2>Lo que entra</h2>${tabla(['Concepto', 'Al mes'], [[con(`${D.deptos} departamentos de ${pesos(D.renta)}`, 'Si todos estuvieran rentados y al corriente'), pesos(D.deptos * D.renta)], [con(`Vacíos y sin pagar, ${pct(1 - D.ocupacion)}`), pesos(-D.deptos * D.renta * (1 - D.ocupacion))]], ['Renta cobrada', pesos(m.cobrado)])}
      <p class="lee">No se cuentan el mes de garantía, el café, la tienda ni la farmacia. Si alguno se renta, es ingreso extra.</p>
      <h2>Sueldos: ${gente} personas</h2>${tabla(['Puesto', 'Personas', 'Sueldo de cada una', 'Costo con prestaciones'], D.sueldos.map((s) => [con(s.puesto, s.nota), s.n, pesos(s.sueldo), pesos(s.n * s.sueldo * D.carga)]), ['Total', gente, '', pesos(tot)])}<p class="lee">Cada peso de sueldo cuesta ${D.carga.toFixed(2)} con IMSS, Infonavit, aguinaldo, vacaciones, impuesto sobre nómina y ausencias.</p>
      <h2>Servicios y gastos</h2>${tabla(['Concepto', 'Al mes'], D.gastos.map((g, i) => [con(g.nombre, g.nota), pesos(g0[i])]), ['Total', pesos(gastos - tot)])}
      <h2>Lo que queda</h2>${tabla(['Concepto', 'Al mes'], [['Renta cobrada', pesos(m.cobrado)], ['Sueldos y prestaciones', pesos(-tot)], ['Servicios y gastos', pesos(tot - gastos)], ['Utilidad', pesos(m.cobrado - gastos)], [`Operador, ${pct(1 - D.parte)}`, pesos(-m.operador)]], [`Tu parte, ${pct(D.parte)}`, pesos(m.tuyo)])}
      <h2>Tu inversión</h2>${tabla(['Concepto', 'Con IVA e imprevistos'], [...D.partidas.map(([n, v]) => [esc(n), pesos(v)]), ['Presupuesto', pesos(pre)], [`Colchón adicional, ${pct(D.colchon)}`, pesos(pre * D.colchon)]], ['Inversión total', pesos(inversion(D))])}`;
  },
  ajustar() {
    const campo = (n, k, v, o = {}) => `<label><span>${n}</span><input class="campo" type="number" inputmode="decimal" step="any" data-k="${k}" data-f="${o.f || 1}" value="${+(v * (o.f || 1)).toFixed(4)}" required></label>`;
    V.innerHTML = `<h1>Ajustar números</h1><p class="bajo">Mueve lo que quieras y mira el resultado. Nadie lo ve hasta que guardes. Esta sección y la de accesos solo las ves tú.</p><div class="resultado" id="res" role="status"></div>
      <h2>Qué haría falta para que se pague</h2><div id="falta"></div>
      <form id="aj"><h2>Renta y reparto</h2><div class="campos">${campo('Renta por departamento, sin IVA', 'renta', D.renta)}${campo('Departamentos', 'deptos', D.deptos)}${campo('Rentados, %', 'ocupacion', D.ocupacion, { f: 100 })}${campo('Parte del inversionista, %', 'parte', D.parte, { f: 100 })}${campo('Su parte cuando ya recuperó, %', 'despues', D.despues, { f: 100 })}${campo('Salida: veces la utilidad del año', 'salida.veces', D.salida.veces)}${campo('Sube la renta al año, %', 'alzas.renta', D.alzas.renta, { f: 100 })}${campo('Suben los gastos al año, %', 'alzas.gastos', D.alzas.gastos, { f: 100 })}${campo('Suben los sueldos al año, %', 'alzas.sueldos', D.alzas.sueldos, { f: 100 })}</div>
      <h2>Inversión</h2><div class="campos">${D.partidas.map((x, i) => campo(esc(x[0]), `partidas.${i}.1`, x[1])).join('')}${campo('Colchón adicional, %', 'colchon', D.colchon, { f: 100 })}${campo('IVA de la obra que se recupera', 'iva.obra', D.iva.obra)}${campo('Meses de obra', 'obra', D.obra)}<label class="si"><input type="checkbox" data-k="iva.usar"${D.iva.usar ? ' checked' : ''}><span>Contar la recuperación del IVA</span></label></div>
      <h2>Sueldos al mes</h2><div class="campos pares">${D.sueldos.map((s, i) => `<fieldset><legend>${esc(s.puesto)}</legend>${campo('Personas', `sueldos.${i}.n`, s.n)}${campo('Sueldo', `sueldos.${i}.sueldo`, s.sueldo)}</fieldset>`).join('')}</div><div class="campos">${campo('Costo por cada peso de sueldo', 'carga', D.carga)}</div>
      <h2>Servicios y gastos al mes</h2><div class="campos">${D.gastos.map((g, i) => g.pct ? campo(esc(g.nombre) + ', % de la renta', `gastos.${i}.pct`, g.pct, { f: 100 }) : campo(esc(g.nombre), `gastos.${i}.monto`, g.monto)).join('')}</div>
      <div class="acciones"><button class="boton" id="guarda">Guardar para la propuesta</button><button class="boton quieto" type="button" id="vuelve">Volver a lo guardado</button><span class="hecho" role="status"></span></div></form>`;
    const F = V.querySelector('#aj'), H = F.querySelector('.hecho');
    const calcula = () => {
      const r = corrida(D), m = r.filas[lleno(D) - 1], cambio = JSON.stringify(D) !== JSON.stringify(G), y1 = tasa(D, r, alFinal(D, r));
      V.querySelector('#res').innerHTML = `<div><b>${pesos(m.tuyo)}</b>al mes para el inversionista</div><div><b>${mill(r.pone)}</b>de inversión</div><div><b>${r.pago ? `Mes ${r.pago}` : 'No se paga'}</b>${r.pago ? `se paga, año ${anio(r.pago)}` : 'con estos números'}</div><div><b>${y1 === null ? 'Pierde' : pct(y1, 1)}</b>rinde al año en ${ANIOS} años, contando lo que vale el edificio${D.referencia?.tasa ? `. ${esc(D.referencia.nombre)}: ${pct(D.referencia.tasa, 1)}` : ''}</div>`;
      V.querySelector('#falta').innerHTML = `<div class="tabla"><table><thead><tr><th scope="col">Para que se pague en</th><th scope="col">Sube la renta a, con esta inversión</th><th scope="col">O baja la inversión a, con esta renta</th><th scope="col">Inversión por departamento</th></tr></thead><tbody>${[10, 15, 20].map((a) => { const q = rentaPara(D, a * 12), i = inversionPara(D, a * 12); return `<tr><th scope="row">${a} años</th><td>${q ? pesos(Math.ceil(q / 100) * 100) : 'No alcanza'}</td><td>${i ? mill(i) : 'No alcanza'}</td><td>${i ? pesos(Math.round(i / D.deptos / 1000) * 1000) : 'No alcanza'}</td></tr>`; }).join('')}</tbody></table></div>`;
      F.querySelector('#vuelve').disabled = !cambio;
    };
    let espera; F.oninput = (e) => {
      const el = e.target, k = el.dataset.k?.split('.'); if (!k) return; const v = el.type === 'checkbox' ? el.checked : el.value === '' ? NaN : +el.value / +el.dataset.f; if (Number.isNaN(v)) return;
      let o = D; for (const p of k.slice(0, -1)) o = o[p]; o[k.at(-1)] = v; H.textContent = ''; clearTimeout(espera); espera = setTimeout(calcula, 120);
    };
    F.onsubmit = async (e) => { e.preventDefault(); const b = F.querySelector('#guarda'); b.disabled = true; try { const { datos } = await pide('admin/inversion', D); G = datos; D = structuredClone(G); H.textContent = 'Guardado'; calcula(); } catch (x) { H.textContent = x.message; } b.disabled = false; };
    F.querySelector('#vuelve').onclick = () => { D = structuredClone(G); VER.ajustar(); };
    calcula();
  },
  async accesos() {
    V.innerHTML = '<h1>Accesos</h1><p class="bajo">Quién puede abrir esta propuesta. Entra con su cuenta de Google y no ve el tablero ni las solicitudes.</p><form id="da" class="da"><label><span>Correo del inversionista</span><input class="campo" type="email" name="correo" required maxlength="120" autocomplete="off"></label><button class="boton">Dar acceso</button></form><p class="falla" role="alert" hidden></p><div id="quien"></div>';
    const f = V.querySelector('#da'), falla = V.querySelector('.falla'), q = V.querySelector('#quien'); let l = [];
    const pinta = () => { q.innerHTML = l.length ? `<ul class="gente">${l.map((c) => `<li><b>${esc(c)}</b><button class="liga" type="button" data-c="${esc(c)}">Quitar acceso</button></li>`).join('')}</ul><p class="lee">Mándale esta liga: <b>${location.origin}/inversionista</b></p>` : '<p class="vacio">Nadie más tiene acceso todavía. Solo tú ves esta página.</p>'; };
    const hace = async (d) => { falla.hidden = true; try { const r = await pide('admin/acceso', d); l = l.filter((x) => x !== r.correo); if (!d.quitar) l.push(r.correo); pinta(); return true; } catch (e) { falla.textContent = e.message; falla.hidden = false; } };
    f.onsubmit = async (e) => { e.preventDefault(); if (await hace({ correo: f.correo.value })) f.reset(); }; q.onclick = (e) => { const b = e.target.closest('[data-c]'); if (b) hace({ correo: b.dataset.c, quitar: true }); };
    try { l = (await pide('admin/accesos')).accesos; if (vista === 'accesos') pinta(); } catch (e) { falla.textContent = e.message; falla.hidden = false; }
  },
};
function bajar(r, filas) {
  const c = [['Mes', 'Año', 'Ocupación', 'Renta por departamento', 'Renta cobrada', 'Sueldos y prestaciones', ...D.gastos.map((g) => g.nombre), 'Total de gastos', 'Utilidad', 'Operador', 'Tu parte', 'IVA recuperado', 'Recibes', 'Llevas recibido', 'Falta por recuperar'], ...filas.map((x) => [x.m, anio(x.m), x.ocupacion, x.renta, x.cobrado, x.sueldos, ...x.lista, x.gastos, x.utilidad, x.operador, x.tuyo, x.iva, x.recibe, x.acumulado, x.falta].map((v) => +v.toFixed(2)))];
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + c.map((f) => f.map((v) => typeof v === 'string' ? `"${v.replace(/"/g, '""')}"` : v).join(',')).join('\r\n')], { type: 'text/csv' })); a.download = 'corrida-inversionista.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
try {
  const r = await pide('inversion'); yo = r.yo; G = r.datos; D = structuredClone(G);
  const grupos = [{ l: [['propuesta', 'Propuesta', 'propuesta'], ['meses', `Los ${MESES} meses`, 'meses'], ['cuentas', 'Ingresos y gastos', 'cuentas']] }];
  if (yo.admin) grupos.push({ t: 'Solo tú', l: [['ajustar', 'Ajustar números', 'ajustar'], ['accesos', 'Accesos', 'accesos'], ['fideicomiso', 'Fideicomiso', 'banco', { href: '/fideicomiso' }], ['tablero', 'Tablero', 'tablero', { href: '/admin' }]] });
  // Lo que no se guardó se queda en «Ajustar»: la propuesta siempre enseña lo guardado
  menu({ yo, grupos, ver: (k) => { limpiar(); limpiar = () => {}; vista = k; D = structuredClone(G); VER[k](); } });
} catch (e) { if (e.estado === 401 || e.estado === 403) location.reload(); else V.innerHTML = `<h1>No pudimos abrir la propuesta</h1><p class="bajo">${esc(e.message)}</p>`; }
