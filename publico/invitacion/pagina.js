// ─────────────────────────────────────────────────────────────────────────────
//  BROCHURES · accionista y dueño del terreno. Cada uno trae lo que esa persona necesita para decidir.
//  Los montos los calcula el servidor (servidor/invitaciones.js) y llegan con la liga. Aquí solo están los textos.
//  /invitacion#<clave>  la liga de una persona     /invitacion?ver=terreno  la muestra del administrador
// ─────────────────────────────────────────────────────────────────────────────
import { pide, esc } from '/forma.js';
import { C, pesos, mill, corto, pct, anio, tabla, marca, alCambiar, patrimonioDe, rinde1 } from '/graficas.js';
import * as PR from '/propuesta.js';

const T = document.querySelector('#todo'), clave = location.hash.slice(1), ver = new URLSearchParams(location.search).get('ver');
const { razones, letra } = PR, lista = (l) => `<ul>${l.map((x) => `<li>${x}</li>`).join('')}</ul>`;
const cifras = (l) => `<dl class="cifras">${l.map(([t, v, p]) => `<div><dt>${t}</dt><dd>${v}</dd><p>${p}</p></div>`).join('')}</dl>`;
const portada = (foto, titulo, texto, alias) => `<header class="abre"><img src="/fotos/${foto}.webp" alt=""><div>${alias ? `<p class="para">Para ${esc(alias)}</p>` : ''}<h1>${titulo}</h1><p>${texto}</p></div></header>`;
const HOJA = {
  accionista(d, alias) {
    T.innerHTML += portada('portada-real-1400', 'Sé accionista de un edificio que paga renta cada mes.', `Son ${d.deptos} departamentos amueblados, en renta por mes. De uno a cuatro socios ponen el dinero. Nosotros ponemos la idea, el proyecto, la tecnología y la operación.`, alias)
      + PR.cifras(d) + PR.pasos(d) + PR.cuantos(d) + PR.cuerpo(d);
    return { cal: PR.socios(T.querySelector('#socios'), d), letra: PR.letra(d) };
  },
  terreno(d, alias) {
    const t = d.t, v = t.vale, k = d.duenos, uno = (x) => (k > 1 ? [pesos(x), pesos(x / k)] : [pesos(x)]), cab = k > 1 ? ['Entre todos', `Cada quien, si son ${k} partes iguales`] : ['Te toca'], total = (t.junto + t.final) * v;
    T.innerHTML += portada('portada-real-1400', 'Tu terreno puede pagarte renta cada mes.', `Lo aportas a un fideicomiso, no pones dinero y te vuelves accionista de un edificio de ${d.deptos} departamentos en renta. O lo vendes, y también está bien.`, alias)
      + cifras([[k > 1 ? 'En 20 años deberían recibir, entre todos' : 'En 20 años deberías recibir', mill(total), `Por un terreno de ${mill(v)}: ${mill(t.junto * v)} en renta y ${mill(t.final * v)} de tu parte del edificio, si se vende en el año 20.`], ['Tu parte de todo', pct(t.parte, 1), 'Es lo que vale tu terreno entre lo que ponen todos.'], ['Pones en dinero', '$0', 'La obra la pagan los socios. Tú nunca quedas obligado a poner dinero.']])
      + `<h2>Tus dos opciones</h2><p class="lee">Tú escoges. La que elijas queda firmada y es igual de válida.</p>${tabla(['', 'Aportarlo', 'Venderlo'], [['Cuándo cobras', 'Cada mes, desde que hay renta', 'Una vez, al firmar'], ['Cuánto', `${mill(t.junto * v)} en renta y ${mill(t.final * v)} del edificio, en 20 años`, mill(v)], ['Qué te queda', `${pct(t.parte, 1)} de la renta y del edificio`, 'Nada en el edificio'], ['Cuánto rinde al año', `<b>${rinde1(t.tasa)}</b>, estimado`, 'Lo que hagas con el dinero']])}
        <p class="lee">Vender te conviene si necesitas el dinero pronto. Aportar te conviene si quieres cobrar cada mes y conservar tu patrimonio.</p>
        <h2>Cuánto deberías ganar si lo aportas</h2>${tabla(['', ...cab], [...t.tramos.map((x) => [`${x.n}, al mes`, ...uno(x.v * v)]), ['En renta, los 20 años', ...uno(t.junto * v)], ['Tu parte del edificio en el año 20', ...uno(t.final * v)]], ['En total', ...uno(total)])}
        <p class="lee">Entras igual que los demás: esperas ${d.obra} meses de obra sin cobrar, y luego ${pct(d.parte)} de la utilidad es de los accionistas hasta que recuperan lo que pusieron${d.pago ? `, en el año ${anio(d.pago)}` : ''}. Después, ${pct(d.despues)}. ${t.supera ? `Desde el año ${t.supera}, lo que ya cobraste más lo que vale tu parte pasa de lo que valía tu terreno.` : ''}</p>
        <p class="llaves">${marca(C.tuyo, 'Lo que ya cobraste')}${marca(C.edificio, 'Lo que vale tu parte del edificio')}<span class="llave"><i class="raya"></i>Lo que vale hoy tu terreno</span></p><div class="graf" id="g"></div>
        <h2>Si después quieres salir</h2><p class="lee">Vendes tu parte completa, cuando quieras. Tu precio es ${d.veces} veces lo que cobraste en el último año, más tu porcentaje de lo que vale el edificio, en un solo pago.</p>${tabla(['Vendes al terminar', 'Ya cobraste', 'Tu precio', 'En total'], d.ventas.map((x) => [`Año ${x.anio}`, corto(x.recibio), corto(x.precio), `<b>${corto(x.recibio + x.precio)}</b>`]))}<p class="lee">Es el precio que pides, no uno garantizado: hace falta quien compre. Los demás accionistas tienen 15 días para comprarte primero.</p>
        <h2>Tu terreno está protegido</h2>${razones([
          ['Es un fideicomiso', 'El terreno, el dinero y el edificio quedan a nombre de un fideicomiso que administra un banco.'],
          ['Si no se construye, regresa a ti', 'Te reservas el derecho de recuperarlo mientras no se cumplan las condiciones para empezar la obra: el dinero completo, la licencia y un contrato a precio máximo.'],
          ['Tienes voz', 'Los dueños del terreno nombran a uno de los cinco miembros del comité, y su voto cuenta para vender el edificio o pedir una deuda.'],
          ['Las reglas no se mueven', 'Son las mismas para todos y solo cambian si todos firman.'],
          ['Cuentas abiertas', 'Cada ingreso y cada gasto se ven en la plataforma. Una vez al año los revisa un auditor que eligen los accionistas.'], PR.TECNO])}
        <h2>Qué necesita tener el terreno</h2><div class="lista">${lista([d.superficie ? `Alrededor de ${d.superficie.toLocaleString('en-US')} m². Es el que usamos en esta cuenta; otro tamaño se revisa` : 'Espacio para el edificio, su plaza y su jardín', 'Escritura a tu nombre y folio del Registro Público', 'Libre de deudas, hipotecas, juicios y ocupantes', 'Uso de suelo que permita el edificio, o tu ayuda para tramitarlo', 'Un avalúo: de ahí sale tu porcentaje', 'Todos los dueños de acuerdo'])}</div>
        <h2>Si las cosas salen peor</h2>${tabla(['', 'En renta, 20 años', 'Tu parte del edificio', 'Rinde al año'], d.peor.map(([n, a, b, c]) => [n, corto(a), corto(b), rinde1(c)]))}`;
    const g = T.querySelector('#g'), cal = (w) => patrimonioDe(g, t, v, w); cal(); return { cal, letra: letra(d) };
  },
};
const SI = { accionista: 'Sí quepo. Quiero ver todas las cuentas', terreno: 'Sí, quiero platicarlo' };
const LISTO = { interesa: ['Qué gusto. Te buscamos.', 'Ya nos llegó tu respuesta.'], pregunta: ['Recibimos tu pregunta.', 'Te contestamos al contacto que nos dejaste.'], no: ['Gracias por decirnos.', 'Es totalmente válido. Seguimos buscando a la persona correcta.'] };
function contesta(b) {
  const s = document.createElement('section'), c = b.contesto || {}; s.className = 'contesta';
  s.innerHTML = `<h2>¿Eres la persona correcta?</h2><p class="lee">Puede que no, y es totalmente válido. No por eso el proyecto deja de hacerse: simplemente este papel no le llegó a quien debía. Solo te pedimos que nos digas. Y si quieres, con mucho gusto te invitamos a la inauguración.</p><p class="lee papel">Contesta en la liga donde lo abriste, o díselo a quien te lo entregó. Gracias por conocernos.</p>
    <form novalidate><fieldset class="elige"><legend hidden>Tu respuesta</legend>${[['interesa', SI[b.tipo]], ['pregunta', 'Tengo una pregunta antes'], ['no', 'No soy la persona correcta']].map(([k, t]) => `<label><input type="radio" name="respuesta" value="${k}"${c.respuesta === k ? ' checked' : ''}><span>${t}</span></label>`).join('')}</fieldset>
    <label class="dato"><span>¿Algo que quieras decirnos? <i>(opcional)</i></span><textarea class="campo" name="mensaje" maxlength="600">${esc(c.mensaje)}</textarea></label><label class="dato"><span>Tu WhatsApp o correo <i>(para contestarte)</i></span><input class="campo" name="contacto" maxlength="120" value="${esc(c.contacto)}"></label>
    <label class="va"><input type="checkbox" name="inauguracion"${c.inauguracion ? ' checked' : ''}><span>Invítenme a la inauguración</span></label><p class="falla" role="alert" hidden></p><button class="boton">${c.respuesta ? 'Cambiar mi respuesta' : 'Mandar mi respuesta'}</button><p class="chico">Usamos tus datos solo para contestarte. <a href="/privacidad#brochure" target="_blank">Aviso de privacidad</a></p></form>`;
  const f = s.querySelector('form'), falla = f.querySelector('.falla'), bt = f.querySelector('button');
  f.onsubmit = async (e) => {
    e.preventDefault(); const respuesta = f.respuesta.value, contacto = f.contacto.value.trim(), dice = (t) => { falla.textContent = t; falla.hidden = !t; }; dice('');
    if (!respuesta) return dice('Elige una de las tres respuestas.'); if (!contacto && (respuesta !== 'no' || f.inauguracion.checked)) return dice('Déjanos un WhatsApp o un correo para contestarte.');
    if (b.muestra) return dice('Esta es una muestra: aquí contesta la persona que recibe la liga.');
    bt.disabled = true; try { await pide('invitacion', { clave, respuesta, mensaje: f.mensaje.value, contacto, inauguracion: f.inauguracion.checked }); const [t, p] = LISTO[respuesta]; f.outerHTML = `<div role="status" tabindex="-1" class="ya"><h3 style="font-size:28px">${t}</h3><p style="margin-top:10px">${p}${f.inauguracion.checked ? ' Te invitamos a la inauguración.' : ''} Gracias por conocernos.</p></div>`; s.querySelector('.ya').focus(); } catch (x) { dice(x.message); bt.disabled = false; }
  };
  return s;
}

try {
  if (!clave && !ver) throw new Error('A esta liga le falta un pedazo. Ábrela completa, como te llegó.');
  const b = ver ? await pide('admin/brochure', { tipo: ver }) : await pide('invitacion', { clave });
  T.innerHTML = `<div class="arriba"><a class="marca" href="/"><img src="/torre.svg" alt="">Departamento Ideal</a><button class="boton quieto pantalla" type="button" id="pdf">Guardar en PDF</button></div>`;
  const { cal, letra: pie } = HOJA[b.tipo](b.d, b.alias); T.append(contesta(b)); T.insertAdjacentHTML('beforeend', pie);
  document.title = `Departamento Ideal · ${{ accionista: 'Accionista', terreno: 'Dueño del terreno' }[b.tipo]}`;
  document.querySelector('#pdf').onclick = () => print(); alCambiar(() => cal()); addEventListener('beforeprint', () => cal(690)); addEventListener('afterprint', () => cal());
} catch (e) { T.innerHTML = `<div class="solo"><h1>Este brochure no abre</h1><p>${esc(e.message)}</p></div>`; }
