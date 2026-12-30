// ─────────────────────────────────────────────────────────────────────────────
//  COMERCIALIZACIÓN · cómo se llena el edificio, desde adentro. Solo lo recibe quien es administrador, y se imprime.
//  Los números salen de la corrida guardada y de las solicitudes de hoy. Aquí solo están los textos.
// ─────────────────────────────────────────────────────────────────────────────
import { pide, esc } from '/forma.js';
import { INCLUYE } from '/contenido.js';
import { pesos, pct, ritmo, alCambiar } from '/graficas.js';
import { FOTOS, HORAS } from '/etapas.js';
import { CUOTA } from '/fideicomiso/renta.js';
const lista = (l) => `<ul class="puntos">${l.map((x) => `<li>${x}</li>`).join('')}</ul>`;
let suelta = () => {};
export async function comercial(V, sigue) {
  suelta(); V.innerHTML = '<h1>Comercialización</h1>'; const r = await pide('admin/comercial'); if (!sigue()) return;
  const d = r.d, E = r.embudo, n = (...k) => k.reduce((s, x) => s + (E[x] || 0), 0); if (!d) { V.innerHTML = '<h1>Comercialización</h1><p class="vacio">Todavía no hay números guardados en Inversionista.</p>'; return; }
  const dep = d.arranque.map((x) => Math.round(x * d.deptos)), meta = dep.at(-1), formados = n('espera', 'invitada', 'acepta', 'vive');
  const pasos = [
    ['Pre registro', 'La persona, en la página', 'Nombre, WhatsApp y ciudad. Es gratis.'],
    ['Precalifica', 'La persona, en su cuenta', 'Quiénes van a vivir, a qué se dedican, cuánto entra a su casa y por qué quieren vivir aquí.'],
    ['Preaprobar', 'Tú, en 2 días hábiles', 'Si las cuentas dan, le pides el expediente. Si no, le pides lo que falta o cierras con un motivo.'],
    ['Expediente', 'La persona, en su cuenta', `De ${FOTOS[0]} a ${FOTOS[1]} fotos, currículum y redes de cada adulto, también su pareja.`],
    ['Autorizar', 'Tú, en 3 días hábiles', 'Lees todo, compruebas el trabajo y decides. Queda registrado.'],
    ['Firma', 'La persona, en su liga', 'Le mandas su liga por WhatsApp. Lee el contrato y lo firma con el dedo, una sola vez.'],
    ['Paga y escoge', 'La persona, en su cuenta', `Paga su cuota de ingreso, ${pesos(d.renta * CUOTA)} más IVA, y escoge entre los departamentos libres. Tiene ${HORAS} horas desde que le avisas.`],
    ['Llaves', 'Tú', 'Se ponen de acuerdo en el día que entra, paga su primer mes y le das acceso a la app de su departamento.']];
  V.innerHTML = `<div class="doc"><header><div><h1>Comercialización</h1><p class="bajo">Cómo llenamos ${d.deptos} departamentos con gente que elegimos nosotros. Todo pasa en nuestra aplicación, sin comercializador.</p></div><button type="button" class="boton quieto" id="pdf">Guardar en PDF</button></header>
    <dl class="cifras-c"><div><dt>La meta</dt><dd>${meta} rentados</dd><p>${pct(d.ocupacion)} de ${d.deptos}, en el mes ${dep.length} de abierto.</p></div><div><dt>Ya pagaron su ingreso</dt><dd>${formados}</dd><p>${formados < meta ? `Faltan ${meta - formados} para abrir con la meta cubierta.` : 'La meta ya está cubierta.'}</p></div><div><dt>Lo que no se paga de comisión</dt><dd>${pesos(meta * d.renta)}</dd><p>Un mes de renta por cada uno de los ${meta}. No estaba en la proyección.</p></div></dl>
    <section><h2>A qué ritmo se llena</h2><p class="lee">En el primer mes tienen que entrar ${dep[0]}, así que la gente se elige durante los ${d.obra} meses de obra. Proponemos abrir con ${meta} departamentos ya escogidos: los de la meta.</p><div class="graf" id="g"></div></section>
    <section><h2>El camino de cada persona</h2><ol class="camino">${pasos.map(([t, q, x], i) => `<li><b>${i + 1}</b><div><h3>${t}</h3><p>${x}</p></div><span>${q}</span></li>`).join('')}</ol></section>
    <section><h2>Cómo decidimos</h2><p class="lee">Somos selectivos, y siempre por algo que se puede comprobar. Se revisa igual a todos.</p><div class="dos"><div><h3>Sí se revisa</h3>${lista(['Que la renta no pase de una tercera parte de lo que entra a su casa. Es nuestra propuesta', 'Que el trabajo y el currículum coincidan con lo que dijo', 'Que lo quiera para vivir ahí', 'Que quepan: son dos recámaras', 'Que no deba rentas ni haya dañado un lugar anterior, si se comprueba'])}</div><div><h3>Nunca es motivo</h3>${lista(['Apariencia, edad, sexo o color de piel', 'Embarazo, hijos o estado civil', 'Religión, opiniones o política', 'Orientación sexual o identidad', 'Salud, discapacidad u origen'])}</div></div><p class="lee">Lo segundo lo prohíbe la Ley Federal para Prevenir y Eliminar la Discriminación. Las fotos y las redes sirven para comprobar que la persona es quien dice ser. Por eso la app pide elegir un motivo de esta lista para cerrar una solicitud: ${esc(Object.values(r.motivos).map((x) => x.toLowerCase()).join('; '))}.</p></section>
    <section><h2>Qué ofrecemos</h2><p class="lee">88 m², dos recámaras, dos baños y medio, terraza y techos de 3 metros, amueblado. ${pesos(d.renta)} al mes más IVA: ${pesos(d.renta * (1 + d.iva))} en total. Sin plazo forzoso; cada quien elige en la app hasta qué mes se queda. Incluye:</p>${lista(INCLUYE).replace('puntos', 'puntos tres-p')}</section>
    <section><h2>Con qué llega la gente</h2><div class="dos"><div><h3>Ya está hecho</h3>${lista(['La página, con el pre registro', '12 anuncios en dos tamaños, cada uno con su liga para saber cuál trae más gente', 'Brochure, fotos y recorrido de amenidades en su cuenta', '<a href="/admin-brochure/departamento-ideal-comercial.pdf" target="_blank">Brochure comercial</a>, para quien enseña el proyecto: plano, materiales y qué contestar', 'Los mensajes de WhatsApp de cada paso, ya escritos'])}</div><div><h3>Lo que cuesta</h3>${lista([`${pesos(d.promocion)} al mes para promoción, ya contados en los gastos desde que abre`, 'Lo que se gaste en anuncios durante la obra todavía no está en el presupuesto'])}</div></div></section>
    <section><h2>Cada semana</h2>${lista(['Lunes: vacía «Te toca a ti» en Solicitudes. Nadie espera más de tres días hábiles', 'Miércoles: escríbele a quien se quedó a medias', 'Viernes: mira cuántas personas firmaron y pagaron, y qué anuncio las trajo'])}</section>
    <section><h2>Cómo vamos</h2><div class="tabla"><table><thead><tr><th scope="col">Hoy</th><th scope="col">Personas</th></tr></thead><tbody>${[['Falta que precalifiquen', n('recibida')], ['Por revisar', n('revision')], ['Preaprobadas, falta su expediente', n('preaprobada')], ['Por autorizar', n('autorizar')], ['Autorizadas, falta su firma o su pago', n('autorizada')], ['Pagaron, esperan departamento', n('espera')], ['Escogiendo o por entregar', n('invitada', 'acepta')], ['Viven aquí', n('vive')], ['Cerradas', n('cerrada')]].map(([t, x]) => `<tr><th scope="row">${t}</th><td>${x}</td></tr>`).join('')}</tbody></table></div></section>
    <p class="letra">Documento interno, con números de renta del ${new Date(d.fecha + 'T12:00').toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' })}. Los días de respuesta, la regla de ingresos y abrir con la meta escogida son propuestas. El pago de la cuota de ingreso es hoy una demostración.</p></div>`;
  const cal = (w) => ritmo(V.querySelector('#g'), dep, d.deptos, w); cal(); const quita = alCambiar(() => cal()), a = () => cal(680), z = () => cal();
  addEventListener('beforeprint', a); addEventListener('afterprint', z); suelta = () => { quita(); removeEventListener('beforeprint', a); removeEventListener('afterprint', z); suelta = () => {}; }; addEventListener('hashchange', () => suelta(), { once: true });
  V.querySelector('#pdf').onclick = () => print();
}
