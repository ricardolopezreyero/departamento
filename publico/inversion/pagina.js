// ─────────────────────────────────────────────────────────────────────────────
//  INVERSIONISTA · la propuesta, los 240 meses y las cuentas. El administrador además mueve los números y da acceso.
//  Los montos llegan de /api/inversion; las fórmulas están en corrida.js. Aquí no hay ninguna cifra escrita.
// ─────────────────────────────────────────────────────────────────────────────
import { pide, esc } from '/forma.js';
import { menu } from '/menu.js';
import { MESES, corrida, inversion, presupuesto, nomina, rentaPara, inversionPara, alFinal, tasa, valorEdificio } from '/inversion/corrida.js';
import { datos } from '/inversion/accionista.js';
import * as PR from '/propuesta.js';
import { CONTABLE, meses as estadoMeses, resultados, flujo } from '/inversion/estados.js';
import { C, pesos, mill, corto, pct, anio, plural, tabla, marca, escala, interactua, alCambiar } from '/graficas.js';

const V = document.querySelector('#vista');
let D, G, yo, vista = 'propuesta', limpiar = () => {};
const lleno = (p) => p.arranque.length + 1;                                              // primer mes con el edificio en su ocupación meta
const ANIOS = MESES / 12, cambia = () => (D.despues ?? D.parte) !== D.parte;                  // ¿el reparto cambia cuando se recupera la inversión?

// ── Gráficas ────────────────────────────────────────────────────────────────
const porAnio = (r) => Array.from({ length: ANIOS }, (_, a) => r.filas.slice(a * 12, a * 12 + 12).reduce((s, x) => ({ tuyo: s.tuyo + x.tuyo, iva: s.iva + x.iva, recibe: s.recibe + x.recibe }), { tuyo: 0, iva: 0, recibe: 0 }));
function barras(caja, r) {
  const f = porAnio(r), W = Math.max(330, caja.clientWidth), chico = W < 620, H = 300, L = 74, B = 30, T = 14, R = 10, t = escala(Math.max(...f.map((x) => x.recibe))), max = t.at(-1), ab = (W - L - R) / f.length, y = (v) => T + (H - T - B) * (1 - v / max), an = Math.min(24, ab - (chico ? 3 : 8));
  const col = (x, v0, v1, c, punta) => { const h = y(v0) - y(v1); if (h < 0.5) return ''; const q = punta ? Math.min(4, an / 2, h) : 0; return `<path fill="${c}" d="M${x} ${y(v0)}V${y(v1) + q}q0 ${-q} ${q} ${-q}h${an - 2 * q}q${q} 0 ${q} ${q}V${y(v0)}z"/>`; };
  caja.innerHTML = `<svg width="${W}" height="${H}" tabindex="0" role="img" aria-label="Lo que reciben los accionistas cada año durante ${ANIOS} años.${r.pago <= MESES ? ` En el año ${anio(r.pago)} recuperan lo que pusieron y cambia el reparto.` : ''} La tabla completa está en Los ${MESES} meses.">${t.map((v) => `<line class="reja" x1="${L}" x2="${W}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 10}" y="${y(v) + 5}" text-anchor="end">${v ? corto(v) : '$0'}</text>`).join('')}
    ${f.map((x, i) => { const px = L + i * ab + (ab - an) / 2, hueco = x.iva > 0 ? max * 2 / (H - T - B) : 0; return col(px, 0, Math.max(0, x.tuyo), C.tuyo, !x.iva) + (x.iva > 0 && x.recibe > 0 ? col(px, Math.max(0, x.tuyo) + hueco, x.recibe, C.iva, true) : ''); }).join('')}
    ${f.map((_, a) => (chico ? (a + 1) % 5 && a : (a + 1) % 2 && a !== 0) ? '' : `<text x="${L + (a + .5) * ab}" y="${H - 8}" text-anchor="middle">${a ? a + 1 : 'Año 1'}</text>`).join('')}${r.pago && r.pago <= MESES ? `<line x1="${L + (anio(r.pago) - .5) * ab}" x2="${L + (anio(r.pago) - .5) * ab}" y1="${T}" y2="${y(f[anio(r.pago) - 1].recibe) - 8}" stroke="#e8eaee" stroke-width="1.5" stroke-dasharray="6 5"/><text class="t" x="${L + (anio(r.pago) - .5) * ab - 10}" y="${T + 6}" text-anchor="end">Recuperan todo</text>` : ''}<line class="guia" y1="${T}" y2="${H - B}" style="display:none"/></svg><div class="globo" hidden></div>`;
  interactua(caja, caja.querySelector('svg'), f.length, (x) => Math.floor((x - L) / ab), (i) => { const x = f[i]; return [L + (i + .5) * ab, `<b>${pesos(x.recibe)}</b>En el año ${i + 1}, ${pesos(x.recibe / 12)} al mes<br>${marca(C.tuyo, 'De la renta ' + pesos(x.tuyo))}${x.iva > 0 ? '<br>' + marca(C.iva, 'IVA de la obra ' + pesos(x.iva)) : ''}`]; });
}

// ── Vistas ──────────────────────────────────────────────────────────────────
const frase = (r) => `Entre todos recuperan lo que pusieron ${r.pago ? `en el <b>mes ${r.pago}, año ${anio(r.pago)}</b>, con la pura renta${cambia() ? `. Hasta ahí reciben el ${pct(D.parte)} de la utilidad y después el ${pct(D.despues)}` : ''}` : 'solo si se vende el edificio'}. El edificio siempre es suyo.`;
// Solo la ve el administrador: qué pasa si se reparte de otra manera. La primera fila es la que está puesta
function repartos() {
  const mio = [D.parte, D.despues], otros = [[.9, .7], [.9, .6], [.9, .5], [1, .5], [1, .7], [1, .4]].filter((x) => Math.abs(x[0] - mio[0]) + Math.abs(x[1] - mio[1]) > 1e-6);
  const fila = ([parte, despues], i) => { const p = { ...D, parte, despues }, r = corrida(p), s = (a, b) => r.filas.slice(a, b).reduce((x, f) => x + f.operador, 0), t = tasa(p, r, alFinal(p, r)), n = `${pct(parte)} y luego ${pct(despues)}`; return [i ? n : `<b>${n}, el de hoy</b>`, t === null ? 'Pierde' : `<b>${pct(t, 1)}</b>`, r.pago ? `Año ${anio(r.pago)}` : 'No se recupera', r.pago ? pesos(s(0, r.pago) / r.pago) : pesos(s(0, MESES) / MESES), r.pago ? pesos(mesDe(p, r)) : '', mill(s(0, MESES))]; };
  return tabla(['Para los accionistas', 'Les rinde al año', 'Recuperan', 'Para nosotros al mes, antes', 'Para nosotros al mes, después', 'Para nosotros en 20 años'], [mio, ...otros].map(fila)) + '<p class="lee">Es la misma utilidad: lo que sube de un lado baja del otro. El reparto es igual para todos los accionistas.</p>';
}
const mesDe = (p, r) => corrida(p, r.pago + 12).filas.slice(r.pago, r.pago + 12).reduce((x, f) => x + f.operador, 0) / 12;
const VER = {
  propuesta() {
    const r = corrida(D), d = datos(D), m = r.filas[lleno(D) - 1], partes = [['Sueldos', m.sueldos, C.sueldos], ['Servicios y gastos', m.gastos - m.sueldos, C.gastos], ['Nosotros', m.operador, C.operador], ['Accionistas', m.tuyo, C.tuyo]].filter((x) => x[1] > 0);
    V.innerHTML = `<header class="abre"><img src="/fotos/portada-real-1400.webp" alt="El edificio al anochecer" width="1400" height="788"><div><h1>Un edificio que te paga cada mes.</h1><p>De uno a cuatro socios ponen el dinero. Nosotros, la idea, el proyecto, la tecnología y la operación. Un solo contrato, con las mismas reglas para todos.</p></div></header>
      ${PR.cifras(d)}${PR.pasos(d)}${PR.cuantos(d)}
      <h2>Lo que reciben cada año, entre todos</h2><p class="llaves">${marca(C.tuyo, 'Su parte de la renta')}${D.iva.usar ? marca(C.iva, 'IVA de la obra que se recupera') : ''}</p><div class="graf" id="g1"></div><p class="pie-g"><a href="#meses">Ver los ${MESES} meses, uno por uno</a></p>
      <h2>A dónde va la renta de un mes</h2><p class="lee">Con ${pct(m.ocupacion)} rentado entran <b>${pesos(m.cobrado)}</b>. Primero se paga todo lo que cuesta operar. Lo que queda se reparte.</p>
      <div class="reparte" role="img" aria-label="${partes.map((x) => x[0] + ' ' + pct(x[1] / m.cobrado)).join(', ')}">${partes.map(([, v, c]) => `<i style="flex:${v};background:${c}"></i>`).join('')}</div><dl class="partes">${partes.map(([n, v, c]) => `<div><dt>${marca(c, n)}</dt><dd>${pesos(v)}</dd><p>${pct(v / m.cobrado)} de la renta</p></div>`).join('')}</dl><p class="pie-g"><a href="#cuentas">Ver cada sueldo y cada gasto</a></p>
      ${PR.cuerpo(d)}${PR.letra(d)}`;
    const cal = PR.socios(V.querySelector('#socios'), d), pinta = () => barras(V.querySelector('#g1'), r); pinta();
    limpiar = alCambiar(() => { pinta(); cal(); });
  },
  meses() {
    const r = corrida(D), f = r.filas.slice(0, MESES), extra = r.pago > MESES ? r.filas.slice(r.pago - 1, r.pago) : [], todas = [...f, ...extra], tope = Math.max(...f.map((x) => x.recibe));
    const fila = (n, v, c = '') => `<tr class="${c}"><th scope="row">${n}</th>${todas.map((x) => `<td${x.m === r.pago ? ' class="paga"' : ''}>${v(x)}</td>`).join('')}</tr>`, titulo = (t) => `<tr class="grupo"><th scope="rowgroup">${t}</th><td colspan="${todas.length}"></td></tr>`;
    V.innerHTML = `<h1>Los ${MESES} meses</h1><p class="bajo">${frase(r)}</p><div class="barra"><div class="filtros" aria-label="Ir a un año">${Array.from({ length: ANIOS }, (_, a) => `<button type="button" data-anio="${a}">Año ${a + 1}</button>`).join('')}${r.pago ? '<button type="button" data-pago>Cuando recuperan</button>' : ''}</div><button type="button" class="boton quieto" id="baja">Descargar para Excel</button></div>
      <div class="larga" tabindex="0" role="region" aria-label="Tabla de ${MESES} meses, se recorre de izquierda a derecha"><table><thead><tr><th>Mes</th>${todas.map((x) => `<th scope="col" data-m="${x.m}"${x.m === r.pago ? ' class="paga"' : ''}>${x.m}<small>${x.m === r.pago ? 'Aquí recuperan' : 'Año ' + anio(x.m)}</small></th>`).join('')}</tr></thead><tbody>
      ${fila('Reciben los accionistas', (x) => `<span class="col"><i style="height:${Math.max(0, x.tuyo < 0 ? x.recibe : x.iva) / tope * 64}px;background:${C.iva}"></i><i style="height:${Math.max(0, x.tuyo) / tope * 64}px;background:${C.tuyo}"></i></span>${pesos(x.recibe)}`, 'fuerte')}
      ${fila('Llevan recuperado', (x) => `${pct(Math.max(0, x.acumulado) / r.pone, 1)}<span class="avance"><i style="width:${Math.max(0, Math.min(100, x.acumulado / r.pone * 100))}%"></i></span>`, 'fuerte')}
      ${titulo('Entra')}${fila('Departamentos rentados', (x) => pct(x.ocupacion))}${fila('Renta de cada uno', (x) => pesos(x.renta))}${fila('Renta cobrada', (x) => pesos(x.cobrado), 'suma')}
      ${titulo('Sale')}${fila('Sueldos y prestaciones', (x) => pesos(x.sueldos))}${D.gastos.map((g, i) => fila(esc(g.nombre), (x) => pesos(x.lista[i]))).join('')}${fila('Total de gastos', (x) => pesos(x.gastos), 'suma')}
      ${titulo('Se reparte')}${fila('Utilidad', (x) => pesos(x.utilidad), 'suma')}${cambia() ? fila('Qué parte es de los accionistas', (x) => pct(x.parte)) : ''}${fila('Capital Torreón', (x) => pesos(x.operador))}${fila('Accionistas', (x) => pesos(x.tuyo))}${D.iva.usar ? fila('IVA de la obra que se recupera', (x) => pesos(x.iva)) : ''}
      ${titulo('Lo que pusieron')}${fila('Llevan recibido', (x) => pesos(x.acumulado))}${fila('Falta por recuperar', (x) => pesos(x.falta))}${D.valor?.m2 ? titulo('El edificio') + fila('Lo que vale', (x) => pesos(valorEdificio(D, x.m))) + fila('Renta recibida más edificio', (x) => pesos(x.acumulado + valorEdificio(D, x.m)), 'suma') : ''}</tbody></table></div><p class="letra">Mes 1 es cuando abre el edificio, después de ${D.obra} meses de obra.${f.some((x) => x.tuyo < 0) ? ' En los meses en que el edificio se va llenando, los gastos pueden ser más que la renta: ese faltante se resta de lo que reciben.' : ''} Es una proyección, no una garantía, y es antes de tu impuesto sobre la renta.</p>`;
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
      <h2>Lo que queda</h2>${tabla(['Concepto', 'Al mes'], [['Renta cobrada', pesos(m.cobrado)], ['Sueldos y prestaciones', pesos(-tot)], ['Servicios y gastos', pesos(tot - gastos)], ['Utilidad', pesos(m.cobrado - gastos)], [`Capital Torreón, ${pct(1 - D.parte)}`, pesos(-m.operador)]], [`Accionistas, ${pct(D.parte)}`, pesos(m.tuyo)])}
      <h2>La inversión</h2>${tabla(['Concepto', 'Con IVA e imprevistos'], [...D.partidas.map(([n, v]) => [esc(n), pesos(v)]), ['Presupuesto', pesos(pre)], ...(D.usa ?? D.colchon) > 0 ? [[`Colchón adicional, ${pct(D.usa ?? D.colchon)}`, pesos(pre * (D.usa ?? D.colchon))]] : [], ...(D.iva.regresa ? [['IVA que se devuelve durante la obra y se vuelve a usar', pesos(corrida(D).pone - pre * (1 + (D.usa ?? D.colchon)))]] : [])], ['Hay que juntar', pesos(corrida(D).pone)])}<p class="lee">Lo máximo que se comprometen a poner, con todo el colchón: <b>${pesos(inversion(D))}</b>.</p>`;
  },
  ajustar() {
    const campo = (n, k, v, o = {}) => `<label><span>${n}</span><input class="campo" type="number" inputmode="decimal" step="any" data-k="${k}" data-f="${o.f || 1}" value="${+(v * (o.f || 1)).toFixed(4)}" required></label>`;
    V.innerHTML = `<h1>Ajustar números</h1><p class="bajo">Mueve lo que quieras y mira el resultado. Nadie lo ve hasta que guardes. Esta sección y la de accesos solo las ves tú.</p><div class="resultado" id="res" role="status"></div>
      <h2>Si repartimos de otra manera</h2><div id="vias"></div><h2>Qué haría falta para que se pague</h2><div id="falta"></div>
      <form id="aj"><h2>Renta y reparto</h2><div class="campos">${campo('Renta por departamento, sin IVA', 'renta', D.renta)}${campo('Departamentos', 'deptos', D.deptos)}${campo('Rentados, %', 'ocupacion', D.ocupacion, { f: 100 })}${campo('Parte de los accionistas, %', 'parte', D.parte, { f: 100 })}${campo('Su parte cuando ya recuperó, %', 'despues', D.despues, { f: 100 })}${campo('Salida: veces la utilidad del año', 'salida.veces', D.salida.veces)}${campo('Sube la renta al año, %', 'alzas.renta', D.alzas.renta, { f: 100 })}${campo('Suben los gastos al año, %', 'alzas.gastos', D.alzas.gastos, { f: 100 })}${campo('Suben los sueldos al año, %', 'alzas.sueldos', D.alzas.sueldos, { f: 100 })}</div>
      <h2>Inversión</h2><div class="campos">${D.partidas.map((x, i) => campo(esc(x[0]), `partidas.${i}.1`, x[1])).join('')}${campo('Colchón adicional, %', 'colchon', D.colchon, { f: 100 })}${campo('IVA de la obra que se recupera', 'iva.obra', D.iva.obra)}${campo('El IVA regresa a los, meses (0: se acredita con la renta)', 'iva.regresa', D.iva.regresa || 0)}${campo('Colchón que sí se gasta en la cuenta, %', 'usa', D.usa ?? D.colchon, { f: 100 })}${campo('Meses de obra', 'obra', D.obra)}<label class="si"><input type="checkbox" data-k="iva.usar"${D.iva.usar ? ' checked' : ''}><span>Contar la recuperación del IVA</span></label></div>
      <h2>Valor del edificio</h2><div class="campos">${campo('Metros que se venden', 'valor.m2', D.valor.m2)}${campo('Precio por m² de hoy', 'valor.precio', D.valor.precio)}${campo('Sube al año, %', 'valor.sube', D.valor.sube, { f: 100 })}</div>
      <h2>Contabilidad</h2><div class="campos">${campo('Terreno, no se deprecia', 'contable.terreno', D.contable.terreno)}${campo('Vida del edificio, años', 'contable.edificio', D.contable.edificio)}${campo('Vida de los muebles, años', 'contable.muebles', D.contable.muebles)}${campo('Se renuevan muebles cada, años', 'contable.renueva', D.contable.renueva)}${campo('ISR estimado, %', 'contable.isr', D.contable.isr, { f: 100 })}</div>
      <h2>Sueldos al mes</h2><div class="campos pares">${D.sueldos.map((s, i) => `<fieldset><legend>${esc(s.puesto)}</legend>${campo('Personas', `sueldos.${i}.n`, s.n)}${campo('Sueldo', `sueldos.${i}.sueldo`, s.sueldo)}</fieldset>`).join('')}</div><div class="campos">${campo('Costo por cada peso de sueldo', 'carga', D.carga)}</div>
      <h2>Servicios y gastos al mes</h2><div class="campos">${D.gastos.map((g, i) => g.pct ? campo(esc(g.nombre) + ', % de la renta', `gastos.${i}.pct`, g.pct, { f: 100 }) : campo(esc(g.nombre), `gastos.${i}.monto`, g.monto)).join('')}</div>
      <div class="acciones"><button class="boton" id="guarda">Guardar para la propuesta</button><button class="boton quieto" type="button" id="vuelve">Volver a lo guardado</button><span class="hecho" role="status"></span></div></form>`;
    const F = V.querySelector('#aj'), H = F.querySelector('.hecho');
    const calcula = () => {
      const r = corrida(D), m = r.filas[lleno(D) - 1], cambio = JSON.stringify(D) !== JSON.stringify(G), y1 = tasa(D, r, alFinal(D, r));
      V.querySelector('#res').innerHTML = `<div><b>${pesos(m.tuyo)}</b>al mes para los accionistas</div><div><b>${mill(r.pone)}</b>de inversión</div><div><b>${r.pago ? `Mes ${r.pago}` : 'No se paga'}</b>${r.pago ? `se paga, año ${anio(r.pago)}` : 'con estos números'}</div><div><b>${y1 === null ? 'Pierde' : pct(y1, 1)}</b>rinde al año en ${ANIOS} años, contando lo que vale el edificio${D.referencia?.tasa ? `. ${esc(D.referencia.nombre)}: ${pct(D.referencia.tasa, 1)}` : ''}</div>`;
      V.querySelector('#vias').innerHTML = repartos();
      V.querySelector('#falta').innerHTML = `<div class="tabla"><table><thead><tr><th scope="col">Para que se pague en</th><th scope="col">Sube la renta a, con esta inversión</th><th scope="col">O baja la inversión a, con esta renta</th><th scope="col">Inversión por departamento</th></tr></thead><tbody>${[10, 15, 20].map((a) => { const q = rentaPara(D, a * 12), i = inversionPara(D, a * 12); return `<tr><th scope="row">${a} años</th><td>${q ? pesos(Math.ceil(q / 100) * 100) : 'No alcanza'}</td><td>${i ? mill(i) : 'No alcanza'}</td><td>${i ? pesos(Math.round(i / D.deptos / 1000) * 1000) : 'No alcanza'}</td></tr>`; }).join('')}</tbody></table></div>`;
      F.querySelector('#vuelve').disabled = !cambio;
    };
    let espera; F.oninput = (e) => {
      const el = e.target, k = el.dataset.k?.split('.'); if (!k) return; const v = el.type === 'checkbox' ? el.checked : el.value === '' ? NaN : +el.value / +el.dataset.f; if (Number.isNaN(v)) return;
      let o = D; for (const p of k.slice(0, -1)) o = o[p]; o[k.at(-1)] = v; H.textContent = ''; clearTimeout(espera); espera = setTimeout(calcula, 120);
    };
    F.onsubmit = async (e) => { e.preventDefault(); const b = F.querySelector('#guarda'); b.disabled = true; try { const { datos } = await pide('admin/inversion', D); G = datos; G.contable = { ...CONTABLE, ...G.contable }; D = structuredClone(G); H.textContent = 'Guardado'; calcula(); } catch (x) { H.textContent = x.message; } b.disabled = false; };
    F.querySelector('#vuelve').onclick = () => { D = structuredClone(G); VER.ajustar(); };
    calcula();
  },
  resultados() { estado('resultados'); },
  flujo() { estado('flujo'); },
  async accesos() {
    V.innerHTML = '<h1>Accesos</h1><p class="bajo">Quién puede abrir esta propuesta. Entra con su cuenta de Google y no ve el tablero ni las solicitudes.</p><form id="da" class="da"><label><span>Correo del inversionista</span><input class="campo" type="email" name="correo" required maxlength="120" autocomplete="off"></label><button class="boton">Dar acceso</button></form><p class="falla" role="alert" hidden></p><div id="quien"></div>';
    const f = V.querySelector('#da'), falla = V.querySelector('.falla'), q = V.querySelector('#quien'); let l = [];
    const pinta = () => { q.innerHTML = l.length ? `<ul class="gente">${l.map((c) => `<li><b>${esc(c)}</b><button class="liga" type="button" data-c="${esc(c)}">Quitar acceso</button></li>`).join('')}</ul><p class="lee">Mándale esta liga: <b>${location.origin}/inversionista</b></p>` : '<p class="vacio">Nadie más tiene acceso todavía. Solo tú ves esta página.</p>'; };
    const hace = async (d) => { falla.hidden = true; try { const r = await pide('admin/acceso', d); l = l.filter((x) => x !== r.correo); if (!d.quitar) l.push(r.correo); pinta(); return true; } catch (e) { falla.textContent = e.message; falla.hidden = false; } };
    f.onsubmit = async (e) => { e.preventDefault(); if (await hace({ correo: f.correo.value })) f.reset(); }; q.onclick = (e) => { const b = e.target.closest('[data-c]'); if (b) hace({ correo: b.dataset.c, quitar: true }); };
    try { l = (await pide('admin/accesos')).accesos; if (vista === 'accesos') pinta(); } catch (e) { falla.textContent = e.message; falla.hidden = false; }
  },
};
// ── Estado de resultados y flujo de efectivo ────────────────────────────────
// En pantalla, una tabla que se recorre, en pesos. En papel, dos tablas de años en hoja acostada, en miles de pesos
const DICE = {
  resultados: ['Estado de resultados', 'Lo que gana el edificio cada año. La depreciación se resta, pero no es dinero que sale: es lo que se van gastando el edificio y los muebles.'],
  flujo: ['Flujo de efectivo', 'El dinero que entra y sale, desde el primer mes de obra. Lo que queda en caja no se reparte: son las garantías, que se devuelven, y el fondo para renovar muebles.'],
};
let porque = 'anio';
function supuestos(k) {
  const c = { ...CONTABLE, ...D.contable }, a = D.alzas;
  return k === 'resultados' ? [`${D.deptos} departamentos de ${pesos(D.renta)} más IVA, con ${pct(D.ocupacion)} rentado desde el mes ${lleno(D)}. La renta sube ${pct(a.renta, 1)} al año, los gastos ${pct(a.gastos, 1)} y los sueldos ${pct(a.sueldos, 1)}.`,
    `El edificio se deprecia en ${c.edificio} años y los muebles en ${c.muebles}. El terreno no se deprecia. Son nuestra estimación; la fija el contador.`, `Cada ${c.renueva} años se renuevan muebles y equipos con lo que juntó el fondo. No se resta como gasto: se deprecia.`,
    `El ISR estimado usa ${pct(c.isr)} y lo que la ley deja deducir al año: ${pct(c.fiscalEdificio)} del edificio y ${pct(c.fiscalMuebles)} de los muebles. Las pérdidas de un año se restan en los siguientes. Cada accionista paga el suyo según su régimen; lo confirma un fiscalista.`, 'No incluye los $3,333 de la lista de espera, ni que el edificio se venda.']
    : [`La obra dura ${D.obra} meses y se paga en partes iguales. El terreno aparece como aportación y como inversión: no se mueve dinero.`, `Montos de operación sin IVA. ${D.iva.usar && D.iva.regresa ? `El IVA de la obra se pide en devolución y llega ${D.iva.regresa} meses después; lo confirma un fiscalista.` : ''}`, `Lo que se reparte es antes del ISR de cada accionista.`, `Las garantías se cuentan a la renta de apertura.`, 'No incluye los $3,333 de la lista de espera, ni que el edificio se venda.'];
}
function estado(k) {
  const x = estadoMeses(D), hace = { resultados, flujo }[k], [t, dice] = DICE[k], anual = hace(D, 'anio', x), v = (n, i) => anual.filas.find((f) => f.n.startsWith(n)).v[i], obra = anual.cols.findIndex((c) => c === 'Año 1');
  const cif = k === 'resultados' ? [['Renta del año 2', 'Renta cobrada', 1, 'El primer año completo con el edificio lleno.'], ['Utilidad antes de ISR, año 2', 'Utilidad antes de ISR', 1, v('Utilidad antes de ISR', 0) < 0 ? `El año 1 cierra en ${pesos(v('Utilidad antes de ISR', 0))}: el edificio se está llenando y la depreciación se resta completa.` : 'Ya restada la depreciación.'], [`Utilidad antes de ISR, año ${ANIOS}`, 'Utilidad antes de ISR', ANIOS - 1, 'Sin contar lo que subió el edificio.']]
    : [['Se reparte en el año 2', null, obra + 1, 'A todos los accionistas, antes de su ISR.'], ['Se reparte en el año 10', null, obra + 9, 'Antes de que recuperen lo que pusieron.'], ['Queda en caja en el año 20', 'Al cierre', obra + ANIOS - 1, 'Garantías y fondo para renovar. No es utilidad.']];
  const reparte = (i) => -anual.filas.filter((f) => f.n.startsWith('Se reparte')).reduce((s, f) => s + f.v[i], 0), W = (f) => `<th scope="${f.t === 'grupo' ? 'rowgroup' : 'row'}">${esc(f.n)}</th>`;
  const larga = (e) => `<table><thead><tr><th>${porque === 'mes' ? 'Mes' : 'Pesos'}</th>${e.cols.map((c) => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${e.filas.map((f) => `<tr class="${{ grupo: 'grupo', suma: 'suma', total: 'suma tot' }[f.t] || ''}">${W(f)}${f.v ? f.v.map((y) => `<td>${pesos(y)}</td>`).join('') : `<td colspan="${e.cols.length}"></td>`}</tr>`).join('')}</tbody></table>`;
  const miles = (y) => { const n = Math.round(Math.abs(y) / 1000); return n ? (y < 0 ? `(${n.toLocaleString('en-US')})` : n.toLocaleString('en-US')) : '—'; }, mitad = obra + 10, papel = (a, b, total) => `<table class="hoja${k === 'resultados' ? ' ancha' : ''}"><thead><tr><th>Miles de pesos</th>${anual.cols.slice(a, b).map((c) => `<th>${c.replace('Obra', 'Obra,<br>meses')}</th>`).join('')}${total ? '<th>Total</th>' : ''}</tr></thead><tbody>${anual.filas.map((f) => `<tr class="${f.t || ''}">${W(f)}${f.v ? f.v.slice(a, b).map((y) => `<td>${miles(y)}</td>`).join('') + (total ? `<td>${f.saldo ? '' : miles(f.v.reduce((s, y) => s + y, 0))}</td>` : '') : `<td colspan="${b - a + (total ? 1 : 0)}"></td>`}</tr>`).join('')}</tbody></table>`;
  const dia = new Date(D.fecha + 'T12:00').toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' }), notas = supuestos(k).map((s) => `<li>${s}</li>`).join('');
  V.innerHTML = `<div class="pantalla"><h1>${t} proyectado</h1><p class="bajo">${dice}</p><dl class="cifras tres-c">${cif.map(([n, f, i, p]) => `<div><dt>${n}</dt><dd>${pesos(f ? v(f, i) : reparte(i))}</dd><p>${p}</p></div>`).join('')}</dl>
    <div class="barra"><div class="filtros" role="group" aria-label="Cómo verlo">${[['anio', 'Por año'], ['mes', 'Por mes']].map(([q, n]) => `<button type="button" data-por="${q}" aria-pressed="${porque === q}">${n}</button>`).join('')}</div><div class="acc"><button type="button" class="boton quieto" id="pdf">Guardar en PDF</button><button type="button" class="boton quieto" id="baja">Descargar para Excel</button></div></div>
    <div class="larga est" tabindex="0" role="region" aria-label="${t}, se recorre de izquierda a derecha"></div><h2>De dónde salen los números</h2><ul class="notas">${notas}</ul><p class="letra">Es una proyección con datos del ${dia}, no una garantía de rendimiento ni un estado financiero auditado.</p></div>
    <div class="papel est-p"><header><p><b>Departamento Ideal · SL01</b><span>Datos del ${dia}</span></p><h1>${t} proyectado</h1></header>${papel(0, mitad, false)}<div class="salto"></div><header><p><b>Departamento Ideal · SL01</b><span>Datos del ${dia}</span></p><h1>${t} proyectado, años 11 a ${ANIOS}</h1></header>${papel(mitad, anual.cols.length, true)}<ul class="notas">${notas}<li>El total suma ${obra ? `la obra y los ${ANIOS} años` : `los ${ANIOS} años`}. Los montos entre paréntesis se restan.</li><li>Es una proyección, no una garantía de rendimiento ni un estado financiero auditado.</li></ul></div>`;
  const caja = V.querySelector('.larga'), pinta = () => { caja.innerHTML = larga(porque === 'anio' ? anual : hace(D, 'mes', x)); caja.scrollLeft = 0; V.querySelectorAll('[data-por]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.por === porque)); }; pinta();
  V.querySelector('.barra').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.por) { porque = b.dataset.por; pinta(); } if (b.id === 'pdf') print(); if (b.id === 'baja') { const q = porque === 'anio' ? anual : hace(D, 'mes', x); csv([['Pesos', ...q.cols], ...q.filas.map((f) => [f.n, ...(f.v || []).map((y) => Math.round(y * 100) / 100)])], `${t.toLowerCase().replaceAll(' ', '-')}-por-${porque === 'anio' ? 'año' : 'mes'}.csv`); } };
}
const csv = (c, nombre) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\uFEFF' + c.map((f) => f.map((v) => typeof v === 'string' ? `"${v.replace(/"/g, '""')}"` : v).join(',')).join('\r\n')], { type: 'text/csv' })); a.download = nombre; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
function bajar(r, filas) {
  const c = [['Mes', 'Año', 'Ocupación', 'Renta por departamento', 'Renta cobrada', 'Sueldos y prestaciones', ...D.gastos.map((g) => g.nombre), 'Total de gastos', 'Utilidad', 'Capital Torreón', 'Accionistas', 'IVA recuperado', 'Reciben', 'Llevan recibido', 'Falta por recuperar', 'Vale el edificio'], ...filas.map((x) => [x.m, anio(x.m), x.ocupacion, x.renta, x.cobrado, x.sueldos, ...x.lista, x.gastos, x.utilidad, x.operador, x.tuyo, x.iva, x.recibe, x.acumulado, x.falta, valorEdificio(D, x.m)].map((v) => +v.toFixed(2)))];
  csv(c, 'corrida-inversionista.csv');
}
try {
  const r = await pide('inversion'); yo = r.yo; G = r.datos; G.contable = { ...CONTABLE, ...G.contable }; D = structuredClone(G);
  const grupos = [{ l: [['propuesta', 'Propuesta', 'propuesta'], ['meses', `Los ${MESES} meses`, 'meses'], ['cuentas', 'Ingresos y gastos', 'cuentas'], ['resultados', 'Estado de resultados', 'estado'], ['flujo', 'Flujo de efectivo', 'flujo']] }];
  if (yo.admin) grupos.push({ t: 'Solo tú', l: [['ajustar', 'Ajustar números', 'ajustar'], ['accesos', 'Accesos', 'accesos'], ['fideicomiso', 'Fideicomiso', 'banco', { href: '/fideicomiso' }], ['tablero', 'Tablero', 'tablero', { href: '/admin' }]] });
  // Lo que no se guardó se queda en «Ajustar»: la propuesta siempre enseña lo guardado
  menu({ yo, grupos, ver: (k) => { limpiar(); limpiar = () => {}; vista = k; D = structuredClone(G); VER[k](); } });
} catch (e) { if (e.estado === 401 || e.estado === 403) location.reload(); else V.innerHTML = `<h1>No pudimos abrir la propuesta</h1><p class="bajo">${esc(e.message)}</p>`; }
