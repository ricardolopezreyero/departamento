// ─────────────────────────────────────────────────────────────────────────────
//  PORTAL DEL SOLICITANTE · su solicitud, el brochure, las fotos y las amenidades.
//  Lo demás ya existe, pero aquí solo se ve que está cerrado: el candado de verdad está en servidor/index.js
// ─────────────────────────────────────────────────────────────────────────────
import { AMENIDADES, DEPARTAMENTO, EDIFICIO, LEYENDA } from '/contenido.js';
import { forma, pide, esc } from '/forma.js';
import { menu, ico, CANDADO } from '/menu.js';
import { pinta, T } from '/hoja.js';
import { PRECIO } from '/contenido.js';
import { ADULTOS, CAMINO, FOTOS, HORAS, INGRESOS, LUGAR, PAGA, PASO } from '/etapas.js';
const V = document.querySelector('#vista'), HOJAS = 8;
const DICE = {
  recibida: ['Cuéntanos de ti', 'Son cinco minutos. Con esto revisamos si el departamento es para ti antes de pedirte nada más.'],
  revision: ['Estamos revisando tu precalificación', 'Te avisamos por WhatsApp. No tienes que hacer nada.'],
  preaprobada: ['Tienes la preaprobación. Queremos conocerte', 'Mándanos fotos, el currículum y las redes de cada adulto que va a vivir ahí. Solo lo ve quien decide.'],
  autorizar: ['Recibimos todo', 'Lo revisa una persona, no una máquina. Te avisamos por WhatsApp.'],
  autorizada: ['Ya tienes tu preautorización', 'Aparta tu lugar en la lista de espera para que te avisemos entre los primeros cuando haya un departamento para ti.'],
  espera: ['Estás en la lista de espera', 'Puede ser en un día o en varios años. Cuando te toque, te avisamos por WhatsApp.'],
  invitada: ['Hay un departamento para ti', ''], acepta: ['Es tuyo', 'Te escribimos por WhatsApp para firmar el contrato y ponernos de acuerdo en el día que entras.'],
  vive: ['Ya es tu casa', 'Tu departamento ya está en la app.'],
  cerrada: ['Por ahora no seguimos con tu solicitud', 'Si quieres saber por qué, o corregir algo, escríbenos al correo del aviso de privacidad.'],
};
const CERRADO = {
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
// El contrato de renta se firma una vez, ya con la autorización y antes de pagar. Si no hay ninguno publicado, este paso no existe (servidor/firma.js)
const ACEPTADOS = ['autorizada', 'espera', 'invitada', 'acepta', 'vive'], fechaLarga = (t) => new Date(t).toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' });
const porFirmar = (s) => !!s && ACEPTADOS.includes(s.estado) && !!s.contrato?.hay && !s.contrato.vigente;
const firmaYa = (s) => `<div class="caja pide"><h2>${s.contrato.firmada ? 'El contrato cambió' : 'Firma tu contrato'}</h2><p>${s.contrato.firmada ? 'Publicamos una versión nueva. Te decimos qué cambió: léela y acéptala para seguir.' : 'Es una sola vez y sirve para todas tus estancias. Léelo con calma: abre con las reglas principales y dos diagramas.'}</p><p style="margin-top:16px"><a class="boton" href="#contrato">${s.contrato.firmada ? 'Ver qué cambió' : 'Leer y firmar mi contrato'}</a></p></div>`;
// Las iniciales van donde termina cada una de estas dos partes del contrato, justo antes de la parte que sigue: [campo, lugar en la firma, cómo se le dice].
// Si alguien le cambia el título a una parte y ya no se encuentra, sus iniciales se piden abajo, junto a la firma
const RUBRICA = { 'las-reglas-principales': ['reglas', 0, 'las reglas principales'], 'como-entras-y-como-pagas': ['diagramas', 1, 'los dos diagramas'] };
const foto = (f, n) => `<button type="button" data-foto="${f}" data-n="${n}"><img src="/fotos/${f}-800.webp" width="800" height="500" alt="" loading="lazy">${n}</button>`;
const galeria = (t, l) => `<h2>${t}</h2><div class="fotos">${l.map((x) => foto(x.foto, x.nombre)).join('')}</div>`;

// ── Lo que toca hacer en cada paso ──────────────────────────────────────────
const opc = (l, v) => `<option value="">Elige una</option>${l.map((x) => `<option${x === v ? ' selected' : ''}>${x}</option>`).join('')}`;
const marca = (n, x) => `<label class="acepto todo"><input type="checkbox" name="${n}"><span>${x}</span></label>`;
async function manda(f, ruta, d) {
  const falla = f.querySelector('.falla'), b = [...f.querySelectorAll('button')]; falla.hidden = true; b.forEach((x) => { x.disabled = true; });
  try { const r = await pide('mia/' + ruta, d); if (r.solicitud) { datos.solicitud = r.solicitud; VER.solicitud(); scrollTo(0, 0); V.focus({ preventScroll: true }); } return r; } catch (e) { falla.textContent = e.message; falla.hidden = false; falla.scrollIntoView({ block: 'center' }); } finally { b.forEach((x) => { x.disabled = false; }); }
}
const SIGUE = {
  recibida(el, s) {
    const p = s.prec || {};
    el.innerHTML = `<h2>Precalifica</h2><form class="forma caja" novalidate>
      <label class="todo"><span>¿En qué ciudad o zona quieres vivir?</span><input name="zona" maxlength="60" value="${esc(s.zona || s.ciudad)}"></label>
      <label><span>Adultos que van a vivir ahí</span><select name="adultos">${Array.from({ length: ADULTOS }, (_, i) => `<option${p.adultos === i + 1 ? ' selected' : ''}>${i + 1}</option>`).join('')}</select></label><label><span>Menores de edad</span><select name="menores">${[0, 1, 2, 3, 4, 5].map((i) => `<option${p.menores === i ? ' selected' : ''}>${i}</option>`).join('')}</select></label>
      <label class="todo"><span>Mascotas <i>(opcional: cuáles y cuántas)</i></span><input name="mascotas" maxlength="80" value="${esc(p.mascotas)}"></label>
      <label class="todo"><span>¿A qué te dedicas y dónde trabajas?</span><input name="ocupacion" maxlength="160" value="${esc(p.ocupacion)}"></label>
      <label><span>¿Cuánto entra a tu casa al mes?</span><select name="ingreso">${opc(INGRESOS, p.ingreso)}</select></label><label><span>¿Quién pagaría la renta?</span><select name="paga">${opc(PAGA, p.paga)}</select></label>
      <p class="todo nota-f">La renta es de ${PRECIO} al mes más IVA, con todo incluido.</p>
      <label class="todo"><span>¿Por qué quieres vivir aquí?</span><textarea name="porque" maxlength="800">${esc(p.porque)}</textarea></label>
      ${marca('vivir', 'Lo quiero para vivir ahí, no para rentarlo ni para poner un negocio.')}${marca('acepto', 'Acepto que usen lo que digo de mis ingresos para revisar mi solicitud, como dice el <a href="/privacidad" target="_blank">aviso de privacidad</a>.')}
      <p class="falla todo" role="alert" hidden></p><button class="boton todo">Enviar para revisión</button></form>`;
    const f = el.querySelector('form'); f.onsubmit = (e) => { e.preventDefault(); manda(f, 'precalifica', { ...Object.fromEntries(new FormData(f)), adultos: +f.adultos.value, menores: +f.menores.value, vivir: f.vivir.checked, acepto: f.acepto.checked }); };
  },
  preaprobada(el, s) {
    const n = s.prec?.adultos || 1, E = s.expediente || [];
    el.innerHTML = `<h2>Tu expediente</h2><form class="caja expe" novalidate>
      <h3>Fotos</h3><p>De ${FOTOS[0]} a ${FOTOS[1]}, donde se vea a ${n === 1 ? 'ti' : 'quienes van a vivir ahí'}. No mandes fotos de menores de edad. A cada foto le quitamos la ubicación antes de guardarla.</p><div class="mias" id="fotos"></div>
      ${Array.from({ length: n }, (_, i) => `<fieldset><legend>${i ? `Persona ${i + 1}` : 'Tú'}</legend><div class="forma"><label class="todo"><span>Nombre completo</span><input data-q="nombre" maxlength="90" value="${esc(E[i]?.nombre ?? (i ? '' : s.nombre))}"></label><label class="todo"><span>Redes sociales <i>(la liga o el usuario; al menos una)</i></span><textarea data-q="redes" maxlength="300" placeholder="Instagram, LinkedIn, Facebook, TikTok">${esc(E[i]?.redes)}</textarea></label>
        <div class="todo"><span class="rotulo">Currículum</span><div class="cv" data-cv="${i}"></div></div><label class="todo"><span>O una liga a su currículum <i>(LinkedIn, Drive)</i></span><input data-q="liga" type="url" maxlength="200" value="${esc(E[i]?.liga)}"></label></div></fieldset>`).join('')}
      ${n > 1 ? marca('acuerdo', 'Las demás personas saben que mando sus datos y están de acuerdo. Ya leyeron el <a href="/privacidad" target="_blank">aviso de privacidad</a>.') : ''}
      <p class="falla" role="alert" hidden></p><button class="boton">Enviar mi expediente</button><p class="guardo" role="status"></p></form>`;
    const f = el.querySelector('form'), falla = f.querySelector('.falla'), G = f.querySelector('.guardo'), lee = () => [...f.querySelectorAll('fieldset')].map((x) => Object.fromEntries([...x.querySelectorAll('[data-q]')].map((q) => [q.dataset.q, q.value])));
    const dice = (t) => { falla.textContent = t; falla.hidden = !t; if (t) falla.scrollIntoView({ block: 'center' }); };
    const pinta = () => {
      const l = s.archivos.filter((a) => a.tipo === 'foto');
      f.querySelector('#fotos').innerHTML = l.map((a, i) => `<figure><img src="/api/archivo/${a.id}" alt="Foto ${i + 1}"><button type="button" class="liga" data-quita="${a.id}">Quitar</button></figure>`).join('') + (l.length < FOTOS[1] ? '<label class="sube"><input type="file" accept="image/*" multiple data-sube="foto"><span>Subir fotos</span></label>' : '');
      f.querySelectorAll('[data-cv]').forEach((c) => { const a = s.archivos.find((x) => x.tipo === 'cv' && x.persona === +c.dataset.cv); c.innerHTML = `${a ? `<a href="/api/archivo/${a.id}">Currículum en PDF</a><button type="button" class="liga" data-quita="${a.id}">Quitar</button>` : ''}<label class="sube chica"><input type="file" accept="application/pdf" data-sube="cv" data-persona="${c.dataset.cv}"><span>${a ? 'Cambiar' : 'Subir PDF'}</span></label>`; });
    }; pinta();
    let espera; f.oninput = (e) => { if (!e.target.dataset.q) return; clearTimeout(espera); espera = setTimeout(async () => { s.expediente = lee(); try { await pide('mia/expediente', { personas: s.expediente }); G.textContent = 'Guardamos lo que llevas.'; } catch {} }, 900); };
    f.onchange = async (e) => {
      const q = e.target; if (!q.dataset.sube) return; const l = [...q.files], tipo = q.dataset.sube; dice(''); q.disabled = true; q.nextElementSibling.textContent = 'Subiendo…';
      try { for (const a of tipo === 'foto' ? l.slice(0, FOTOS[1] - s.archivos.filter((x) => x.tipo === 'foto').length) : l.slice(0, 1)) { const persona = +(q.dataset.persona || 0), { id } = await sube(tipo, persona, tipo === 'foto' ? await achica(a) : a); if (tipo === 'cv') s.archivos = s.archivos.filter((x) => !(x.tipo === 'cv' && x.persona === persona)); s.archivos.push({ id, persona, tipo }); } } catch (x) { dice(x.message); }
      pinta();
    };
    f.onclick = async (e) => { const b = e.target.closest('[data-quita]'); if (!b) return; b.disabled = true; try { await pide('mia/archivo/borrar', { id: b.dataset.quita }); s.archivos = s.archivos.filter((x) => x.id !== b.dataset.quita); } catch (x) { dice(x.message); } pinta(); };
    f.onsubmit = (e) => { e.preventDefault(); clearTimeout(espera); manda(f, 'expediente', { personas: lee(), enviar: true, acuerdo: !!f.acuerdo?.checked }); };
  },
  autorizada: (el, s) => (porFirmar(s) ? void (el.innerHTML = firmaYa(s)) : paga(el, `Aparta tu lugar por $${LUGAR.toLocaleString('en-US')}`)),
  espera(el, s) {
    if (!s.pagado) return paga(el, 'Falta tu pago para conservar tu lugar');
    el.innerHTML = `<div class="caja turno"><p>Tu lugar en ${esc(s.zona)}</p><b>${s.numero}</b><p>${s.numero === 1 ? 'Eres la primera persona a la que le avisamos.' : `Hay ${s.numero - 1} ${s.numero === 2 ? 'persona' : 'personas'} antes que tú.`} Si algún día te toca y no puedes, lo dejas pasar y conservas tu lugar.</p></div>`;
  },
  invitada(el, s) {
    const o = s.oferta; if (!o) return;
    el.innerHTML = `<form class="caja oferta" novalidate><p>Departamento</p><b>${esc(o.depto)}</b><p>${esc(o.zona)}. ${PRECIO} al mes más IVA, con todo incluido.</p><p>${o.vence ? `Contesta antes del <strong>${new Date(o.vence).toLocaleString('es-MX', { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' })}</strong>` : `Desde que te avisemos por WhatsApp tienes ${HORAS} horas para contestar.`} Si no contestas, se lo ofrecemos a quien sigue y tú conservas tu lugar.</p><p class="falla" role="alert" hidden></p><div class="acc"><button class="boton" type="button" data-a="1">Lo quiero</button><button class="boton quieto" type="button" data-a="">Esta vez no puedo</button></div></form>`;
    const f = el.querySelector('form'); f.onclick = (e) => { const b = e.target.closest('[data-a]'); if (b && (b.dataset.a || confirm('Se lo ofrecemos a quien sigue. Tú conservas tu lugar para el próximo. ¿Lo dejas pasar?'))) manda(f, 'oferta', { id: o.id, acepta: !!b.dataset.a }); };
  },
  vive: (el) => { el.innerHTML = '<div class="caja"><a class="boton" href="/app">Abrir la app de mi departamento</a></div>'; },
};
// El pago. Mientras sea demostración lo dice tres veces: arriba, en el botón y después de apretarlo
function paga(el, titulo) {
  el.innerHTML = `<form class="caja cobro" novalidate><h2>${titulo}</h2><ul class="palomas"><li>Es un solo pago, no cada mes.</li><li>Tu lugar es el que tengas en la fila de tu zona el día que pagas.</li><li>No es la renta ni la garantía, y no asegura una fecha.</li></ul><p class="demo"><b>Demostración.</b> Todavía no cobramos: no te pedimos tarjeta y no se mueve dinero. Las condiciones de devolución van a estar aquí antes del primer cobro.</p><p class="falla" role="alert" hidden></p><button class="boton">Simular el pago de $${LUGAR.toLocaleString('en-US')}</button></form>`;
  const f = el.querySelector('form'); f.onsubmit = async (e) => { e.preventDefault(); const r = await manda(f, 'pago', {}); if (r?.demo) await manda(f, 'pago/demo', { id: r.id }); else if (r?.liga) location.assign(r.liga); };
}
// Las fotos se achican en el celular: suben rápido y no llevan más detalle del necesario
async function achica(a) {
  let m; try { m = await createImageBitmap(a, { imageOrientation: 'from-image' }); } catch { throw new Error('No pudimos leer esa foto. Prueba con una en JPG o PNG.'); }
  const k = Math.min(1, 1600 / Math.max(m.width, m.height)), c = document.createElement('canvas'); c.width = Math.round(m.width * k); c.height = Math.round(m.height * k); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(m, 0, 0, c.width, c.height); m.close();
  return new Promise((si, no) => c.toBlob((b) => (b ? si(b) : no(new Error('No pudimos leer esa foto.'))), 'image/jpeg', 0.86));
}
async function sube(tipo, persona, cuerpo) {
  let r; try { r = await fetch(`/api/mia/archivo?tipo=${tipo}&persona=${persona}`, { method: 'POST', headers: { 'content-type': tipo === 'foto' ? 'image/jpeg' : 'application/pdf' }, body: cuerpo }); } catch { throw new Error('No hay conexión. Revisa tu internet e inténtalo otra vez.'); }
  const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.error || 'No se pudo subir.'); return d;
}

const VER = {
  solicitud() {
    const s = datos.solicitud, nombre = esc((s?.nombre || datos.yo.nombre || '').split(' ')[0]);
    if (!s) {
      V.innerHTML = `<h1>${nombre ? `Hola, ${nombre}` : 'Tu solicitud'}</h1><p class="bajo">Con esta cuenta todavía no hay una solicitud. Llénala aquí; es gratis y no te compromete a nada.</p><div class="caja" id="f"></div>`;
      return forma(V.querySelector('#f'), { cuenta: datos.yo, alTerminar: async () => { datos = await pide('mia'); VER.solicitud(); scrollTo(0, 0); } });
    }
    const n = PASO[s.estado] ?? -1, [t, d0] = DICE[s.estado], p = s.prec, c = s.contrato;
    const d = porFirmar(s) && s.estado === 'autorizada' ? 'Firma tu contrato y aparta tu lugar en la lista de espera, para que te avisemos entre los primeros cuando haya un departamento para ti.' : s.estado === 'acepta' && c?.vigente ? 'Tu contrato ya está firmado. Te escribimos por WhatsApp para ponernos de acuerdo en el día que entras.' : d0;
    V.innerHTML = `<h1>Hola, ${nombre}</h1><p class="bajo">Solicitud ${esc(s.folio)}, enviada el ${new Date(s.creada).toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' })}.</p>
      <div class="caja"><p class="estado-t">${t}</p>${d ? `<p>${d}</p>` : ''}${n < 0 ? '' : `<ol class="pasos siete">${CAMINO.map((x, i) => `<li class="${i < n || s.estado === 'vive' ? 'ya' : i === n ? 'aqui' : ''}"${i === n ? ' aria-current="step"' : ''}>${x}</li>`).join('')}</ol>`}${c?.vigente ? `<p style="margin-top:18px">Firmaste tu contrato el ${fechaLarga(c.firmada.cuando)}. <a href="#contrato">Leerlo</a></p>` : ''}</div>
      ${s.pide ? `<div class="caja pide"><h2>Nos falta esto</h2><p>${esc(s.pide)}</p></div>` : ''}<section id="sigue"></section>
      <h2>Mientras esperas</h2><div class="atajos"><a href="#brochure"><img src="/fotos/edificio-800.webp" alt="">Brochure</a><a href="#fotos"><img src="/fotos/sala-800.webp" alt="">Fotos</a><a href="#amenidades"><img src="/fotos/alberca-800.webp" alt="">Amenidades</a></div>
      <h2>Lo que nos mandaste</h2><dl class="datos">${[['Nombre', s.nombre], ['Correo', s.correo], ['WhatsApp', s.telefono], ['Zona', s.zona || s.ciudad], ['Para cuándo', s.mudanza], ['Van a vivir ahí', p ? `${p.adultos} ${p.adultos === 1 ? 'adulto' : 'adultos'}${p.menores ? ` y ${p.menores} ${p.menores === 1 ? 'menor' : 'menores'}` : ''}` : s.personas], ['Mascotas', p?.mascotas], ['A qué te dedicas', p?.ocupacion], ['Ingreso de tu casa al mes', p?.ingreso], ['Quién paga la renta', p?.paga], ['Por qué quieres vivir aquí', p?.porque], ['Qué te gustaría saber', s.mensaje]].filter((x) => x[1]).map((x) => `<div><dt>${x[0]}</dt><dd>${esc(x[1])}</dd></div>`).join('')}</dl>
      <button class="liga" type="button" id="borra">Borrar mi solicitud y mis datos</button>`;
    SIGUE[s.estado]?.(V.querySelector('#sigue'), s); if (porFirmar(s) && s.estado !== 'autorizada') V.querySelector('#sigue').insertAdjacentHTML('afterbegin', firmaYa(s));
    V.querySelector('#borra').onclick = async () => { if (!confirm(`Se borran tu solicitud, tus fotos y tus datos${datos.solicitud.numero ? ', y pierdes tu lugar en la lista' : ''}.${datos.solicitud.contrato?.firmada ? ' Tu contrato firmado se conserva, como dice el aviso de privacidad.' : ''} No se puede deshacer. ¿Los borramos?`)) return; try { await pide('mia/borrar', {}); datos = await pide('mia'); VER.solicitud(); scrollTo(0, 0); } catch (e) { alert(e.message); } };
  },
  // El contrato de renta: se lee, se ponen las iniciales junto a las reglas y a los diagramas, y se firma con el nombre. Una sola vez.
  // `v` = leer una versión que ya firmó. Sin `v`, el servidor entrega la de hoy: firmada, por firmar, o de muestra para el administrador
  async contrato(v = '') {
    const cabeza = '<h1 class="no-imprime">Mi contrato</h1>'; V.innerHTML = `${cabeza}<p class="bajo">Abriendo tu contrato…</p>`; let r;
    try { r = await pide('mia/contrato' + (v ? `?v=${v}` : '')); } catch (e) { if (location.hash === '#contrato') V.innerHTML = `${cabeza}<p class="bajo">${esc(e.message)}</p>`; return; }
    if (location.hash !== '#contrato') return;
    const f = r.firma, n = r.version, ini = f ? f.iniciales.split(' / ') : [], s = datos.solicitud, hora = (t) => `${new Date(t).toLocaleString('es-MX', { timeZone: 'America/Monterrey', day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit', second: '2-digit' })}, hora del centro de México`;
    const rubrica = (k, i, t) => (f ? `<p class="rubrica hecha">Iniciales de quien firma, junto a ${t}: <b>${esc(ini[i] || '')}</b></p>` : `<div class="rubrica no-imprime"><label>Tus iniciales: ya leíste ${t}<input name="${k}" form="firma" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false"${r.muestra ? ' disabled' : ''}></label></div>`);
    const fin = new Map(), sueltas = [];
    for (const [k, q] of Object.entries(RUBRICA)) { const i = r.bloques.findIndex((b) => b.t === 'parte' && b.sec === k); let j = i < 0 ? -1 : r.bloques.findIndex((b, m) => m > i && b.t === 'parte'); while (j > 0 && r.bloques[j - 1].t === 'salto') j--; if (j > 0) fin.set(j - 1, q); else sueltas.push(q); }
    V.innerHTML = `${cabeza}<p class="bajo no-imprime">${f ? 'Es el contrato que firmaste. Sirve para todas tus estancias: si te vas y regresas, es el mismo.' : 'Lo firmas una sola vez y sirve para todas tus estancias. Abre con la idea, las reglas principales y dos diagramas; después van las cláusulas.'}</p>
      ${r.muestra ? `<p class="demo no-imprime"><b>Así lo ve quien firma.</b> ${n.id ? `Es la versión ${n.id}, la publicada.` : 'Todavía no está publicado: es el texto de hoy.'} Desde esta vista no se puede firmar.${r.falta?.length ? ` Para publicarlo falta: ${esc(r.falta.join('; ').toLowerCase())}.` : ''}</p>` : ''}
      ${f ? `<div class="caja no-imprime"><p class="estado-t">Firmaste tu contrato</p><p>El ${hora(f.cuando)}. Versión ${n.id}.</p><div style="display:flex;flex-wrap:wrap;gap:12px;margin-top:22px"><button class="boton" type="button" id="pdf">Guardar en PDF</button>${s?.estado === 'autorizada' && !r.nueva ? '<a class="boton quieto" href="#solicitud">Seguir: apartar mi lugar</a>' : ''}</div></div>` : ''}
      ${r.nueva ? '<div class="caja pide no-imprime"><h2>Hay una versión nueva</h2><p>Esta es la que firmaste. Para contratar otra vez hay que aceptar la nueva.</p><p style="margin-top:16px"><button class="boton" type="button" data-v="">Ver qué cambió</button></p></div>' : ''}
      ${r.cambios ? `<div class="caja pide no-imprime"><h2>Qué cambió desde que firmaste</h2><p>Firmaste la versión ${r.anterior.version} el ${hora(r.anterior.cuando)}. Esta es la versión ${n.id}. <button class="liga" type="button" data-v="${r.anterior.version}">Leer la que firmé</button></p>
        ${r.cambios.nuevos.length + r.cambios.quitados.length ? '' : '<p style="margin-top:12px">El texto es el mismo; cambió solo la forma.</p>'}${[['nuevos', 'Ahora dice'], ['quitados', 'Ya no dice']].map(([k, t]) => r.cambios[k].map((c) => `<p style="margin-top:14px"><b>${t}, en «${esc(c.donde)}»:</b><br>${T(c.x).replace(/\n/g, '<br>')}</p>`).join('')).join('')}</div>` : ''}
      <article class="hoja" style="margin-top:28px">${r.bloques.map((b, i) => pinta(b) + (fin.has(i) ? rubrica(...fin.get(i)) : '')).join('')}${f ? sueltas.map((q) => rubrica(...q)).join('') : ''}
        ${f ? `<div class="constancia"><h3>Firma electrónica</h3><p>Firmado por <b>${esc(f.nombre)}</b>, con la cuenta ${esc(datos.yo.correo)}, el ${hora(f.cuando)}.</p><p>Versión ${n.id} del contrato, publicada el ${fechaLarga(n.hecha)}.</p><p>Huella del texto firmado:<br><code>${esc(f.huella)}</code></p><p>Sello de la firma:<br><code>${esc(f.sello)}</code></p></div>` : ''}</article>
      ${f ? '' : `<form id="firma" class="forma caja no-imprime" novalidate style="margin-top:28px;max-width:940px"><h2 class="todo" style="margin:0">${r.anterior ? 'Acepta la versión nueva' : 'Firma tu contrato'}</h2>
        <p class="todo">Al firmar aceptas este contrato completo, en su versión ${n.id || 'publicada'}. Queda guardado con la fecha, la hora y el texto exacto. Tu copia está siempre aquí, en «Mi contrato», y la puedes guardar en PDF.</p>
        ${sueltas.map(([k, , t]) => `<label><span>Tus iniciales: ya leíste ${t}</span><input name="${k}" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false"${r.muestra ? ' disabled' : ''}></label>`).join('')}
        <label class="todo"><span>Tu nombre completo, como aparece en tu identificación</span><input name="nombre" maxlength="120" autocomplete="name"${r.muestra ? ' disabled' : ''}></label>
        <label class="acepto todo"><input type="checkbox" name="acepto"${r.muestra ? ' disabled' : ''}><span>Leí el contrato completo, con sus reglas principales, sus dos diagramas y sus anexos. Lo acepto y lo firmo con mi nombre. También acepto el <a href="/privacidad" target="_blank">aviso de privacidad</a>, que dice qué se guarda de mi firma.</span></label>
        <p class="falla todo" role="alert" hidden></p><button class="boton todo"${r.muestra ? ' disabled' : ''}>${r.anterior ? 'Aceptar y firmar la versión nueva' : 'Firmar mi contrato'}</button></form>`}`;
    V.querySelectorAll('[data-v]').forEach((b) => { b.onclick = () => { VER.contrato(b.dataset.v); scrollTo(0, 0); }; });
    const pdf = V.querySelector('#pdf'); if (pdf) pdf.onclick = () => { const t = document.title; document.title = `Contrato de renta Departamento Ideal, versión ${n.id}`; print(); document.title = t; };
    const fo = V.querySelector('#firma'); if (!fo) return;
    fo.oninput = () => { fo.querySelector('.falla').hidden = true; };
    fo.onsubmit = async (e) => {
      e.preventDefault(); const falla = fo.querySelector('.falla'), b = fo.querySelector('button'), dice = (t, q) => { falla.textContent = t; falla.hidden = false; (q || falla).scrollIntoView({ block: 'center' }); q?.focus({ preventScroll: true }); };
      // Lo que falta se dice aquí mismo y se lleva a la persona a ese lugar; el servidor lo revisa otra vez
      for (const k of ['reglas', 'diagramas']) if (fo.elements[k].value.replace(/[\s.]/g, '').length < 2) return dice(`Faltan tus iniciales junto a ${RUBRICA[k === 'reglas' ? 'las-reglas-principales' : 'como-entras-y-como-pagas'][2]}.`, fo.elements[k]);
      falla.hidden = true; b.disabled = true;
      try { await pide('mia/firma', { version: n.id, nombre: fo.nombre.value, reglas: fo.elements.reglas.value, diagramas: fo.elements.diagramas.value, acepto: fo.acepto.checked }); datos = await pide('mia'); await VER.contrato(); scrollTo(0, 0); V.focus({ preventScroll: true }); } catch (x) { dice(x.message); } finally { b.disabled = false; }
    };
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
  datos = await pide('mia'); const c = { cerrado: true }, k = datos.solicitud?.contrato || datos.contrato, conContrato = datos.yo.admin || !!k?.firmada || (!!k?.hay && ACEPTADOS.includes(datos.solicitud?.estado));
  menu({ yo: datos.yo, ver: (k) => VER[k](), grupos: [
    { l: [['solicitud', 'Mi solicitud', 'solicitud'], ...(conContrato ? [['contrato', 'Mi contrato', 'llave']] : []), ['molde', 'El edificio en 3D', 'molde', { href: '/3d' }], ['brochure', 'Brochure', 'brochure'], ['fotos', 'Fotos', 'fotos'], ['amenidades', 'Amenidades', 'amenidades']] },
    { t: 'Cuando vivas aquí', l: [['elevador', 'Elevador', 'elevador', c], ['visitas', 'Visitas', 'accesos', c], ['gimnasio', 'Gimnasio', 'gimnasio', c], ['rooftop', 'Rooftop', 'amenidades', c]] },
    { t: 'Sin acceso todavía', l: [['planos', 'Planos', 'planos', c], ['muebles', 'Muebles por dentro', 'muebles', c], ['maquinas', 'Cuartos de máquinas', 'maquinas', c]] },
    ...(datos.yo.admin ? [{ t: 'Administrador', l: [['tablero', 'Tablero', 'solicitudes', { href: '/admin' }]] }] : []),
  ] });
} catch (e) { if (e.estado === 401) location.reload(); else V.innerHTML = `<h1>No pudimos abrir tu solicitud</h1><p class="bajo">${esc(e.message)}</p>`; }
