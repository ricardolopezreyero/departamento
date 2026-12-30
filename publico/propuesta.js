// ─────────────────────────────────────────────────────────────────────────────
//  PROPUESTA · los textos para el accionista. Los usan /inversionista y el brochure, para que siempre digan lo mismo
//  `d` viene de datos() en inversion/accionista.js. Este archivo es público porque el brochure lo abre sin cuenta. Regresa el HTML; `socios` monta la parte que se mueve
// ─────────────────────────────────────────────────────────────────────────────
import { C, pesos, mill, corto, pct, anio, plural, tabla, marca, patrimonioDe, rinde1 } from '/graficas.js';

export const mitad = (d) => (Math.abs(d.despues - .5) < 1e-6 ? 'Mitad y mitad' : `${pct(d.despues)} para los accionistas`);
const cuando = (m) => (m ? `Mes ${m}, año ${anio(m)}` : 'No se recupera'), lista = (l) => `<ul>${l.map((x) => `<li>${x}</li>`).join('')}</ul>`;
export const razones = (l) => `<div class="razones">${l.map(([t, p]) => `<div><h3>${t}</h3><p>${p}</p></div>`).join('')}</div>`;
export const TECNO = ['Construimos nuestra propia tecnología', 'Nos gusta hacerla nosotros para que todo el edificio trabaje integrado, de la forma más eficiente posible: más confort para quien vive ahí y más rentabilidad para los accionistas.'];

export const cifras = (d) => `<dl class="cifras"><div class="gran"><dt>Para los accionistas, al mes</dt><dd>${pesos(d.alMes)}</dd><p>Entre todos, desde el mes ${d.desde} de abierto, con ${pct(d.ocupacion)} de los departamentos rentados.</p></div>
  <div><dt>Cuesta</dt><dd>${mill(d.pone)}</dd><p>Con el terreno. El presupuesto es de ${mill(d.presupuesto)}; la diferencia es IVA que se devuelve durante la obra y se vuelve a usar.</p></div>
  <div><dt>Rinde al año, estimado</dt><dd>${rinde1(d.s.tasa)}</dd><p>Con la renta de 20 años y tu parte del edificio, si se vende al final.</p></div></dl>`;

// Los cuatro momentos, en orden. Es toda la regla
export const pasos = (d) => `<h2>Así funciona</h2><p class="lee">Un solo tipo de accionista, un solo contrato y la misma regla para todos.</p><ol class="tramos">
  <li><b>${plural(d.obra, 'mes', 'meses')}</b><h3>Se construye</h3><p>Pones tu dinero conforme avanza la obra. Todavía no hay renta, y así debe ser: todos esperan lo mismo.</p></li>
  <li><b>${d.primera ? `Mes ${d.primera} de abierto` : 'Al abrir'}</b><h3>Llega la primera renta</h3><p>El edificio abre, se empieza a llenar y se reparte lo que queda después de pagar todos los gastos.</p></li>
  <li class="si"><b>Hasta que recuperas</b><h3>${pct(d.parte)} para los accionistas</h3><p>Primero cobras tú. Así, cada mes, hasta que la renta te regresa todo lo que pusiste${d.pago ? `. Estimamos que pasa en el año ${anio(d.pago)}` : ''}.</p></li>
  <li class="luego"><b>De ahí en adelante</b><h3>${mitad(d)}</h3><p>Ya recuperaste. Tu renta baja y la nuestra sube. El edificio sigue siendo de los accionistas.</p></li></ol>`;

export const cuantos = (d) => `<h2>¿Entre cuántos?</h2><p class="lee">Entre menos, mejor. El dinero lo ponen de uno a cuatro socios, y la renta se divide según lo que puso cada quien.</p><div id="socios"></div>`;

export const cuerpo = (d) => `<h2>Por qué después cambia el reparto</h2><p class="lee">La idea, el software, la publicidad, la página y juntar todas las piezas son nuestros. Al principio cobramos solo ${pct(1 - d.parte)} de la utilidad, para que tú recuperes primero. Ya que recuperaste, cobramos ${pct(1 - d.despues)}. No hay una fecha fija: el cambio llega cuando recuperas, sea antes o después de lo que estimamos. Así buscamos lo mismo: mientras más pronto recuperes, más pronto sube lo nuestro. Si un mes no hay utilidad, no cobramos.</p>
  <h2>El terreno, de dos formas</h2><p class="lee">El dueño escoge una. Para ti la regla es la misma.</p>${tabla(['', 'Lo aporta', 'Lo vende'], [['Qué recibe el dueño', 'Un porcentaje, como cualquier accionista', 'Su precio, una vez, al firmar'], ['Qué ponen los socios', d.terreno ? `${mill(d.pone - d.terreno)}, para la obra` : 'La obra', d.terreno ? `${mill(d.pone)}, con el terreno` : 'La obra y el terreno'], ['Cuánto te rinde', rinde1(d.s.tasa), `${rinde1(d.s.tasa)}. Pones más y te toca más`]])}
  <h2>Si quieres salir</h2><p class="lee">Vendes tu parte completa, cuando quieras. Tu renta y tu parte del edificio van juntas, en un solo pago.</p><ol class="tramos tres"><li><b>Uno</b><h3>Pides tu precio</h3><p>Es ${d.veces} veces lo que cobraste en el último año, más tu porcentaje de lo que vale el edificio.</p></li><li><b>Dos</b><h3>Primero tus socios</h3><p>Tienen 15 días para comprarte a ese precio.</p></li><li><b>Tres</b><h3>Luego, quien tú quieras</h3><p>Firma el mismo contrato y ocupa tu lugar. Mientras vendes, sigues cobrando.</p></li></ol>
  <h3 class="por">Por cada millón que pusiste</h3>${tabla(['Vendes al terminar', 'Ya cobraste', 'Tu precio', 'En total', 'Rinde al año', 'Si solo te pagan el edificio'], d.ventas.map((v) => [`Año ${v.anio}`, corto(v.recibio * 1e6), corto(v.precio * 1e6), `<b>${pesos((v.recibio + v.precio) * 1e6)}</b>`, rinde1(v.tasa), rinde1(v.tasaSolo)]))}
  <p class="lee">Es el precio que pides, no uno garantizado: hace falta quien compre. El fideicomiso no usa la renta de los demás para pagar una salida. En el año 10, y después cada cinco años, los accionistas votan si venden el edificio completo. Si lo venden, antes se paga la salida de Capital Torreón, que lo opera; por eso arriba rinde ${rinde1(d.s.tasa)}.</p>
  <h2>Las mismas reglas para todos</h2>${razones([
    ['Es un fideicomiso', 'El terreno, el dinero y el edificio quedan a nombre de un fideicomiso que administra un banco. El banco le paga directo a cada proveedor, contra factura.'],
    ['La obra no empieza a medias', 'Antes tienen que estar el terreno, el 100 % del dinero comprometido, la licencia y un contrato de obra a precio máximo. Si no se logra en 12 meses, que se pueden ampliar seis, se devuelve el dinero que no se gastó.'],
    ['Las reglas no se mueven', 'Cambiar una nos afecta a todos. Por eso no hay convenios aparte, y el reparto solo cambia si todos firman.'],
    ['Los accionistas deciden', 'Nombran a cuatro de los cinco miembros del comité. Vender el edificio, pedir una deuda o cambiar a Capital Torreón, que lo opera, necesita el voto del 75 %. La marca, el diseño y la forma de operar son de Capital Torreón y no cambian sin su voto.'],
    ['Cuentas abiertas', 'Cada ingreso y cada gasto se ven en la plataforma. Una vez al año los revisa un auditor que eligen los accionistas.'], TECNO])}
  <h2>Si las cosas salen peor</h2>${tabla(['', 'Recuperas con la pura renta', 'Rinde al año'], d.peor.map(([n, m, t]) => [n, cuando(m), rinde1(t)]))}<p class="lee">Además de lo de arriba, los socios se comprometen a poner hasta ${pct(d.colchon)} del presupuesto si la obra sube.</p>
  <h2>¿Cabes?</h2><p class="lee">Es sí o no, y las dos respuestas están bien.</p><div class="par"><div><h3>Cabes si</h3>${lista(['Puedes poner tu parte completa', `Puedes esperar ${plural(d.obra, 'mes', 'meses')} de obra sin cobrar`, 'Te gusta cobrar cada mes, a largo plazo', 'Aceptas las mismas reglas que los demás'])}</div><div><h3>No cabes si</h3>${lista(['Vas a necesitar ese dinero pronto', 'Buscas un rendimiento garantizado', 'Quieres entrar y salir en un año', 'Necesitas condiciones distintas a las de los demás'])}</div></div>`;

export const letra = (d) => `<p class="letra">Es una proyección con datos del ${new Date(d.fecha + 'T12:00').toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' })}, no una garantía de rendimiento. Puedes ganar menos, tardar más o perder parte de lo que pones. Los montos son antes de tu impuesto sobre la renta. La renta sube ${pct(d.alzas.renta, 1)} al año, los gastos ${pct(d.alzas.gastos, 1)}, los sueldos ${pct(d.alzas.sueldos, 1)} y el edificio ${pct(d.valor.sube, 1)}, desde ${pesos(d.valor.precio)} por m² de hoy. La devolución del IVA la confirma un fiscalista. Es una invitación privada y personal, no una oferta al público. El contrato lo revisan la notaría y el banco antes de firmar.</p>`;

// De uno a cuatro socios, con el terreno aportado o comprado. Recuerda lo último que escogió la persona
const N = ['Uno', 'Dos', 'Tres', 'Cuatro'];
export function socios(caja, d) {
  let q = { n: 4, compra: false }; try { const g = JSON.parse(localStorage.getItem('socios')); if ([1, 2, 3, 4].includes(g?.n)) q = { n: g.n, compra: !!g.compra }; } catch { /* sin memoria, abre con cuatro */ }
  const s = d.s, suelo = d.terreno > 0;
  caja.innerHTML = `<div class="calc"><div><span class="et" id="et-n">Socios que ponen el dinero</span><div class="filtros" role="group" aria-labelledby="et-n">${N.map((t, i) => `<button type="button" data-n="${i + 1}">${t}</button>`).join('')}</div></div>${suelo ? '<div><span class="et" id="et-t">El dueño del terreno</span><div class="filtros" role="group" aria-labelledby="et-t"><button type="button" data-c="">Lo aporta</button><button type="button" data-c="1">Lo vende</button></div></div>' : ''}</div><div class="sale" aria-live="polite"></div><p class="llaves">${marca(C.tuyo, 'Lo que ya cobraste')}${marca(C.edificio, 'Lo que vale tu parte del edificio')}<span class="llave"><i class="raya"></i>Lo que pusiste</span></p><div class="graf"></div>`;
  const pinta = (ancho) => {
    const pone = (d.pone - (suelo && !q.compra ? d.terreno : 0)) / q.n, cada = q.n > 1 ? 'Cada quien pone' : 'Pones';
    caja.querySelectorAll('[data-n]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.n === q.n)); caja.querySelectorAll('[data-c]').forEach((b) => b.setAttribute('aria-pressed', !!b.dataset.c === q.compra));
    caja.querySelector('.sale').innerHTML = `<p class="papel"><b>${q.n > 1 ? `Entre ${N[q.n - 1].toLowerCase()} socios` : 'Con un solo socio'}${suelo ? `, y el dueño del terreno ${q.compra ? 'lo vende' : 'lo aporta'}` : ''}</b></p><dl class="partes"><div class="pone"><dt>${cada}</dt><dd>${mill(pone)}</dd><p>Es ${pct(pone / d.pone, 1)} de todo${suelo && !q.compra ? `. El dueño del terreno tiene ${pct(d.terreno / d.pone, 1)}` : ''}.</p></div>${s.tramos.map((t) => `<div><dt>${t.n}, al mes</dt><dd>${pesos(t.v * pone)}</dd></div>`).join('')}<div class="pone"><dt>En 20 años, en total</dt><dd>${mill((s.junto + s.final) * pone)}</dd><p>${mill(s.junto * pone)} en renta y ${mill(s.final * pone)} si el edificio se vende en el año 20.</p></div></dl>`;
    patrimonioDe(caja.querySelector('.graf'), s, pone, ancho);
  };
  caja.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.n) q.n = +b.dataset.n; else q.compra = !!b.dataset.c; try { localStorage.setItem('socios', JSON.stringify(q)); } catch { /* sin memoria */ } pinta(); };
  pinta(); return pinta;
}
