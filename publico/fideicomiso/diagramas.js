// ─────────────────────────────────────────────────────────────────────────────
//  DIAGRAMAS · los dibujos que van dentro de los contratos: dos en el fideicomiso (1 y 2) y dos en el contrato de renta (3 y 4)
//  1. El camino de la renta: residente → cuenta del fideicomiso → pagos en su orden → Utilidad Repartible → reparto
//  2. El reparto en el tiempo: la obra, hasta la Recuperación y después
//  3. Cómo entra un residente: lo aceptan, firma una vez, paga su cuota de ingreso, elige y entra
//  4. El calendario del pago: del 1 al 5, los recargos por tramo y la suspensión del acceso
//  Son SVG armado aquí mismo, sin librerías: así se ven igual en pantalla, en el PDF y en Word (word.js los pasa a imagen).
//  Los porcentajes y los pesos del ejemplo llegan de la corrida: aquí no hay ningún monto escrito.
// ─────────────────────────────────────────────────────────────────────────────
const W = 640, TINTA = '#15171c', GRIS = '#4d5563', LINEA = '#9aa1ad', PAPEL = '#f1f3f6', MARINO = '#17263f', NARANJA = '#f7931a', CLARO = '#fdebd3';
const e = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// Corta un texto en renglones que quepan en `ancho`. Arial mide, en promedio, poco más de media altura por letra
const renglones = (t, ancho, tam, negro) => { const max = ancho / (tam * (negro ? 0.57 : 0.52)), l = []; let r = ''; for (const w of String(t).split(' ')) { if (r && (r + ' ' + w).length > max) { l.push(r); r = w; } else r = r ? r + ' ' + w : w; } if (r) l.push(r); return l; };
const T = (x, y, t, { tam = 14, ancho = W, negro = false, color = TINTA, ancla = 'start' } = {}) => `<text x="${x}" y="${y}" font-size="${tam}"${negro ? ' font-weight="700"' : ''} fill="${color}" text-anchor="${ancla}">${renglones(t, ancho, tam, negro).map((r, i) => `<tspan x="${x}"${i ? ` dy="${(tam * 1.3).toFixed(1)}"` : ''}>${e(r)}</tspan>`).join('')}</text>`;
const caja = (x, y, w, h, fondo, borde = 'none', grueso = 1.5) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="${fondo}" stroke="${borde}" stroke-width="${grueso}"/>`;
const flecha = (x1, y1, x2, y2, id) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${TINTA}" stroke-width="2" marker-end="url(#${id})"/>`;
const abre = (alto, alt, id) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${alto}" width="${W}" height="${alto}" font-family="Arial, Helvetica, sans-serif" role="img" aria-label="${e(alt)}"><defs><marker id="${id}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 10 5 0 10z" fill="${TINTA}"/></marker></defs><rect width="${W}" height="${alto}" fill="#fff"/>`;
const pct = (x) => `${+(x * 100).toFixed(2)} %`;

// ── 1. El camino de la renta ────────────────────────────────────────────────
// `cien`: de cada $100 de renta, cuánto va a cada cosa en el ejemplo. Si no hay, el dibujo sale sin pesos
export function camino({ parte, cien, dias = 15 }) {
  const o = [], id = 'punta1', M = 320, peso = (n) => `$${n}`; let y = 6;
  o.push(caja(160, y, 320, 64, PAPEL, LINEA), T(M, y + 25, 'Los residentes', { tam: 17, negro: true, ancla: 'middle' }), T(M, y + 46, 'Pagan su renta cada mes. No se recibe efectivo.', { tam: 13, ancla: 'middle', color: GRIS }));
  y += 64; o.push(flecha(M, y + 3, M, y + 30, id), T(M + 16, y + 21, 'Toda la renta llega directo aquí', { tam: 13, negro: true })); y += 34;
  o.push(caja(100, y, 440, 78, MARINO), T(M, y + 29, 'La cuenta del fideicomiso, en el banco', { tam: 17, negro: true, ancla: 'middle', color: '#fff' }), T(M, y + 50, 'Está a nombre del Fiduciario. Solo el banco mueve el dinero: Capital Torreón no tiene firma.', { tam: 13, ancho: 400, ancla: 'middle', color: '#fff' }));
  y += 78; o.push(flecha(M, y + 3, M, y + 30, id), T(M + 16, y + 21, 'Primero se paga, en este orden', { tam: 13, negro: true })); y += 34;
  if (cien) o.push(T(600, y + 11, 'De cada $100 de renta', { tam: 12.5, negro: true, ancla: 'end' })); y += 18;
  const filas = [['Impuestos y derechos', 'El predial y los demás que deba pagar el fideicomiso'], ['Honorarios del banco', 'Lo que cobra el Fiduciario por cuidar y administrar'], ['Gastos de operación', 'Sueldos, luz, agua, internet, mantenimiento y seguros'], ['Deuda', 'Solo si los Accionistas la aprobaron. Nace sin deuda'], ['Fondo de reposición', 'Para renovar muebles, equipos y fachada. No se reparte']], H = 44, y0 = y;
  o.push(caja(40, y, 560, H * filas.length, '#fff', LINEA));
  filas.forEach(([a, b], i) => { const t = y0 + i * H; if (i) o.push(`<line x1="40" y1="${t}" x2="${cien && i < 3 ? 470 : 600}" y2="${t}" stroke="#d5d9e0"/>`); o.push(`<circle cx="64" cy="${t + 22}" r="12" fill="${MARINO}"/>`, T(64, t + 27, i + 1, { tam: 14, negro: true, ancla: 'middle', color: '#fff' }), T(88, t + 19, a, { tam: 15, negro: true }), T(88, t + 36, b, { tam: 12.5, color: GRIS })); });
  if (cien) o.push(`<line x1="470" y1="${y0}" x2="470" y2="${y0 + H * filas.length}" stroke="#d5d9e0"/>`, T(535, y0 + H * 1.5 + 8, peso(cien.gastos), { tam: 22, negro: true, ancla: 'middle' }), T(535, y0 + H * 3.5 + 8, peso(0), { tam: 22, negro: true, ancla: 'middle', color: GRIS }), T(535, y0 + H * 4.5 + 8, peso(cien.fondo), { tam: 22, negro: true, ancla: 'middle' }));
  y += H * filas.length; o.push(flecha(M, y + 3, M, y + 30, id), T(M + 16, y + 21, 'Lo que queda', { tam: 13, negro: true })); y += 34;
  o.push(caja(100, y, 440, 76, CLARO, NARANJA, 2.5), T(124, y + 31, 'Utilidad Repartible', { tam: 19, negro: true }), T(124, y + 54, `Se reparte cada mes, en los primeros ${dias} días del mes siguiente.`, { tam: 13, ancho: cien ? 320 : 400, color: TINTA }));
  if (cien) o.push(T(516, y + 46, peso(cien.utilidad), { tam: 28, negro: true, ancla: 'end' }));
  y += 76; o.push(flecha(190, y + 3, 190, y + 30, id), flecha(480, y + 3, 480, y + 30, id)); y += 34;
  o.push(caja(40, y, 300, 92, NARANJA), T(60, y + 30, `Accionistas · ${pct(parte)}`, { tam: 18, negro: true }), T(60, y + 53, 'A la cuenta de cada uno, según su Participación.', { tam: 13, ancho: cien ? 190 : 260 }));
  o.push(caja(360, y, 240, 92, MARINO), T(378, y + 30, `Capital Torreón · ${pct(1 - parte)}`, { tam: 16, negro: true, color: '#fff' }), T(378, y + 53, 'Si no hay utilidad, no cobra.', { tam: 13, ancho: cien ? 150 : 200, color: '#fff' }));
  if (cien) o.push(T(322, y + 56, peso(cien.accionistas), { tam: 28, negro: true, ancla: 'end' }), T(582, y + 72, peso(cien.operador), { tam: 24, negro: true, ancla: 'end', color: '#fff' }));
  y += 92 + 6;
  const alt = `Diagrama del camino de la renta. Los residentes pagan su renta a la cuenta del fideicomiso en el banco. De esa cuenta se pagan, en orden: impuestos y derechos, honorarios del banco, gastos de operación, deuda si se aprobó y fondo de reposición. Lo que queda es la Utilidad Repartible: ${pct(parte)} para los Accionistas y ${pct(1 - parte)} para Capital Torreón.${cien ? ` En el ejemplo, de cada 100 pesos de renta, ${cien.gastos} pagan impuestos, banco y gastos, ${cien.fondo} van al fondo de reposición y ${cien.utilidad} son Utilidad Repartible: ${cien.accionistas} para los Accionistas y ${cien.operador} para Capital Torreón.` : ''}`;
  return { svg: abre(y, alt, id) + o.join('') + '</svg>', w: W, h: y, alt };
}

// ── 2. El reparto en el tiempo ──────────────────────────────────────────────
export function etapas({ parte, despues, obra }) {
  const o = [], id = 'punta2', X = [20, 195, 425], A = [150, 205, 205], Y = 44, H = 178;
  const barra = (x, y, q, w) => { const a = Math.round(w * q); return `<rect x="${x}" y="${y}" width="${a}" height="28" fill="${NARANJA}"/><rect x="${x + a}" y="${y}" width="${w - a}" height="28" fill="${MARINO}"/><rect x="${x}" y="${y}" width="${w}" height="28" fill="none" stroke="${TINTA}" stroke-width="1.5"/>` + `<rect x="${x}" y="${y + 43}" width="13" height="13" fill="${NARANJA}" stroke="${TINTA}"/>` + T(x + 21, y + 55, `Accionistas ${pct(q)}`, { tam: 14, negro: true }) + `<rect x="${x}" y="${y + 65}" width="13" height="13" fill="${MARINO}" stroke="${TINTA}"/>` + T(x + 21, y + 77, `Capital Torreón ${pct(1 - q)}`, { tam: 14, negro: true }); };
  X.forEach((x, i) => o.push(caja(x, Y, A[i], H, i ? '#fff' : PAPEL, LINEA)));
  o.push(T(X[0] + 14, Y + 28, '1. La obra', { tam: 15, negro: true }), T(X[0] + 14, Y + 54, `Se construye y se amuebla, en unos ${obra} meses. No hay renta, así que no hay reparto.`, { tam: 13, ancho: A[0] - 26, color: TINTA }));
  o.push(T(X[1] + 16, Y + 28, '2. Hasta la Recuperación', { tam: 15, negro: true, ancho: A[1] - 26 }), barra(X[1] + 16, Y + 70, parte, A[1] - 32));
  o.push(T(X[2] + 16, Y + 28, '3. Después de la Recuperación', { tam: 15, negro: true, ancho: A[2] - 26 }), barra(X[2] + 16, Y + 70, despues, A[2] - 32));
  for (const [i, t] of [[0, 'Apertura'], [1, 'Recuperación']]) { const x = (X[i] + A[i] + X[i + 1]) / 2; o.push(flecha(X[i] + A[i] + 3, Y + H / 2, X[i + 1] - 4, Y + H / 2, id), `<line x1="${x}" y1="26" x2="${x}" y2="${Y + H / 2 - 8}" stroke="${TINTA}" stroke-dasharray="3 3"/>`, T(x, 18, t, { tam: 13, negro: true, ancla: 'middle' })); }
  const alto = Y + H + 6, alt = `Diagrama del reparto en el tiempo. Uno: durante la obra, de unos ${obra} meses, no hay renta ni reparto. Dos: desde la Apertura y hasta la Recuperación, ${pct(parte)} de la Utilidad Repartible es para los Accionistas y ${pct(1 - parte)} para Capital Torreón. Tres: después de la Recuperación, ${pct(despues)} es para los Accionistas y ${pct(1 - despues)} para Capital Torreón.`;
  return { svg: abre(alto, alt, id) + o.join('') + '</svg>', w: W, h: alto, alt };
}

// ── 3. Cómo entra un residente ──────────────────────────────────────────────
export function entrada({ meses = 2, dias = [1, 5] }) {
  const o = [], id = 'punta3', M = 320, H = 58, m = meses === 2 ? 'Dos meses' : `${meses} meses`; let y = 6;
  const pasos = [['Te aceptamos', 'Revisamos tu solicitud. A los vecinos los elegimos uno por uno.'], ['Firmas tu contrato, una sola vez', 'En la aplicación. Sirve para hoy y para cada vez que regreses.'], ['Pagas tu cuota de ingreso', `${m} de renta. Es lo que cuesta entrar, y no se devuelve.`], ['Eliges departamento y período', 'En la aplicación: cuál departamento y desde qué mes.'], ['Pagas tu primer mes y entras', 'Tu celular abre el edificio y tu departamento.']];
  pasos.forEach(([a, b], i) => { o.push(caja(70, y, 500, H, i === 2 ? CLARO : PAPEL, i === 2 ? NARANJA : LINEA, i === 2 ? 2.5 : 1.5), `<circle cx="102" cy="${y + H / 2}" r="15" fill="${MARINO}"/>`, T(102, y + H / 2 + 5.5, i + 1, { tam: 16, negro: true, ancla: 'middle', color: '#fff' }), T(132, y + 25, a, { tam: 16, negro: true }), T(132, y + 44, b, { tam: 13, color: GRIS })); y += H; o.push(flecha(M, y + 2, M, y + 20, id)); y += 24; });
  o.push(caja(70, y, 500, 70, MARINO), T(M, y + 29, 'Ya estás en el sistema', { tam: 18, negro: true, ancla: 'middle', color: '#fff' }), T(M, y + 51, `Tu renta se cobra sola, del día ${dias[0]} al ${dias[1]} de cada mes. Te quedas lo que quieras.`, { tam: 13, ancla: 'middle', color: '#fff' }));
  y += 70 + 6;
  const alt = `Diagrama de cómo entra un residente. Uno: lo aceptan. Dos: firma su contrato una sola vez, en la aplicación. Tres: paga su cuota de ingreso, de ${m.toLowerCase()} de renta, que no se devuelve. Cuatro: elige departamento y período. Cinco: paga su primer mes y entra. Desde entonces la renta se cobra sola, del día ${dias[0]} al ${dias[1]} de cada mes.`;
  return { svg: abre(y, alt, id) + o.join('') + '</svg>', w: W, h: y, alt };
}

// ── 4. El calendario del pago ───────────────────────────────────────────────
// `recargos`: pesos por día en cada tramo; `tramo`: días que dura cada uno; `limite`: último día para pagar sin recargo
export function pagos({ recargos, tramo, limite }) {
  const o = [], id = 'punta4', n = recargos.length + 2, hueco = 8, w = (600 - hueco * (n - 1)) / n, Y = 30, H = 112, $ = (x) => '$' + x.toLocaleString('en-US');
  const cajas = [[`Día 1 al ${limite}`, 'Pago normal, sin recargo.', PAPEL, LINEA, TINTA], ...recargos.map((r, i) => [`Día ${limite + 1 + i * tramo} al ${limite + (i + 1) * tramo}`, `${$(r)} más por cada día.`, i === recargos.length - 1 ? NARANJA : CLARO, NARANJA, TINTA]), [`Día ${limite + recargos.length * tramo + 1}`, 'Se puede suspender tu acceso.', MARINO, MARINO, '#fff']];
  cajas.forEach(([a, b, fondo, borde, tinta], i) => { const x = 20 + i * (w + hueco); o.push(caja(x, Y, w, H, fondo, borde), T(x + 11, Y + 30, a, { tam: 13.5, negro: true, color: tinta, ancho: w - 16 }), T(x + 11, Y + 58, b, { tam: 12.5, color: tinta, ancho: w - 18 })); });
  o.push(flecha(20, Y + H + 18, 618, Y + H + 18, id), T(20, Y - 10, 'Los días se cuentan desde el día 1 del mes que se debe', { tam: 12.5, negro: true }), T(20, Y + H + 40, `Lo más que se puede juntar de recargos en un mes: ${$(recargos.reduce((s, r) => s + r * tramo, 0))}.`, { tam: 13, color: GRIS }));
  const alto = Y + H + 52, alt = `Diagrama del calendario de pago. Del día 1 al ${limite} se paga sin recargo. ${recargos.map((r, i) => `Del día ${limite + 1 + i * tramo} al ${limite + (i + 1) * tramo}, ${$(r)} más por cada día.`).join(' ')} Desde el día ${limite + recargos.length * tramo + 1} se puede suspender el acceso.`;
  return { svg: abre(alto, alt, id) + o.join('') + '</svg>', w: W, h: alto, alt };
}
