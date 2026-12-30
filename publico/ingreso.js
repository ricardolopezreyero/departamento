// ─────────────────────────────────────────────────────────────────────────────
//  PORTAL DEL SOLICITANTE · su solicitud, el brochure, las fotos y las amenidades.
//  Lo demás ya existe, pero aquí solo se ve que está cerrado: el candado de verdad está en servidor/index.js
// ─────────────────────────────────────────────────────────────────────────────
import { AMENIDADES, DEPARTAMENTO, EDIFICIO, LEYENDA } from '/contenido.js';
import { forma, pide, esc } from '/forma.js';
import { menu, ico, CANDADO } from '/menu.js';
import { fechaLarga, guarda, hoja, hora } from '/hoja.js';
import { PRECIO } from '/contenido.js';
import { ADULTOS, CAMINO, FOTOS, HORAS, INGRESOS, PAGA, PASO } from '/etapas.js';
import { escoge, ficha } from '/ingreso-deptos/deptos.js';
const V = document.querySelector('#vista'), HOJAS = 8;
const DICE = {
  recibida: ['Cuéntanos de ti', 'Son cinco minutos. Con esto revisamos si el departamento es para ti antes de pedirte nada más.'],
  revision: ['Estamos revisando tu precalificación', 'Te avisamos por WhatsApp. No tienes que hacer nada.'],
  preaprobada: ['Tienes la preaprobación. Queremos conocerte', 'Mándanos fotos, el currículum y las redes de cada adulto que va a vivir ahí. Solo lo ve quien decide.'],
  autorizar: ['Recibimos todo', 'Lo revisa una persona, no una máquina. Te avisamos por WhatsApp.'],
  autorizada: ['Te aceptamos', ''],
  espera: ['Estás en la lista de espera', 'Cuando se desocupe un departamento, lo escoges aquí mismo. Te avisamos por WhatsApp.'],
  invitada: ['Escoge tu departamento', ''], acepta: ['Es tuyo', 'Te escribimos por WhatsApp para ponernos de acuerdo en el día que entras.'],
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
  visitas: ['Visitas', 'Tu visita llega con 6 dígitos', 'Le mandas un código por mensaje. Lo marca en el elevador, llega directo a tu lobby y la pantalla le avisa que es ahí. Nunca le dice el piso ni el departamento.', [['Un código para cada quien', 'De 4 dígitos para los de tu casa, y tú los escoges. De 6 para tu familia y tus visitas.'], ['El repartidor sube, deja y baja', 'Su código sirve una vez. El elevador lo espera 45 segundos y lo regresa.'], ['Sabes quién vino', 'Queda el día, la hora y una foto de quien marcó el código. Solo la ven los de tu departamento.']], []],
  oficina: ['Oficina', 'Tu junta, abajo de tu casa', 'Un work space y tres salas de juntas. Escoges la hora, tocas el día y queda apartada.', [['La sala es solo tuya', 'Caben seis y la puerta se cierra.'], ['Contacto y red en cada mesa', 'Llegas, conectas y empiezas.'], ['También el cine', 'La sala completa, para ti, a la hora que apartes.']], [['juntas', 'Una de las tres salas de juntas'], ['workspace', 'El work space'], ['cine', 'La sala de cine']]],
  consumos: ['Consumos', 'Ves lo que gastas, mes por mes', 'Tu luz, tu agua y tu internet en una gráfica, contra el mes pasado y contra el año pasado.', [['Sabes cuánto llevas', 'Y cuánto te queda de lo incluido, antes de que termine el mes.'], ['Te compara con tu edificio', 'Con el promedio. Nadie ve lo de nadie.'], ['Sin sorpresas', 'Si te pasas, ves cuánto y a qué precio. Se cobra al costo.']], []],
  gimnasio: ['Gimnasio', 'Llega cuando está vacío', 'Cada vecino dice a qué hora va. Tú ves la hora más llena y la más tranquila antes de bajar.', [['Quince días de una vez', 'Escoges tu hora y tocas los días que vas. Quedan apartados al momento.'], ['Apartas tu lugar', 'Para ti o hasta para cuatro. Cuando se llena, se cierra.'], ['Tus vecinos no ven quién', 'Se dice cuántos van, nunca sus nombres.']], [['gym', 'Abierto las 24 horas']]],
  rooftop: ['Rooftop', 'Una terraza solo para ti, cada 11 días', 'Con asador y mesa, y tres de cada cuatro veces con alberca. Sin pagar aparte.', [['Tú eliges la temperatura', 'De 26 a 32 grados. Cuando llegas, el agua ya está así.'], ['Invitas con un código', 'Tus invitados suben directo al rooftop.'], ['Te avisa', 'La tarde anterior y la mañana de tu día. Si no puedes ir, lo sueltas y un vecino lo toma.']], [['alberca', 'La alberca de tu terraza']]],
};
let datos;
// El contrato de renta se firma una vez, en la liga personal de cada quien (/firma#…, servidor/firma.js). Después se paga la cuota de ingreso y se escoge departamento
const ACEPTADOS = ['autorizada', 'espera', 'invitada', 'acepta', 'vive'], pesos = (n) => '$' + n.toLocaleString('en-US');
const porFirmar = (s) => !!s && ACEPTADOS.includes(s.estado) && !!s.contrato?.hay && !s.contrato.vigente;
const firmaYa = (s) => `<div class="caja pide"><h2>${s.contrato.firmada ? 'El contrato cambió' : 'Firma tu contrato'}</h2><p>${s.contrato.firmada ? 'Publicamos una versión nueva. Lee qué cambió y fírmala para seguir.' : 'Lo lees y lo firmas con el dedo, desde tu celular. Es una sola vez y sirve para todas tus estancias.'}</p><p style="margin-top:16px"><a class="boton" href="${esc(s.contrato.liga)}">${s.contrato.firmada ? 'Ver qué cambió y firmar' : 'Leer y firmar mi contrato'}</a></p></div>`;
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
    const p = s.prec || {}, eds = s.edificios || [], dice = `${s.zona || s.ciudad}`, aqui = eds.length && (/monterrey|san pedro|garza|valle oriente|nuevo le[oó]n/i.test(dice) && eds.some((e) => /nuevo le[oó]n/i.test(e.ciudad)) || eds.some((e) => dice === e.zona || e.ciudad.includes(dice)));
    el.innerHTML = `<h2>Precalifica</h2><form class="forma caja" novalidate>
      <label class="todo"><span>¿Dónde quieres vivir?</span><select name="edificio">${eds.length ? '' : '<option value="" selected>Otra ciudad o zona</option>'}${eds.map((e) => `<option value="${e.clave}">${esc(e.nombre)}, en ${esc(e.zona)}, ${esc(e.ciudad)}</option>`).join('')}${eds.length ? `<option value=""${aqui ? '' : ' selected'}>Otra ciudad o zona</option>` : ''}</select></label>
      <label class="todo" id="otra"${aqui ? ' hidden' : ''}><span>¿En qué ciudad o zona? <i>(te avisamos cuando abramos ahí)</i></span><input name="zona" maxlength="60" value="${aqui ? '' : esc(s.zona || s.ciudad)}"></label>
      <label><span>Adultos que van a vivir ahí</span><select name="adultos">${Array.from({ length: ADULTOS }, (_, i) => `<option${p.adultos === i + 1 ? ' selected' : ''}>${i + 1}</option>`).join('')}</select></label><label><span>Menores de edad</span><select name="menores">${[0, 1, 2, 3, 4, 5].map((i) => `<option${p.menores === i ? ' selected' : ''}>${i}</option>`).join('')}</select></label>
      <label class="todo"><span>Mascotas <i>(opcional: cuáles y cuántas)</i></span><input name="mascotas" maxlength="80" value="${esc(p.mascotas)}"></label>
      <label class="todo"><span>¿A qué te dedicas y dónde trabajas?</span><input name="ocupacion" maxlength="160" value="${esc(p.ocupacion)}"></label>
      <label><span>¿Cuánto entra a tu casa al mes?</span><select name="ingreso">${opc(INGRESOS, p.ingreso)}</select></label><label><span>¿Quién pagaría la renta?</span><select name="paga">${opc(PAGA, p.paga)}</select></label>
      <p class="todo nota-f">La renta es de ${PRECIO} al mes más IVA, con todo incluido.</p>
      <label class="todo"><span>¿Por qué quieres vivir aquí?</span><textarea name="porque" maxlength="800">${esc(p.porque)}</textarea></label>
      ${marca('vivir', 'Lo quiero para vivir ahí, no para rentarlo ni para poner un negocio.')}${marca('acepto', 'Acepto que usen lo que digo de mis ingresos para revisar mi solicitud, como dice el <a href="/privacidad" target="_blank">aviso de privacidad</a>.')}
      <p class="falla todo" role="alert" hidden></p><button class="boton todo">Enviar para revisión</button></form>`;
    const f = el.querySelector('form'); f.edificio.onchange = () => { el.querySelector('#otra').hidden = !!f.edificio.value; }; f.onsubmit = (e) => { e.preventDefault(); manda(f, 'precalifica', { ...Object.fromEntries(new FormData(f)), adultos: +f.adultos.value, menores: +f.menores.value, vivir: f.vivir.checked, acepto: f.acepto.checked }); };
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
  autorizada(el, s) { if (porFirmar(s)) el.innerHTML = firmaYa(s); else if (s.contrato.hay) paga(el, s); },
  espera(el, s) {
    if (!s.pagado) return paga(el, s);
    el.innerHTML = `<div class="caja turno"><p>Tu lugar en ${esc(s.zona)}</p><b>${s.numero}</b><p>${s.numero === 1 ? 'Eres la primera persona a la que le avisamos.' : `Hay ${s.numero - 1} ${s.numero === 2 ? 'persona' : 'personas'} antes que tú.`} Si algún día te toca y no puedes, lo dejas pasar y conservas tu lugar.</p></div>${s.disponibles ? `<form class="caja" style="margin-top:18px" novalidate><p>${s.disponibles === 1 ? 'Hoy hay 1 departamento libre' : `Hoy hay ${s.disponibles} departamentos libres`} en tu zona.</p><p class="falla" role="alert" hidden></p><button class="boton" style="margin-top:14px">Ahora sí quiero escoger</button></form>` : ''}`;
    const f = el.querySelector('form'); if (f) f.onsubmit = (e) => { e.preventDefault(); manda(f, 'escoger', {}); };
  },
  invitada(el, s) {
    const o = s.oferta; if (!o?.libres?.length) return;
    escoge(el, { libres: o.libres, suyo: o.clave, edificios: s.edificios, alEscoger: (f, depto) => manda(f, 'oferta', { id: o.id, acepta: true, depto }).then((r) => { if (!r) recarga(); }), alPasar: (f) => { if (confirm('Conservas tu lugar y te avisamos cuando haya otro departamento. ¿Lo dejas para después?')) manda(f, 'oferta', { id: o.id, acepta: false }); } });
  },
  acepta(el, s) { if (s.casa) el.innerHTML = `<div class="caja suyo">${ficha(s.casa.depto, { ...s.edificios[0], ...s.casa, nombre: s.edificios[0]?.nombre })}</div>`; },
  vive: (el) => { el.innerHTML = '<div class="caja"><a class="boton" href="/app">Abrir la app de mi departamento</a></div>'; },
};
// Si alguien más escogió ese departamento un segundo antes, la torre se vuelve a pintar con los que quedan, y se dice por qué
async function recarga() {
  const t = V.querySelector('.decide .falla')?.textContent; datos = await pide('mia'); VER.solicitud(); const f = V.querySelector('.decide .falla'); if (f && t) { f.textContent = t; f.hidden = false; }
}
// El pago de la cuota de ingreso. El monto lo pone el servidor. Solo se abre si hay un departamento libre: así, quien paga siempre escoge.
// Mientras sea demostración lo dice tres veces: arriba, en el botón y después de apretarlo
function paga(el, s) {
  const c = s.contrato.cuota, n = s.disponibles;
  if (!n) return void (el.innerHTML = `<div class="caja"><h2 style="margin:0 0 10px">Todavía no pagas nada</h2><p>Hoy no hay departamentos libres en ${esc(s.zona)}. En cuanto haya uno te avisamos por WhatsApp, pagas tu cuota de ingreso y lo escoges.</p></div>`);
  el.innerHTML = `<form class="caja cobro" novalidate><h2>Paga tu cuota de ingreso</h2><dl class="datos una cuenta-c">${[[`${c.meses === 2 ? 'Dos' : c.meses} meses de renta`, c.importe], ['IVA', c.iva], ['Total', c.total]].map(([a, b]) => `<div><dt>${a}</dt><dd>${pesos(b)}</dd></div>`).join('')}</dl><ul class="palomas"><li>Se paga una sola vez, para entrar. No es tu primer mes y no se devuelve.</li><li>${n === 1 ? 'Hoy hay 1 departamento libre' : `Hoy hay ${n} departamentos libres`} en ${esc(s.zona)}. Al pagar, escoges el tuyo.</li>${s.edificios.map((e) => `<li>${esc(e.nombre)}: ${e.entrega ? `se entrega en ${esc(e.entrega)}` : 'todavía no hay fecha de entrega'}.</li>`).join('')}</ul><p class="demo"><b>Demostración.</b> Todavía no cobramos: no te pedimos tarjeta y no se mueve dinero.</p><p class="falla" role="alert" hidden></p><button class="boton">Simular el pago de ${pesos(c.total)}</button></form>`;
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
    const o = s.oferta, d = s.estado === 'autorizada' ? (!c.hay ? 'Estamos terminando tu contrato. Te avisamos por WhatsApp en cuanto lo puedas firmar.' : porFirmar(s) ? 'Firma tu contrato. Después pagas tu cuota de ingreso y escoges tu departamento.' : 'Ya firmaste. Sigue tu cuota de ingreso y después escoges tu departamento.')
      : s.estado === 'invitada' && o ? `Ya pagaste. Toca un departamento para ver exactamente cómo es. ${o.vence ? `Tienes hasta el ${new Date(o.vence).toLocaleString('es-MX', { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' })}.` : `Desde que te avisemos por WhatsApp tienes ${HORAS} horas.`}`
      : s.estado === 'acepta' && o ? `Escogiste el ${esc(o.nombre)} y tu contrato ya está firmado. ${d0}` : d0;
    V.innerHTML = `<h1>Hola, ${nombre}</h1><p class="bajo">Solicitud ${esc(s.folio)}, enviada el ${new Date(s.creada).toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' })}.</p>
      <div class="caja"><p class="estado-t">${t}</p>${d ? `<p>${d}</p>` : ''}${n < 0 ? '' : `<ol class="pasos siete">${CAMINO.map((x, i) => `<li class="${i < n || s.estado === 'vive' ? 'ya' : i === n ? 'aqui' : ''}"${i === n ? ' aria-current="step"' : ''}>${x}</li>`).join('')}</ol>`}${c?.vigente ? `<p style="margin-top:18px">Firmaste tu contrato el ${fechaLarga(c.firmada.cuando)}. <a href="#contrato">Leerlo</a></p>` : ''}</div>
      ${s.pide ? `<div class="caja pide"><h2>Nos falta esto</h2><p>${esc(s.pide)}</p></div>` : ''}<section id="sigue"></section>
      <h2>Mientras esperas</h2><div class="atajos"><a href="#brochure"><img src="/fotos/edificio-800.webp" alt="">Brochure</a><a href="#fotos"><img src="/fotos/sala-800.webp" alt="">Fotos</a><a href="#amenidades"><img src="/fotos/alberca-800.webp" alt="">Amenidades</a></div>
      <h2>Lo que nos mandaste</h2><dl class="datos">${[['Nombre', s.nombre], ['Correo', s.correo], ['WhatsApp', s.telefono], ['Zona', s.zona || s.ciudad], ['Departamento', s.casa?.nombre], ['Para cuándo', s.mudanza], ['Van a vivir ahí', p ? `${p.adultos} ${p.adultos === 1 ? 'adulto' : 'adultos'}${p.menores ? ` y ${p.menores} ${p.menores === 1 ? 'menor' : 'menores'}` : ''}` : s.personas], ['Mascotas', p?.mascotas], ['A qué te dedicas', p?.ocupacion], ['Ingreso de tu casa al mes', p?.ingreso], ['Quién paga la renta', p?.paga], ['Por qué quieres vivir aquí', p?.porque], ['Qué te gustaría saber', s.mensaje]].filter((x) => x[1]).map((x) => `<div><dt>${x[0]}</dt><dd>${esc(x[1])}</dd></div>`).join('')}</dl>
      <button class="liga" type="button" id="borra">Borrar mi solicitud y mis datos</button>`;
    SIGUE[s.estado]?.(V.querySelector('#sigue'), s); if (porFirmar(s) && s.estado !== 'autorizada') V.querySelector('#sigue').insertAdjacentHTML('afterbegin', firmaYa(s));
    V.querySelector('#borra').onclick = async () => { if (!confirm(`Se borran tu solicitud, tus fotos y tus datos${datos.solicitud.numero ? ', y pierdes tu lugar en la lista' : ''}.${datos.solicitud.contrato?.firmada ? ' Tu contrato firmado se conserva, como dice el aviso de privacidad.' : ''} No se puede deshacer. ¿Los borramos?`)) return; try { await pide('mia/borrar', {}); datos = await pide('mia'); VER.solicitud(); scrollTo(0, 0); } catch (e) { alert(e.message); } };
  },
  // El contrato que ya firmó. Se firma en su liga personal, no aquí
  async contrato() {
    const cabeza = '<h1 class="no-imprime">Mi contrato</h1>', s = datos.solicitud; if (!s?.contrato?.firmada && porFirmar(s)) { V.innerHTML = `${cabeza}<p class="bajo">Todavía no lo firmas.</p>${firmaYa(s)}`; return; }
    V.innerHTML = `${cabeza}<p class="bajo">Abriendo tu contrato…</p>`; let r;
    try { r = await pide('mia/contrato'); } catch (e) { if (location.hash === '#contrato') V.innerHTML = `${cabeza}<p class="bajo">${esc(e.message)}</p>`; return; }
    if (location.hash !== '#contrato') return;
    V.innerHTML = `${cabeza}<p class="bajo no-imprime">Lo firmaste el ${hora(r.firma.cuando)}. Sirve para todas tus estancias: si te vas y regresas, es el mismo.</p>${r.nueva ? `<div class="no-imprime" style="margin-bottom:24px">${firmaYa(s)}</div>` : ''}<p class="no-imprime"><button class="boton" type="button" id="pdf">Guardar en PDF</button></p><div style="margin-top:28px">${hoja(r)}</div>`;
    V.querySelector('#pdf').onclick = () => guarda(r.version);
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
  datos = await pide('mia'); const c = { cerrado: true }, k = datos.solicitud?.contrato || datos.contrato, conContrato = !!k?.firmada || (!!k?.hay && ACEPTADOS.includes(datos.solicitud?.estado));
  menu({ yo: datos.yo, ver: (k) => VER[k](), grupos: [
    { l: [['solicitud', 'Mi solicitud', 'solicitud'], ...(conContrato ? [['contrato', 'Mi contrato', 'llave']] : []), ['molde', 'El edificio en 3D', 'molde', { href: '/3d' }], ['brochure', 'Brochure', 'brochure'], ['fotos', 'Fotos', 'fotos'], ['amenidades', 'Amenidades', 'amenidades']] },
    { t: 'Cuando vivas aquí', l: [['elevador', 'Elevador', 'elevador', c], ['visitas', 'Visitas', 'accesos', c], ['rooftop', 'Rooftop', 'amenidades', c], ['gimnasio', 'Gimnasio', 'gimnasio', c], ['oficina', 'Oficina', 'oficina', c], ['consumos', 'Consumos', 'consumos', c]] },
    { t: 'Sin acceso todavía', l: [['planos', 'Planos', 'planos', c], ['muebles', 'Muebles por dentro', 'muebles', c], ['maquinas', 'Cuartos de máquinas', 'maquinas', c]] },
    ...(datos.yo.admin ? [{ t: 'Administrador', l: [['tablero', 'Tablero', 'solicitudes', { href: '/admin' }]] }] : []),
  ] });
} catch (e) { if (e.estado === 401) location.reload(); else V.innerHTML = `<h1>No pudimos abrir tu solicitud</h1><p class="bajo">${esc(e.message)}</p>`; }
