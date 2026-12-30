// ─────────────────────────────────────────────────────────────────────────────
//  REVISIÓN · cada contrato en su hoja, editable párrafo por párrafo; sus observaciones y su historial
//  Son dos documentos: el fideicomiso (contrato.js) y el contrato de renta (renta.js). Lo que se corrige a mano se guarda encima (iteracion.js).
//  Observaciones e Historial muestran un documento a la vez, y recuerdan cuál. En Firmas se publica el contrato de renta en la aplicación y se ve quién lo firmó.
// ─────────────────────────────────────────────────────────────────────────────
import { pide, esc } from '/forma.js';
import { contrato, pendientes, REVISAR } from '/fideicomiso/contrato.js';
import { renta, pendientesRenta, REVISAR_RENTA } from '/fideicomiso/renta.js';
import { word } from '/fideicomiso/word.js';
import { pinta, T } from '/hoja.js';
import { claves, aplica, limpios, plano, paraFirmar } from '/fideicomiso/iteracion.js';

const V = document.querySelector('#vista'), $ = (s, e = V) => e.querySelector(s), $$ = (s, e = V) => [...e.querySelectorAll(s)];
// El tablero abre como la persona lo dejó
const guarda = (k, v) => { try { localStorage.setItem('fid_' + k, v); } catch { /* sin memoria: abre con lo de fábrica */ } }, lee = (k) => { try { return localStorage.getItem('fid_' + k); } catch { return null; } };
const cuando = (t) => new Date(t).toLocaleString('es-MX', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
const baja = (nombre, blob) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
const ESTADO = { abierta: 'Por resolver', aplicada: 'Ya está en el texto', descartada: 'Descartada' }, TOCA = ['Ricardo', 'Banco', 'Notaría', 'Fiscalista', 'Abogado', 'Constructor', 'Agente de seguros'];
const plural = (n, uno, varios) => (n === 1 ? `1 ${uno}` : `${n} ${varios}`);
// La misma huella que guarda el servidor de cada versión publicada (servidor/firma.js)
const sha = async (t) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, '0')).join('');
// Los dos documentos. `ver` es su sección del menú; `el` es cómo se le nombra dentro de una frase
const DOCS = {
  fideicomiso: { ver: 'contrato', titulo: 'El fideicomiso', el: 'el fideicomiso', corto: 'Fideicomiso', archivo: 'Fideicomiso Departamento Ideal', arma: contrato, falta: pendientes, revisar: REVISAR, pie: 'Quién tiene que revisarlo antes de firmar', bajo: 'Abre con las reglas principales y dos diagramas del dinero; después van las cláusulas. Se arma con los datos de las otras secciones, y aquí mismo se corrige párrafo por párrafo.' },
  renta: { ver: 'renta', titulo: 'Contrato de renta', el: 'el contrato de renta', corto: 'Contrato de renta', archivo: 'Contrato de renta Departamento Ideal', arma: renta, falta: pendientesRenta, revisar: REVISAR_RENTA, pie: 'Qué hay que confirmar antes de publicarlo en la aplicación', bajo: 'Es el contrato que cada residente firma una sola vez, en la aplicación. Abre con la idea, las reglas principales y dos diagramas; después van las cláusulas. Aquí mismo se corrige párrafo por párrafo.' },
};
const docHoy = () => (lee('doc') === 'renta' ? 'renta' : 'fideicomiso');

export function revision({ D, hoy, carga, falla }) {
  const solo = (doc, l) => l.filter((x) => (x.doc || 'fideicomiso') === doc);
  const arma = (doc) => { const { bloques: base } = DOCS[doc].arma(D(), hoy()), secciones = claves(base); return { secciones, ...aplica(base, solo(doc, D().it.cambios)) }; };
  const otra = async (f, ver) => { const y = scrollY; try { await f(); await carga(); ver(); scrollTo(0, y); } catch (e) { falla(e); } };
  const cambia = (doc, d) => pide('admin/contrato/cambio', { ...d, doc }), observa = (doc, d) => pide('admin/contrato/observacion', { ...d, doc });
  // Las dos pestañas con que Observaciones e Historial cambian de documento
  const pestanas = (doc) => `<div class="chips-f docs" id="docs">${Object.entries(DOCS).map(([k, x]) => `<button type="button" data-doc="${k}" aria-pressed="${k === doc}">${x.corto}</button>`).join('')}</div>`, alCambiar = (ver) => { $('#docs').onclick = (e) => { if (e.target.dataset.doc) { guarda('doc', e.target.dataset.doc); ver(); } }; };

  const hoja = (doc) => {
      const Q = DOCS[doc], yo = () => hoja(doc); guarda('doc', doc);
      if (!D().corrida) { V.innerHTML = `<h1>${Q.titulo}</h1><p class="bajo">Primero guarda la corrida del inversionista: de ahí salen los montos.</p>`; return; }
      const { bloques, revisar } = arma(doc), falta = Q.falta(D()), edita = lee('edita') === '1', abiertas = solo(doc, D().it.observaciones).filter((o) => o.estado === 'abierta'), tocados = bloques.filter((b) => b.cambio).length;
      const marca = (b, clase = '') => { const c = [clase, b.quitado ? 'quitado' : b.nuevo ? 'nuevo' : b.cambio ? 'tocado' : ''].filter(Boolean).join(' '); return `${c ? ` class="${c}"` : ''}${b.k ? ` data-k="${b.k}"${edita ? ' tabindex="0" role="button" aria-label="Editar este párrafo"' : ''}` : ''}`; };
      const chip = (b) => { const n = abiertas.filter((o) => o.ancla === b.sec).length; return n ? ` <button class="obs-n no-imprime" type="button" data-obs="${b.sec}">${plural(n, 'observación', 'observaciones')}</button>` : ''; };
      const dibuja = (b) => pinta(b, { marca, chip });
      V.innerHTML = `<div class="no-imprime"><h1>${Q.titulo}</h1><p class="bajo">${Q.bajo}</p>
        <div class="fila-b" style="margin:0 0 18px"><button class="boton" type="button" id="word">Descargar en Word</button><button class="boton quieto" type="button" id="pdf">Imprimir o guardar en PDF</button><button class="boton quieto" type="button" id="edita" aria-pressed="${edita}">${edita ? 'Terminar de editar' : 'Editar el texto'}</button></div>
        <p class="bajo va"><a href="#observaciones">${plural(abiertas.length, 'observación por resolver', 'observaciones por resolver')}</a> · <a href="#historial">${plural(tocados, 'párrafo cambiado a mano', 'párrafos cambiados a mano')}</a>${doc === 'renta' ? ` · <a href="#firmas">${D().firmas.publicadas[0] ? `Publicada en la aplicación la versión ${D().firmas.publicadas[0].id}` : 'Sin publicar en la aplicación'}</a>` : ''}${edita ? ' · Toca cualquier párrafo para corregirlo. Los cambiados llevan una raya naranja.' : ''}</p>
        ${revisar.length ? `<p class="alerta"><b>${plural(revisar.length, 'cambio ya no encuentra su párrafo', 'cambios ya no encuentran su párrafo')}</b>, porque cambió un dato o el texto de origen. No se perdieron: <a href="#historial">revísalos en el historial</a>.</p>` : ''}
        ${falta.length ? `<details class="falta"><summary>${falta.length === 1 ? 'Falta un dato' : `Faltan ${falta.length} datos`}. En el contrato van marcados en amarillo</summary><ul>${falta.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></details>` : '<p class="bajo">Tiene todos los datos.</p>'}</div>
        <article class="hoja${edita ? ' edita' : ''}">${bloques.map(dibuja).join('')}</article>
        <div class="no-imprime"><h2>${Q.pie}</h2><dl class="revisa">${Q.revisar.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></div>`;
      $('#word').onclick = async () => { try { baja(`${Q.archivo} ${hoy()}.docx`, await word(limpios(bloques))); } catch { alert('No pudimos armar el archivo de Word. Usa «Imprimir o guardar en PDF».'); } };
      $('#pdf').onclick = () => { const t = document.title; document.title = `${Q.archivo} ${hoy()}`; print(); document.title = t; };
      $('#edita').onclick = () => { const y = scrollY; guarda('edita', edita ? '0' : '1'); yo(); scrollTo(0, y); };
      $$('[data-obs]').forEach((b) => { b.onclick = () => { guarda('obs', 'abierta'); location.hash = 'observaciones'; }; });
      const ir = sessionStorage.getItem('fid_ir'); if (ir) { sessionStorage.removeItem('fid_ir'); document.getElementById('s-' + ir)?.scrollIntoView({ block: 'start' }); }
      if (!edita) return;

      // El editor se abre debajo del párrafo. `nuevo` = se está agregando uno debajo de ese
      const abre = (el, nuevo = false) => {
        $$('.editor').forEach((x) => x.remove()); const b = bloques.find((x) => x.k === el.dataset.k); if (!b) return;
        const ancla = nuevo ? `${b.k.split('+')[0]}+${Math.random().toString(36).slice(2, 10).padEnd(8, '0')}` : b.cambio?.ancla || b.k, antes = nuevo || b.nuevo ? null : b.original ?? b.x;
        el.insertAdjacentHTML('afterend', `<div class="editor no-imprime"><label><span>${nuevo ? 'Párrafo nuevo, debajo del anterior' : b.quitado ? 'Este párrafo está quitado. Puedes corregirlo y guardarlo, o regresarlo' : 'Texto del párrafo'}</span><textarea class="campo" rows="${Math.min(14, Math.max(4, Math.ceil((nuevo ? 0 : b.x.length) / 90) + 1))}" maxlength="6000">${nuevo ? '' : esc(b.x)}</textarea></label>
          <p class="nota">Lo que va entre **dos asteriscos** sale en negrita. Un dato que falta se marca así: [[Nombre del dato]].</p><label><span>Por qué se cambia (opcional)</span><input class="campo" maxlength="300"></label>
          <div class="fila-b"><button class="boton" type="button" data-a="guarda">Guardar</button><button class="boton quieto" type="button" data-a="cierra">Cancelar</button>${nuevo ? '' : `<button class="liga" type="button" data-a="debajo">Agregar un párrafo debajo</button>${b.quitado ? '' : '<button class="liga" type="button" data-a="quita">Quitar este párrafo</button>'}${b.cambio && !b.nuevo ? '<button class="liga" type="button" data-a="original">Volver al texto original</button>' : ''}<button class="liga" type="button" data-a="observa">Hacer una observación</button>`}</div>
          ${b.cambio && !b.nuevo && !nuevo ? `<details><summary>Ver el texto original</summary><p>${T(b.original)}</p></details>` : ''}</div>`);
        const ed = el.nextElementSibling, area = $('textarea', ed), nota = () => $('input', ed).value; area.focus();
        ed.onclick = (e) => {
          const a = e.target.dataset.a; if (!a) return;
          if (a === 'cierra') { ed.remove(); el.focus(); return; }
          if (a === 'debajo') return abre(el, true);
          if (a === 'observa') { guarda('obsDe', b.sec); guarda('obs', 'abierta'); location.hash = 'observaciones'; return; }
          if (a === 'guarda') { const t = area.value.trim(); if (t.length < 2) { area.focus(); return; } if (!nuevo && !b.quitado && t === b.x) { ed.remove(); return; } return otra(() => cambia(doc, { ancla, antes, texto: t, nota: nota() }), yo); }
          if (a === 'quita' && confirm('El párrafo deja de salir en el contrato. Queda guardado en el historial y se puede regresar. ¿Lo quitamos?')) return otra(() => cambia(doc, { ancla, antes, texto: '', nota: nota() }), yo);
          if (a === 'original') return otra(() => cambia(doc, { ancla, antes, texto: null, nota: nota() }), yo);
        };
      };
      const papel = $('.hoja'); papel.onclick = (e) => { const el = e.target.closest('[data-k]'); if (el && papel.contains(el) && !e.target.closest('.editor')) abre(el); };
      papel.onkeydown = (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-k]')) { e.preventDefault(); abre(e.target); } };
  };

  const VER = {
    contrato: () => hoja('fideicomiso'),
    renta: () => hoja('renta'),

    observaciones() {
      const doc = docHoy(), Q = DOCS[doc], { secciones } = arma(doc), L = solo(doc, D().it.observaciones), cuenta = (e) => L.filter((o) => o.estado === e).length, filtro = ['abierta', 'aplicada', 'descartada', 'todas'].includes(lee('obs')) ? lee('obs') : 'abierta', de = lee('obsDe') || ''; guarda('obsDe', '');
      const nombre = (k) => secciones.find((s) => s.k === k)?.nombre, lista = L.filter((o) => filtro === 'todas' || o.estado === filtro);
      const una = (o) => `<article class="obs ${o.estado}" data-id="${o.id}"><p class="obs-c"><span class="estado">${ESTADO[o.estado]}</span>${o.toca && o.estado === 'abierta' ? `<span>Le toca a <b>${esc(o.toca)}</b></span>` : ''}${nombre(o.ancla) ? `<button class="liga" type="button" data-ir="${o.ancla}">${esc(nombre(o.ancla))}</button>` : '<span>Todo el documento</span>'}</p>
        <h3>${esc(o.titulo)}</h3><p class="cuerpo">${esc(o.texto)}</p>${o.respuesta ? `<p class="resp"><b>Respuesta.</b> ${esc(o.respuesta)}</p>` : ''}<p class="meta">${esc(o.autor)} · ${cuando(o.creada)}${o.movida ? ` · la movió ${esc(o.movio)}, ${cuando(o.movida)}` : ''}</p>
        <div class="fila-b">${o.estado === 'abierta' ? '<button class="boton quieto" type="button" data-e="aplicada">Ya quedó en el texto</button><button class="liga" type="button" data-e="descartada">Descartar</button>' : '<button class="liga" type="button" data-e="abierta">Volver a abrir</button>'}<button class="liga" type="button" data-r>${o.respuesta ? 'Cambiar la respuesta' : 'Responder'}</button></div><div class="abajo"></div></article>`;
      V.innerHTML = `<h1>Observaciones</h1><p class="bajo">La revisión legal de cada documento, punto por punto: lo que ya quedó en el texto y lo que falta decidir o confirmar con alguien.</p>${pestanas(doc)}
        <p class="alerta">La primera revisión la hizo Claude, con el criterio de un abogado corporativo e inmobiliario de Monterrey. Sirve para llegar preparados: <b>no sustituye la revisión y la firma de un abogado con cédula</b>, ni la del banco y la notaría.</p>
        <dl class="suma"><div><dt>Por resolver</dt><dd>${cuenta('abierta')}</dd><p>Hay que decidirlas o confirmarlas.</p></div><div><dt>Ya están en el texto</dt><dd>${cuenta('aplicada')}</dd><p>Se corrigieron en ${Q.el}.</p></div><div><dt>Descartadas</dt><dd>${cuenta('descartada')}</dd><p>Se revisaron y no aplican.</p></div></dl>
        <details class="falta nueva"${de ? ' open' : ''}><summary>Agregar una observación</summary><form id="nueva"><div class="dosc"><label><span>Sobre qué parte</span><select class="campo" name="ancla"><option value="">Todo el documento</option>${secciones.slice(1).map((s) => `<option value="${s.k}"${s.k === de ? ' selected' : ''}>${esc(s.nombre)}</option>`).join('')}</select></label><label><span>A quién le toca resolverla</span><select class="campo" name="toca">${TOCA.map((t) => `<option>${t}</option>`).join('')}</select></label>
          <label class="todo"><span>En una línea</span><input class="campo" name="titulo" maxlength="140" required></label><label class="todo"><span>La observación</span><textarea class="campo" name="texto" rows="4" maxlength="3000" required></textarea></label></div><div class="fila-b"><button class="boton">Agregar</button></div></form></details>
        <div class="chips-f" id="filtro">${[['abierta', 'Por resolver'], ['aplicada', 'Ya están en el texto'], ['descartada', 'Descartadas'], ['todas', 'Todas']].map(([k, t]) => `<button type="button" data-f="${k}" aria-pressed="${k === filtro}">${t}</button>`).join('')}</div>
        <div class="obs-l">${lista.map(una).join('') || '<p class="bajo" style="margin-top:28px">No hay ninguna en esta lista.</p>'}</div>`;
      alCambiar(VER.observaciones); $('#filtro').onclick = (e) => { if (e.target.dataset.f) { guarda('obs', e.target.dataset.f); VER.observaciones(); } };
      $('#nueva').onsubmit = (e) => { e.preventDefault(); const d = Object.fromEntries(new FormData(e.target)); guarda('obs', 'abierta'); otra(() => observa(doc, d), VER.observaciones); };
      $$('[data-ir]').forEach((b) => { b.onclick = () => { sessionStorage.setItem('fid_ir', b.dataset.ir); location.hash = Q.ver; }; });
      $$('[data-e]').forEach((b) => { b.onclick = () => otra(() => observa(doc, { id: b.closest('.obs').dataset.id, estado: b.dataset.e }), VER.observaciones); });
      $$('[data-r]').forEach((b) => { b.onclick = () => {
        const art = b.closest('.obs'), abajo = $('.abajo', art), o = L.find((x) => x.id === art.dataset.id); if (abajo.firstChild) { abajo.innerHTML = ''; return; }
        abajo.innerHTML = `<label><span>Respuesta</span><textarea class="campo" rows="3" maxlength="2000">${esc(o.respuesta || '')}</textarea></label><div class="fila-b"><button class="boton" type="button">Guardar la respuesta</button></div>`; $('textarea', abajo).focus();
        $('button', abajo).onclick = () => otra(() => observa(doc, { id: o.id, respuesta: $('textarea', abajo).value }), VER.observaciones);
      }; });
    },

    // Publicar el contrato de renta en la aplicación y ver quién lo ha firmado (servidor/firma.js)
    async firmas() {
      const { publicadas, firmas } = D().firmas, hoyP = publicadas[0], n = publicadas.length;
      const ok = !!D().corrida, a = ok ? arma('renta') : null, falta = ok ? [...pendientesRenta(D()), ...(a.revisar.length ? [`Revisar en el Historial ${plural(a.revisar.length, 'cambio a mano que ya no encuentra su párrafo', 'cambios a mano que ya no encuentran su párrafo')}`] : [])] : ['Guardar la corrida del inversionista'];
      const texto = ok ? plano(paraFirmar(a.bloques)) : '', igual = !!hoyP && hoyP.huella === await sha(texto), corta = (h) => `${h.slice(0, 8)}…${h.slice(-6)}`;
      if (location.hash !== '#firmas') return;
      V.innerHTML = `<h1>Firmas</h1><p class="bajo">El contrato de renta se publica aquí. Desde ese momento, cada persona que autorizamos recibe su liga personal, lo firma una sola vez con el dedo, sin entrar con su cuenta, y le sirve para todas sus estancias. Después paga su cuota de ingreso y escoge departamento.</p>
        <dl class="suma"><div><dt>Publicado</dt><dd>${hoyP ? `Versión ${hoyP.id}` : 'Nada'}</dd><p>${hoyP ? `Desde el ${cuando(hoyP.hecha)}` : 'Nadie firma y nadie queda obligado.'}</p></div><div><dt>Firmas</dt><dd>${firmas.length}</dd><p>${hoyP ? `${plural(hoyP.firmas, 'persona firmó', 'personas firmaron')} la versión de hoy.` : 'Empiezan al publicar.'}</p></div><div><dt>Para publicar</dt><dd>${falta.length ? `Faltan ${falta.length}` : igual ? 'Al día' : 'Listo'}</dd><p>${falta.length ? 'Hay datos por llenar.' : igual ? 'Lo publicado es el texto de hoy.' : 'El texto de hoy se puede publicar.'}</p></div></dl>
        <h2>Publicar el texto de hoy</h2>
        ${falta.length ? `<p class="alerta"><b>Todavía no se puede publicar.</b> Un contrato con datos en amarillo no se le da a firmar a nadie.</p><ul class="palomas" style="max-width:52em;margin:0 0 20px">${falta.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`
    : igual ? '<p class="bajo">No hay nada nuevo que publicar: el texto de hoy es el que está publicado.</p>'
      : `<p class="alerta"><b>Publicar obliga.</b> Quien firme desde ese momento acepta este texto, tal cual está hoy en «Contrato de renta», sin el aviso de proyecto. ${hoyP ? 'Quien ya firmó la versión anterior verá qué cambió y tendrá que aceptar la nueva antes de contratar otra vez.' : ''} Una versión publicada ya no se cambia: se publica otra. Hazlo cuando lo haya revisado tu abogado.</p>
        <form id="publica" class="planos-t"><input class="campo" name="nombre" maxlength="100" required aria-label="Qué trae la versión ${n + 1}" placeholder="Qué trae la versión ${n + 1}: por ejemplo, «Revisada por el abogado»"><button class="boton">Publicar en la aplicación</button></form>`}
        <p class="bajo va" style="margin-top:18px"><a href="/firma#muestra" target="_blank" rel="noopener">Ver cómo lo ve quien firma</a> · <a href="#renta">Corregir el texto</a></p>
        <h2>Versiones publicadas</h2><div class="vers-l">${publicadas.map((v) => `<article class="vers" data-id="${v.id}"><div><b>Versión ${v.id}${v.id === hoyP.id ? ', la de hoy' : ''} · ${esc(v.nombre)}</b><p class="meta">${esc(v.autor)} · ${cuando(v.hecha)} · ${plural(v.firmas, 'firma', 'firmas')} · huella ${corta(v.huella)}</p></div><div class="fila-b"><button class="liga" type="button" data-p="ve">Leerla</button><button class="liga" type="button" data-p="baja">Descargarla</button></div><div class="abajo"></div></article>`).join('') || '<p class="bajo" style="margin-top:18px">Todavía no se ha publicado ninguna.</p>'}</div>
        <h2>Quién ha firmado</h2><div class="vers-l">${firmas.map((f) => `<article class="vers"><div><b>${esc(f.nombre)}</b> <button class="liga" type="button" data-trazo="${esc(f.id)}">Ver su firma</button><p class="meta">${esc(f.correo)}${f.folio ? ` · ${esc(f.folio)}` : ''} · ${cuando(f.cuando)} · ${f.modo === 'escrita' ? 'escribió su nombre' : 'dibujó su firma'}</p><p class="meta">${hoyP && f.version === hoyP.id ? `<b>Versión ${f.version}, la de hoy</b>` : firmas.some((x) => x.correo === f.correo && x.version > f.version) ? `Versión ${f.version}. Después firmó una más nueva` : `<b>Versión ${f.version}. Le falta aceptar la de hoy</b>`}</p></div>
          <details class="falta" style="margin:0;grid-column:1 / -1"><summary>Constancia de la firma</summary><p class="meta">${f.sesion ? `Había entrado con ${esc(f.sesion)}` : 'Firmó desde su liga, sin entrar con su cuenta'}</p><p class="meta">Huella del texto: ${esc(f.huella)}</p><p class="meta">Sello de la firma: ${esc(f.sello)}</p><p class="meta">Desde ${esc(f.ip || 'una dirección que no se registró')} · ${esc(f.agente || 'navegador sin nombre')}</p></details></article>`).join('') || '<p class="bajo" style="margin-top:18px">Todavía nadie ha firmado.</p>'}</div>
        <p class="bajo" style="margin-top:34px;max-width:52em">Es una firma electrónica simple: el trazo o el nombre escrito, la liga personal que solo tiene esa persona, la fecha, la hora, su dirección de internet y la huella del texto exacto. No lleva sello de tiempo de un tercero. Si tu abogado pide firma con constancia de conservación, se conecta un proveedor en este mismo paso.</p>`;
      if ($('#publica')) $('#publica').onsubmit = (e) => { e.preventDefault(); if (confirm(`Se publica el contrato de renta en la aplicación. Quien firme desde hoy queda obligado por este texto${hoyP ? ', y quien ya firmó tendrá que aceptar la versión nueva' : ''}. No se puede deshacer: solo se puede publicar otra versión. ¿Lo publicamos?`)) otra(() => pide('admin/renta/publicar', { nombre: e.target.nombre.value, texto, confirmo: true }), VER.firmas); };
      $$('[data-trazo]').forEach((b) => { b.onclick = async () => { try { const { trazo } = await pide('admin/renta/trazo/' + b.dataset.trazo), i = new Image(); i.src = trazo; i.alt = 'Firma'; i.style.cssText = 'display:block;background:#fff;border-radius:8px;padding:12px;margin:10px 0;max-width:min(100%,320px);max-height:130px'; b.replaceWith(i); } catch (e) { falla(e); } }; });
      $$('[data-p]').forEach((b) => { b.onclick = async () => {
        const art = b.closest('.vers'), abajo = $('.abajo', art); if (b.dataset.p === 've' && abajo.firstChild) { abajo.innerHTML = ''; return; }
        try { const v = await pide('admin/renta/publicada/' + art.dataset.id); if (b.dataset.p === 'baja') baja(`Contrato de renta, versión ${art.dataset.id}.txt`, new Blob([v.texto], { type: 'text/plain;charset=utf-8' })); else abajo.innerHTML = `<pre class="version" tabindex="0">${esc(v.texto)}</pre>`; } catch (e) { falla(e); }
      }; });
    },

    historial() {
      if (!D().corrida) { V.innerHTML = '<h1>Historial</h1><p class="bajo">Todavía no hay contrato: falta la corrida del inversionista.</p>'; return; }
      const doc = docHoy(), Q = DOCS[doc], versiones = solo(doc, D().it.versiones), { bloques, secciones, revisar } = arma(doc), C = solo(doc, D().it.cambios), vig = new Map(bloques.filter((b) => b.cambio).map((b) => [b.cambio.id, b])), rev = new Set(revisar.map((c) => c.id)), ult = new Map(), previo = new Map();
      for (const c of C) { previo.set(c.id, ult.get(c.ancla)); ult.set(c.ancla, c); }
      const base = new Map(contratoBase(doc).map((b) => [b.k, b.x])), donde = (c) => secciones.find((s) => s.k === c.ancla.split('/')[0])?.nombre || 'Una sección que ya no existe';
      const estado = (c) => (rev.has(c.id) ? ['revisar', 'Por revisar'] : ult.get(c.ancla) !== c ? ['viejo', 'Reemplazado por uno más nuevo'] : c.texto === null ? ['viejo', 'Se regresó al original'] : c.texto === '' ? ['vigente', 'Vigente: el párrafo está quitado'] : ['vigente', 'Vigente']);
      const texto = (t, vacio) => (t ? T(t) : `<i>${vacio}</i>`);
      const uno = (c) => { const [k, e] = estado(c), a = previo.get(c.id), antes = a && a.texto ? a.texto : c.antes, agregado = c.ancla.includes('+'), hoyDice = base.get(c.ancla);
        return `<article class="cam ${k}" data-id="${c.id}"><p class="obs-c"><span class="estado">${e}</span><span>${esc(donde(c))}</span></p><p class="meta">${esc(c.autor)} · ${cuando(c.hecho)}${c.nota ? ` · <b>${esc(c.nota)}</b>` : ''}</p>
          <div class="antes-d"><div><span>Antes</span><p>${texto(antes, agregado ? 'No existía: es un párrafo agregado.' : 'Sin texto.')}</p></div><div><span>Después</span><p>${c.texto === null ? '<i>Se regresó al texto original.</i>' : texto(c.texto, 'Se quitó el párrafo.')}</p></div></div>
          ${k === 'revisar' && hoyDice ? `<div class="antes-d uno"><div><span>Lo que dice hoy el texto de origen</span><p>${T(hoyDice)}</p></div></div>` : ''}
          <div class="fila-b">${k === 'vigente' ? `<button class="liga" type="button" data-h="original">${agregado ? 'Quitar este párrafo agregado' : 'Volver al texto original'}</button>` : ''}${k === 'viejo' && c.texto ? '<button class="liga" type="button" data-h="otra">Usar este texto otra vez</button>' : ''}${k === 'revisar' ? `${hoyDice ? '<button class="boton quieto" type="button" data-h="otra">Aplicarlo sobre el texto de hoy</button>' : ''}<button class="liga" type="button" data-h="original">Descartarlo</button>` : ''}</div></article>`; };
      const orden = [...C].reverse(), n = versiones.length;
      V.innerHTML = `<h1>Historial</h1><p class="bajo">Todo lo que se le ha movido a cada documento, con quién y cuándo. Nada se borra: cualquier texto anterior se puede recuperar.</p>${pestanas(doc)}
        <h2>Versiones</h2><p class="bajo">Una versión guarda ${Q.el} completo como está hoy. Conviene guardar una cada vez que se manda a alguien.</p>
        <form id="version" class="planos-t"><input class="campo" name="nombre" maxlength="100" required aria-label="Nombre de la versión" value="Versión ${n + 1} · "><button class="boton">Guardar esta versión</button></form>
        <div class="vers-l">${versiones.map((v) => `<article class="vers" data-id="${v.id}"><div><b>${esc(v.nombre)}</b><p class="meta">${esc(v.autor)} · ${cuando(v.hecha)} · ${plural(v.cambios, 'cambio a mano hasta ese día', 'cambios a mano hasta ese día')}</p></div><div class="fila-b"><button class="liga" type="button" data-v="ve">Leerla</button><button class="liga" type="button" data-v="baja">Descargarla</button></div><div class="abajo"></div></article>`).join('') || '<p class="bajo" style="margin-top:18px">Todavía no hay versiones guardadas.</p>'}</div>
        <h2>Cambios al texto</h2>${revisar.length ? `<p class="alerta"><b>${plural(revisar.length, 'cambio está por revisar', 'cambios están por revisar')}.</b> El texto de origen ya no es el que se corrigió. Compara y decide si se aplica otra vez o se descarta.</p>` : ''}
        <div class="obs-l">${orden.map(uno).join('') || '<p class="bajo">Todavía nadie ha cambiado el texto a mano. Se hace en «${Q.titulo}», con el botón «Editar el texto».</p>'}</div>`;
      alCambiar(VER.historial); $('#version').onsubmit = (e) => { e.preventDefault(); otra(() => pide('admin/contrato/version', { doc, nombre: e.target.nombre.value, texto: plano(bloques) }), VER.historial); };
      $$('[data-v]').forEach((b) => { b.onclick = async () => {
        const art = b.closest('.vers'), abajo = $('.abajo', art); if (b.dataset.v === 've' && abajo.firstChild) { abajo.innerHTML = ''; return; }
        try { const v = await pide('admin/contrato/version/' + art.dataset.id); if (b.dataset.v === 'baja') baja(`${v.nombre.replace(/[^\p{L}\p{N} ._-]+/gu, ' ').trim()}.txt`, new Blob([v.texto], { type: 'text/plain;charset=utf-8' })); else abajo.innerHTML = `<pre class="version" tabindex="0">${esc(v.texto)}</pre>`; } catch (e) { falla(e); }
      }; });
      $$('[data-h]').forEach((b) => { b.onclick = () => { const c = C.find((x) => x.id === +b.closest('.cam').dataset.id), hoyDice = base.get(c.ancla); otra(() => cambia(doc, b.dataset.h === 'original' ? { ancla: c.ancla, antes: c.antes, texto: c.ancla.includes('+') ? '' : null } : { ancla: c.ancla, antes: c.ancla.includes('+') ? null : hoyDice ?? c.antes, texto: c.texto }), VER.historial); }; });
    },
  };
  // El texto de origen, sin lo corregido a mano: sirve para comparar
  const contratoBase = (doc) => { const { bloques } = DOCS[doc].arma(D(), hoy()); claves(bloques); return bloques.filter((b) => b.k); };
  return VER;
}
