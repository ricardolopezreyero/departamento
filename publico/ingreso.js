// ─────────────────────────────────────────────────────────────────────────────
//  PORTAL DEL SOLICITANTE · su solicitud, el brochure, las fotos y las amenidades.
//  Lo demás ya existe, pero aquí solo se ve que está cerrado: el candado de verdad está en servidor/index.js
// ─────────────────────────────────────────────────────────────────────────────
import { AMENIDADES, DEPARTAMENTO, EDIFICIO, LEYENDA } from '/contenido.js';
import { forma, pide, esc } from '/forma.js';
import { menu, ico, CANDADO } from '/menu.js';
const V = document.querySelector('#vista'), HOJAS = 8;
const PASOS = [['recibida', 'Recibida'], ['revision', 'En revisión'], ['espera', 'Lista de espera'], ['invitada', 'Te toca']];
const DICE = {
  recibida: ['Recibimos tu solicitud', 'No tienes que hacer nada más. Mientras, conoce el edificio.'],
  revision: ['Estamos revisando tu solicitud', 'Si nos falta algún dato, te escribimos por WhatsApp.'],
  espera: ['Estás en la lista de espera', 'Te avisamos por WhatsApp cuando abra en tu ciudad.'],
  invitada: ['Ya te toca', 'Te vamos a escribir por WhatsApp para el siguiente paso.'],
  cerrada: ['Tu solicitud está cerrada', 'Si crees que es un error, escríbenos al correo del aviso de privacidad.'],
};
const CERRADO = {
  molde: ['Recorrido 3D', 'El edificio completo, para girarlo, cortarlo y entrar a cada cuarto. Ya está construido.'],
  planos: ['Planos', 'El plano de cada piso y de tu departamento, con agua y electricidad. Ya están listos.'],
  muebles: ['Muebles por dentro', 'Cada clóset y cada gabinete abierto, con sus medidas. Ya están diseñados.'],
  maquinas: ['Cuartos de máquinas', 'Cisterna, baterías, agua caliente e internet. Ya están resueltos.'],
};
// La app del residente ya funciona (/app). Aquí se enseña cómo es, con capturas de la app de verdad y datos de ejemplo (herramientas/capturas.mjs)
const APP = {
  elevador: ['Elevador', 'Pídelo desde tu cama', 'Lo pides en la app o en el botón junto a tu puerta. Suena 10 segundos antes de llegar, y no esperas en ningún pasillo.', [['Abre en tu lobby', 'La puerta da a tu lobby privado. No compartes el viaje con un desconocido.'], ['Ya sabe a dónde vas', 'Si lo pediste en la app, no marcas nada adentro.'], ['Sin llaves ni tarjetas', 'Tu celular o tus 4 dígitos. Lo que tengas a la mano.']], [['elevador-banca', 'Una banca para sentarte y un espejo para verte antes de llegar'], ['elevador-teclado', 'Ganchos para tus bolsas y uno alto para el vestido, para que no se arrugue'], ['boton', 'El botón junto a tu puerta: lo pides sin salir']]],
  visitas: ['Visitas', 'Tu visita llega con 4 dígitos', 'Le mandas un código por mensaje. Lo marca en el elevador y llega directo a tu lobby.', [['Un código para cada quien', 'Uno de siempre para los tuyos, uno por día para las visitas.'], ['El repartidor sube, deja y baja', 'Su código sirve una vez. El elevador lo espera 45 segundos y lo regresa.'], ['Sabes quién vino', 'Queda el día y la hora. Solo lo ven los de tu departamento.']], []],
  gimnasio: ['Gimnasio', 'Llega cuando está vacío', 'Cada vecino dice a qué hora va. Tú ves la hora más llena y la más tranquila antes de bajar.', [['La semana completa', 'Hora por hora, siete días adelante.'], ['Apartas tu lugar', 'Para ti o hasta para cuatro. Cuando se llena, se cierra.'], ['Nadie ve quién', 'Se dice cuántos van, nunca sus nombres.']], [['gym', 'Abierto las 24 horas']]],
  rooftop: ['Rooftop', 'Una terraza solo para ti, cada 11 días', 'Con asador y mesa, y tres de cada cuatro veces con alberca. Sin pagar aparte.', [['Tú eliges la temperatura', 'De 26 a 32 grados. Cuando llegas, el agua ya está así.'], ['Invitas con un código', 'Tus invitados suben directo al rooftop.'], ['Si no puedes, lo sueltas', 'Un vecino lo toma. Tú también puedes tomar los que sueltan.']], [['alberca', 'La alberca de tu terraza']]],
};
let datos;
const foto = (f, n) => `<button type="button" data-foto="${f}" data-n="${n}"><img src="/fotos/${f}-800.webp" width="800" height="500" alt="" loading="lazy">${n}</button>`;
const galeria = (t, l) => `<h2>${t}</h2><div class="fotos">${l.map((x) => foto(x.foto, x.nombre)).join('')}</div>`;

const VER = {
  solicitud() {
    const s = datos.solicitud, nombre = esc((s?.nombre || datos.yo.nombre || '').split(' ')[0]);
    if (!s) {
      V.innerHTML = `<h1>${nombre ? `Hola, ${nombre}` : 'Tu solicitud'}</h1><p class="bajo">Con esta cuenta todavía no hay una solicitud. Llénala aquí; es gratis y no te compromete a nada.</p><div class="caja" id="f"></div>`;
      return forma(V.querySelector('#f'), { cuenta: datos.yo, alTerminar: async () => { datos = await pide('mia'); VER.solicitud(); scrollTo(0, 0); } });
    }
    const n = PASOS.findIndex((p) => p[0] === s.estado), [t, d] = DICE[s.estado];
    V.innerHTML = `<h1>Hola, ${nombre}</h1><p class="bajo">Solicitud ${esc(s.folio)}, enviada el ${new Date(s.creada).toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' })}.</p>
      <div class="caja"><p class="estado-t">${t}</p><p>${d}</p>${n < 0 ? '' : `<ol class="pasos">${PASOS.map((p, i) => `<li class="${i < n ? 'ya' : i === n ? 'aqui' : ''}"${i === n ? ' aria-current="step"' : ''}>${p[1]}</li>`).join('')}</ol>`}</div>
      <h2>Mientras esperas</h2><div class="atajos"><a href="#brochure"><img src="/fotos/edificio-800.webp" alt="">Brochure</a><a href="#fotos"><img src="/fotos/sala-800.webp" alt="">Fotos</a><a href="#amenidades"><img src="/fotos/alberca-800.webp" alt="">Amenidades</a></div>
      <h2>Lo que nos mandaste</h2><dl class="datos">${[['Nombre', s.nombre], ['Correo', s.correo], ['WhatsApp', s.telefono], ['Ciudad', s.ciudad], ['Cuántos van a vivir ahí', s.personas], ['Para cuándo', s.mudanza], ['Qué te gustaría saber', s.mensaje]].filter((x) => x[1]).map((x) => `<div><dt>${x[0]}</dt><dd>${esc(x[1])}</dd></div>`).join('')}</dl>
      <button class="liga" type="button" id="borra">Borrar mi solicitud y mis datos</button>`;
    V.querySelector('#borra').onclick = async () => { if (!confirm('Se borran tu solicitud y tus datos. No se puede deshacer. ¿Los borramos?')) return; try { await pide('mia/borrar', {}); datos = await pide('mia'); VER.solicitud(); scrollTo(0, 0); } catch (e) { alert(e.message); } };
  },
  brochure() {
    V.innerHTML = `<h1>Brochure</h1><p class="bajo">El proyecto en ${HOJAS} páginas.</p><a class="boton" href="/brochure/departamento-ideal.pdf" download="Departamento Ideal.pdf">Descargar en PDF</a><div class="hojas">${Array.from({ length: HOJAS }, (_, i) => `<img src="/brochure/${i + 1}.webp" width="1600" height="900" alt="Página ${i + 1} del brochure"${i > 1 ? ' loading="lazy"' : ''}>`).join('')}</div>`;
  },
  fotos() {
    V.innerHTML = `<h1>Fotos</h1><p class="bajo">Toca una para verla completa.</p>${galeria('El departamento', DEPARTAMENTO)}${galeria('El edificio', EDIFICIO)}${galeria('Lo que compartes', AMENIDADES.flatMap((p) => p.lista))}<p class="bajo" style="margin-top:50px">${LEYENDA}</p>`;
  },
  amenidades() {
    V.innerHTML = `<h1>Amenidades</h1><p class="bajo">De arriba abajo, piso por piso. Todas están incluidas en la renta.</p>${AMENIDADES.map((p) => `<h2>${p.piso}</h2>${p.lista.map((a) => `<article class="ameni"><img src="/fotos/${a.foto}-800.webp" srcset="/fotos/${a.foto}-800.webp 800w, /fotos/${a.foto}.webp 1800w" sizes="(max-width: 860px) 92vw, 560px" width="800" height="500" alt="${a.nombre}" loading="lazy"><div><h3>${a.nombre}</h3><p>${a.texto}</p><ul>${a.datos.map((d) => `<li>${d}</li>`).join('')}</ul></div></article>`).join('')}`).join('')}`;
  },
};
for (const [k, [t, d]] of Object.entries(CERRADO)) VER[k] = () => { V.innerHTML = `<div class="tranca"><img src="/fotos/cerrado-${k}.jpg" alt=""><div>${ico(CANDADO)}<h1>${t}</h1><p>${d} Por ahora tu cuenta no tiene acceso.</p></div></div>`; };
for (const [k, [n, t, d, tres, fotos]] of Object.entries(APP)) VER[k] = () => {
  V.innerHTML = `<div class="venta"><div><p class="llega">${ico(CANDADO)}${n}: se activa el día que te entregamos tu departamento</p><h1>${t}</h1><p class="bajo">${d}</p><ul class="tres">${tres.map((x) => `<li><h3>${x[0]}</h3><p>${x[1]}</p></li>`).join('')}</ul></div><figure class="celu"><img src="/capturas/${k}.webp" width="780" height="1560" alt="Pantalla de ${n.toLowerCase()} en la app"><figcaption>Así se ve en la app. Datos de ejemplo.</figcaption></figure></div>${fotos.length ? `<div class="fotos">${fotos.map((x) => foto(x[0], x[1])).join('')}</div><p class="bajo" style="margin-top:26px">${LEYENDA}</p>` : ''}`;
};

V.addEventListener('click', (e) => {
  const b = e.target.closest('[data-foto]'); if (!b) return;
  const l = [...V.querySelectorAll('[data-foto]')], d = document.createElement('dialog'); let i = l.indexOf(b); d.className = 'lupa'; d.setAttribute('aria-label', 'Foto');
  d.innerHTML = '<img alt=""><div><b></b><button class="boton quieto" type="button" data-m="-1" aria-label="Foto anterior">←</button><button class="boton quieto" type="button" data-m="1" aria-label="Foto siguiente">→</button><button class="boton" type="button" data-m="0">Cerrar</button></div>';
  const pon = () => { const x = l[i]; d.querySelector('img').src = `/fotos/${x.dataset.foto}.webp`; d.querySelector('img').alt = d.querySelector('b').textContent = x.dataset.n; }, mueve = (n) => { i = (i + n + l.length) % l.length; pon(); };
  d.onclick = (x) => { const m = x.target.dataset?.m; if (m === '0') d.close(); else if (m) mueve(+m); }; d.onkeydown = (x) => { if (x.key === 'ArrowRight') mueve(1); if (x.key === 'ArrowLeft') mueve(-1); }; d.onclose = () => { d.remove(); b.focus(); };
  document.body.append(d); pon(); d.showModal();
});

try {
  datos = await pide('mia'); const c = { cerrado: true };
  menu({ yo: datos.yo, ver: (k) => VER[k](), grupos: [
    { l: [['solicitud', 'Mi solicitud', 'solicitud'], ['brochure', 'Brochure', 'brochure'], ['fotos', 'Fotos', 'fotos'], ['amenidades', 'Amenidades', 'amenidades']] },
    { t: 'Cuando vivas aquí', l: [['elevador', 'Elevador', 'elevador', c], ['visitas', 'Visitas', 'accesos', c], ['gimnasio', 'Gimnasio', 'gimnasio', c], ['rooftop', 'Rooftop', 'amenidades', c]] },
    { t: 'Sin acceso todavía', l: [['molde', 'Recorrido 3D', 'molde', c], ['planos', 'Planos', 'planos', c], ['muebles', 'Muebles por dentro', 'muebles', c], ['maquinas', 'Cuartos de máquinas', 'maquinas', c]] },
    ...(datos.yo.admin ? [{ t: 'Administrador', l: [['tablero', 'Tablero', 'solicitudes', { href: '/admin' }]] }] : []),
  ] });
} catch (e) { if (e.estado === 401) location.reload(); else V.innerHTML = `<h1>No pudimos abrir tu solicitud</h1><p class="bajo">${esc(e.message)}</p>`; }
