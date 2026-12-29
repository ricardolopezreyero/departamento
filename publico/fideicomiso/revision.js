// ─────────────────────────────────────────────────────────────────────────────
//  REVISIÓN · el contrato en la hoja, editable párrafo por párrafo; sus observaciones y su historial
//  El texto sale de contrato.js con los datos del tablero. Lo que se corrige a mano se guarda encima (iteracion.js).
// ─────────────────────────────────────────────────────────────────────────────
import { pide, esc } from '/forma.js';
import { contrato, pendientes, REVISAR } from '/fideicomiso/contrato.js';
import { word, trozos } from '/fideicomiso/word.js';
import { claves, aplica, limpios, plano } from '/fideicomiso/iteracion.js';

const V = document.querySelector('#vista'), $ = (s, e = V) => e.querySelector(s), $$ = (s, e = V) => [...e.querySelectorAll(s)];
// El tablero abre como la persona lo dejó
const guarda = (k, v) => { try { localStorage.setItem('fid_' + k, v); } catch { /* sin memoria: abre con lo de fábrica */ } }, lee = (k) => { try { return localStorage.getItem('fid_' + k); } catch { return null; } };
const cuando = (t) => new Date(t).toLocaleString('es-MX', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
const T = (t) => trozos(t).map((x) => { const y = esc(x.x); return x.falta ? `<mark>${y}</mark>` : x.b ? `<b>${y}</b>` : y; }).join('');
const baja = (nombre, blob) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
const ESTADO = { abierta: 'Por resolver', aplicada: 'Ya está en el texto', descartada: 'Descartada' }, TOCA = ['Ricardo', 'Banco', 'Notaría', 'Fiscalista', 'Abogado', 'Constructor', 'Agente de seguros'];
const plural = (n, uno, varios) => (n === 1 ? `1 ${uno}` : `${n} ${varios}`);

export function revision({ D, hoy, carga, falla }) {
  const arma = () => { const { bloques: base } = contrato(D(), hoy()), secciones = claves(base); return { secciones, ...aplica(base, D().it.cambios) }; };
  const otra = async (f, ver) => { const y = scrollY; try { await f(); await carga(); ver(); scrollTo(0, y); } catch (e) { falla(e); } };
  const cambia = (d) => pide('admin/contrato/cambio', d), observa = (d) => pide('admin/contrato/observacion', d);

  const VER = {
    contrato() {
      if (!D().corrida) { V.innerHTML = '<h1>El contrato</h1><p class="bajo">Primero guarda la corrida del inversionista: de ahí salen los montos.</p>'; return; }
      const { bloques, revisar } = arma(), falta = pendientes(D()), edita = lee('edita') === '1', abiertas = D().it.observaciones.filter((o) => o.estado === 'abierta'), tocados = bloques.filter((b) => b.cambio).length;
      const marca = (b, clase = '') => { const c = [clase, b.quitado ? 'quitado' : b.nuevo ? 'nuevo' : b.cambio ? 'tocado' : ''].filter(Boolean).join(' '); return `${c ? ` class="${c}"` : ''}${b.k ? ` data-k="${b.k}"${edita ? ' tabindex="0" role="button" aria-label="Editar este párrafo"' : ''}` : ''}`; };
      const chip = (b) => { const n = abiertas.filter((o) => o.ancla === b.sec).length; return n ? ` <button class="obs-n no-imprime" type="button" data-obs="${b.sec}">${plural(n, 'observación', 'observaciones')}</button>` : ''; };
      const pinta = (b) => ({ titulo: () => `<h1>${T(b.x)}</h1>`, sub: () => `<p class="sub">${T(b.x)}</p>`, aviso: () => `<p${marca(b, 'aviso')}>${T(b.x)}</p>`, parte: () => `<h2 id="s-${b.sec}">${T(b.x)}${chip(b)}</h2>`, h: () => `<h3 id="s-${b.sec}">${T(b.x)}${chip(b)}</h3>`, p: () => `<p${marca(b)}>${T(b.x)}</p>`, cierre: () => `<p${marca(b, 'cierre')}>${T(b.x)}</p>`, inciso: () => `<p${marca(b, 'inciso')}>${b.n}&nbsp; ${T(b.x)}</p>`, notorio: () => `<p${marca(b, 'notorio')}>${T(b.x)}</p>`, formula: () => `<p${marca(b, 'formula')}>${T(b.x)}</p>`, diagrama: () => `<figure class="dibujo">${b.svg}</figure>`, salto: () => '<div class="salto"></div>',
        tabla: () => `<div class="t"><table${!b.texto && (b.cab.length > 2 || /Importe/.test(b.cab[1])) ? ' class="n"' : ''}><thead><tr>${b.cab.map((c) => `<th scope="col">${T(c)}</th>`).join('')}</tr></thead><tbody>${b.filas.map((f) => `<tr>${f.map((c) => `<td>${T(c)}</td>`).join('')}</tr>`).join('')}</tbody>${b.pie ? `<tfoot><tr>${b.pie.map((c) => `<td>${T(c)}</td>`).join('')}</tr></tfoot>` : ''}</table></div>`, firmas: () => `<div class="firmas">${b.l.map((x) => `<div><b>${T(x.n)}</b>${T(x.papel)}</div>`).join('')}</div>` })[b.t]();
      V.innerHTML = `<div class="no-imprime"><h1>El contrato</h1><p class="bajo">Abre con las reglas principales y dos diagramas del dinero; después van las cláusulas. Se arma con los datos de las otras secciones, y aquí mismo se corrige párrafo por párrafo.</p>
        <div class="fila-b" style="margin:0 0 18px"><button class="boton" type="button" id="word">Descargar en Word</button><button class="boton quieto" type="button" id="pdf">Imprimir o guardar en PDF</button><button class="boton quieto" type="button" id="edita" aria-pressed="${edita}">${edita ? 'Terminar de editar' : 'Editar el texto'}</button></div>
        <p class="bajo va"><a href="#observaciones">${plural(abiertas.length, 'observación por resolver', 'observaciones por resolver')}</a> · <a href="#historial">${plural(tocados, 'párrafo cambiado a mano', 'párrafos cambiados a mano')}</a>${edita ? ' · Toca cualquier párrafo para corregirlo. Los cambiados llevan una raya naranja.' : ''}</p>
        ${revisar.length ? `<p class="alerta"><b>${plural(revisar.length, 'cambio ya no encuentra su párrafo', 'cambios ya no encuentran su párrafo')}</b>, porque cambió un dato o el texto de origen. No se perdieron: <a href="#historial">revísalos en el historial</a>.</p>` : ''}
        ${falta.length ? `<details class="falta"><summary>${falta.length === 1 ? 'Falta un dato' : `Faltan ${falta.length} datos`}. En el contrato van marcados en amarillo</summary><ul>${falta.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></details>` : '<p class="bajo">Tiene todos los datos.</p>'}</div>
        <article class="hoja${edita ? ' edita' : ''}">${bloques.map(pinta).join('')}</article>
        <div class="no-imprime"><h2>Quién tiene que revisarlo antes de firmar</h2><dl class="revisa">${REVISAR.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></div>`;
      $('#word').onclick = async () => { try { baja(`Fideicomiso Departamento Ideal ${hoy()}.docx`, await word(limpios(bloques))); } catch { alert('No pudimos armar el archivo de Word. Usa «Imprimir o guardar en PDF».'); } };
      $('#pdf').onclick = () => { const t = document.title; document.title = `Fideicomiso Departamento Ideal ${hoy()}`; print(); document.title = t; };
      $('#edita').onclick = () => { const y = scrollY; guarda('edita', edita ? '0' : '1'); VER.contrato(); scrollTo(0, y); };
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
          if (a === 'guarda') { const t = area.value.trim(); if (t.length < 2) { area.focus(); return; } if (!nuevo && !b.quitado && t === b.x) { ed.remove(); return; } return otra(() => cambia({ ancla, antes, texto: t, nota: nota() }), VER.contrato); }
          if (a === 'quita' && confirm('El párrafo deja de salir en el contrato. Queda guardado en el historial y se puede regresar. ¿Lo quitamos?')) return otra(() => cambia({ ancla, antes, texto: '', nota: nota() }), VER.contrato);
          if (a === 'original') return otra(() => cambia({ ancla, antes, texto: null, nota: nota() }), VER.contrato);
        };
      };
      const hoja = $('.hoja'); hoja.onclick = (e) => { const el = e.target.closest('[data-k]'); if (el && hoja.contains(el) && !e.target.closest('.editor')) abre(el); };
      hoja.onkeydown = (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-k]')) { e.preventDefault(); abre(e.target); } };
    },

    observaciones() {
      const { secciones } = arma(), L = D().it.observaciones, cuenta = (e) => L.filter((o) => o.estado === e).length, filtro = ['abierta', 'aplicada', 'descartada', 'todas'].includes(lee('obs')) ? lee('obs') : 'abierta', de = lee('obsDe') || ''; guarda('obsDe', '');
      const nombre = (k) => secciones.find((s) => s.k === k)?.nombre, lista = L.filter((o) => filtro === 'todas' || o.estado === filtro);
      const una = (o) => `<article class="obs ${o.estado}" data-id="${o.id}"><p class="obs-c"><span class="estado">${ESTADO[o.estado]}</span>${o.toca && o.estado === 'abierta' ? `<span>Le toca a <b>${esc(o.toca)}</b></span>` : ''}${nombre(o.ancla) ? `<button class="liga" type="button" data-ir="${o.ancla}">${esc(nombre(o.ancla))}</button>` : '<span>Todo el contrato</span>'}</p>
        <h3>${esc(o.titulo)}</h3><p class="cuerpo">${esc(o.texto)}</p>${o.respuesta ? `<p class="resp"><b>Respuesta.</b> ${esc(o.respuesta)}</p>` : ''}<p class="meta">${esc(o.autor)} · ${cuando(o.creada)}${o.movida ? ` · la movió ${esc(o.movio)}, ${cuando(o.movida)}` : ''}</p>
        <div class="fila-b">${o.estado === 'abierta' ? '<button class="boton quieto" type="button" data-e="aplicada">Ya quedó en el texto</button><button class="liga" type="button" data-e="descartada">Descartar</button>' : '<button class="liga" type="button" data-e="abierta">Volver a abrir</button>'}<button class="liga" type="button" data-r>${o.respuesta ? 'Cambiar la respuesta' : 'Responder'}</button></div><div class="abajo"></div></article>`;
      V.innerHTML = `<h1>Observaciones</h1><p class="bajo">La revisión legal del contrato, punto por punto: lo que ya quedó en el texto y lo que falta decidir o confirmar con alguien.</p>
        <p class="alerta">La primera revisión la hizo Claude, con el criterio de un abogado corporativo e inmobiliario de Monterrey. Sirve para llegar preparados: <b>no sustituye la revisión y la firma de un abogado con cédula</b>, ni la del banco y la notaría.</p>
        <dl class="suma"><div><dt>Por resolver</dt><dd>${cuenta('abierta')}</dd><p>Hay que decidirlas o confirmarlas.</p></div><div><dt>Ya están en el texto</dt><dd>${cuenta('aplicada')}</dd><p>Se corrigieron en el contrato.</p></div><div><dt>Descartadas</dt><dd>${cuenta('descartada')}</dd><p>Se revisaron y no aplican.</p></div></dl>
        <details class="falta nueva"${de ? ' open' : ''}><summary>Agregar una observación</summary><form id="nueva"><div class="dosc"><label><span>Sobre qué parte</span><select class="campo" name="ancla"><option value="">Todo el contrato</option>${secciones.slice(1).map((s) => `<option value="${s.k}"${s.k === de ? ' selected' : ''}>${esc(s.nombre)}</option>`).join('')}</select></label><label><span>A quién le toca resolverla</span><select class="campo" name="toca">${TOCA.map((t) => `<option>${t}</option>`).join('')}</select></label>
          <label class="todo"><span>En una línea</span><input class="campo" name="titulo" maxlength="140" required></label><label class="todo"><span>La observación</span><textarea class="campo" name="texto" rows="4" maxlength="3000" required></textarea></label></div><div class="fila-b"><button class="boton">Agregar</button></div></form></details>
        <div class="chips-f" id="filtro">${[['abierta', 'Por resolver'], ['aplicada', 'Ya están en el texto'], ['descartada', 'Descartadas'], ['todas', 'Todas']].map(([k, t]) => `<button type="button" data-f="${k}" aria-pressed="${k === filtro}">${t}</button>`).join('')}</div>
        <div class="obs-l">${lista.map(una).join('') || '<p class="bajo" style="margin-top:28px">No hay ninguna en esta lista.</p>'}</div>`;
      $('#filtro').onclick = (e) => { if (e.target.dataset.f) { guarda('obs', e.target.dataset.f); VER.observaciones(); } };
      $('#nueva').onsubmit = (e) => { e.preventDefault(); const d = Object.fromEntries(new FormData(e.target)); guarda('obs', 'abierta'); otra(() => observa(d), VER.observaciones); };
      $$('[data-ir]').forEach((b) => { b.onclick = () => { sessionStorage.setItem('fid_ir', b.dataset.ir); location.hash = 'contrato'; }; });
      $$('[data-e]').forEach((b) => { b.onclick = () => otra(() => observa({ id: b.closest('.obs').dataset.id, estado: b.dataset.e }), VER.observaciones); });
      $$('[data-r]').forEach((b) => { b.onclick = () => {
        const art = b.closest('.obs'), abajo = $('.abajo', art), o = L.find((x) => x.id === art.dataset.id); if (abajo.firstChild) { abajo.innerHTML = ''; return; }
        abajo.innerHTML = `<label><span>Respuesta</span><textarea class="campo" rows="3" maxlength="2000">${esc(o.respuesta || '')}</textarea></label><div class="fila-b"><button class="boton" type="button">Guardar la respuesta</button></div>`; $('textarea', abajo).focus();
        $('button', abajo).onclick = () => otra(() => observa({ id: o.id, respuesta: $('textarea', abajo).value }), VER.observaciones);
      }; });
    },

    historial() {
      if (!D().corrida) { V.innerHTML = '<h1>Historial</h1><p class="bajo">Todavía no hay contrato: falta la corrida del inversionista.</p>'; return; }
      const { bloques, secciones, revisar } = arma(), C = D().it.cambios, vig = new Map(bloques.filter((b) => b.cambio).map((b) => [b.cambio.id, b])), rev = new Set(revisar.map((c) => c.id)), ult = new Map(), previo = new Map();
      for (const c of C) { previo.set(c.id, ult.get(c.ancla)); ult.set(c.ancla, c); }
      const base = new Map(contratoBase().map((b) => [b.k, b.x])), donde = (c) => secciones.find((s) => s.k === c.ancla.split('/')[0])?.nombre || 'Una sección que ya no existe';
      const estado = (c) => (rev.has(c.id) ? ['revisar', 'Por revisar'] : ult.get(c.ancla) !== c ? ['viejo', 'Reemplazado por uno más nuevo'] : c.texto === null ? ['viejo', 'Se regresó al original'] : c.texto === '' ? ['vigente', 'Vigente: el párrafo está quitado'] : ['vigente', 'Vigente']);
      const texto = (t, vacio) => (t ? T(t) : `<i>${vacio}</i>`);
      const uno = (c) => { const [k, e] = estado(c), a = previo.get(c.id), antes = a && a.texto ? a.texto : c.antes, agregado = c.ancla.includes('+'), hoyDice = base.get(c.ancla);
        return `<article class="cam ${k}" data-id="${c.id}"><p class="obs-c"><span class="estado">${e}</span><span>${esc(donde(c))}</span></p><p class="meta">${esc(c.autor)} · ${cuando(c.hecho)}${c.nota ? ` · <b>${esc(c.nota)}</b>` : ''}</p>
          <div class="antes-d"><div><span>Antes</span><p>${texto(antes, agregado ? 'No existía: es un párrafo agregado.' : 'Sin texto.')}</p></div><div><span>Después</span><p>${c.texto === null ? '<i>Se regresó al texto original.</i>' : texto(c.texto, 'Se quitó el párrafo.')}</p></div></div>
          ${k === 'revisar' && hoyDice ? `<div class="antes-d uno"><div><span>Lo que dice hoy el texto de origen</span><p>${T(hoyDice)}</p></div></div>` : ''}
          <div class="fila-b">${k === 'vigente' ? `<button class="liga" type="button" data-h="original">${agregado ? 'Quitar este párrafo agregado' : 'Volver al texto original'}</button>` : ''}${k === 'viejo' && c.texto ? '<button class="liga" type="button" data-h="otra">Usar este texto otra vez</button>' : ''}${k === 'revisar' ? `${hoyDice ? '<button class="boton quieto" type="button" data-h="otra">Aplicarlo sobre el texto de hoy</button>' : ''}<button class="liga" type="button" data-h="original">Descartarlo</button>` : ''}</div></article>`; };
      const orden = [...C].reverse(), n = D().it.versiones.length;
      V.innerHTML = `<h1>Historial</h1><p class="bajo">Todo lo que se le ha movido al contrato, con quién y cuándo. Nada se borra: cualquier texto anterior se puede recuperar.</p>
        <h2>Versiones</h2><p class="bajo">Una versión guarda el contrato completo como está hoy. Conviene guardar una cada vez que se manda a alguien.</p>
        <form id="version" class="planos-t"><input class="campo" name="nombre" maxlength="100" required aria-label="Nombre de la versión" value="Versión ${n + 1} · "><button class="boton">Guardar esta versión</button></form>
        <div class="vers-l">${D().it.versiones.map((v) => `<article class="vers" data-id="${v.id}"><div><b>${esc(v.nombre)}</b><p class="meta">${esc(v.autor)} · ${cuando(v.hecha)} · ${plural(v.cambios, 'cambio a mano hasta ese día', 'cambios a mano hasta ese día')}</p></div><div class="fila-b"><button class="liga" type="button" data-v="ve">Leerla</button><button class="liga" type="button" data-v="baja">Descargarla</button></div><div class="abajo"></div></article>`).join('') || '<p class="bajo" style="margin-top:18px">Todavía no hay versiones guardadas.</p>'}</div>
        <h2>Cambios al texto</h2>${revisar.length ? `<p class="alerta"><b>${plural(revisar.length, 'cambio está por revisar', 'cambios están por revisar')}.</b> El texto de origen ya no es el que se corrigió. Compara y decide si se aplica otra vez o se descarta.</p>` : ''}
        <div class="obs-l">${orden.map(uno).join('') || '<p class="bajo">Todavía nadie ha cambiado el texto a mano. Se hace en «El contrato», con el botón «Editar el texto».</p>'}</div>`;
      $('#version').onsubmit = (e) => { e.preventDefault(); otra(() => pide('admin/contrato/version', { nombre: e.target.nombre.value, texto: plano(bloques) }), VER.historial); };
      $$('[data-v]').forEach((b) => { b.onclick = async () => {
        const art = b.closest('.vers'), abajo = $('.abajo', art); if (b.dataset.v === 've' && abajo.firstChild) { abajo.innerHTML = ''; return; }
        try { const v = await pide('admin/contrato/version/' + art.dataset.id); if (b.dataset.v === 'baja') baja(`${v.nombre.replace(/[^\p{L}\p{N} ._-]+/gu, ' ').trim()}.txt`, new Blob([v.texto], { type: 'text/plain;charset=utf-8' })); else abajo.innerHTML = `<pre class="version" tabindex="0">${esc(v.texto)}</pre>`; } catch (e) { falla(e); }
      }; });
      $$('[data-h]').forEach((b) => { b.onclick = () => { const c = C.find((x) => x.id === +b.closest('.cam').dataset.id), hoyDice = base.get(c.ancla); otra(() => cambia(b.dataset.h === 'original' ? { ancla: c.ancla, antes: c.antes, texto: c.ancla.includes('+') ? '' : null } : { ancla: c.ancla, antes: c.ancla.includes('+') ? null : hoyDice ?? c.antes, texto: c.texto }), VER.historial); }; });
    },
  };
  // El texto de origen, sin lo corregido a mano: sirve para comparar
  const contratoBase = () => { const { bloques } = contrato(D(), hoy()); claves(bloques); return bloques.filter((b) => b.k); };
  return VER;
}
