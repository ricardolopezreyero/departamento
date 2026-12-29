// ─────────────────────────────────────────────────────────────────────────────
//  FIDEICOMISO · quién participa, el banco y la notaría, y el contrato listo para mandar
// ─────────────────────────────────────────────────────────────────────────────
import { pide, esc } from '/forma.js';
import { menu } from '/menu.js';
import { formaConstancia } from '/constancia/forma.js';
import { contrato, reparto, pendientes, pesos, REVISAR, SOCIOS } from '/fideicomiso/contrato.js';
import { word, trozos } from '/fideicomiso/word.js';
import { BANCOS, MODELO } from '/fideicomiso/bancos.js';

const V = document.querySelector('#vista'), $ = (s, e = V) => e.querySelector(s), $$ = (s, e = V) => [...e.querySelectorAll(s)]; let D, sesion = 0;
const hoy = () => new Date(Date.now() - 216e5).toISOString().slice(0, 10), pct = (x) => (x * 100).toFixed(2) + '\u00a0%', mill = (x) => `$${(x / 1e6).toFixed(1)} millones`;
const carga = async () => { const r = await pide('admin/fideicomiso'); D = { ...r, partes: r.partes }; };
const falla = (e) => { if (e.estado === 401) location.reload(); else alert(e.message); };
const LADO = { inversion: ['Inversionistas', 'Agregar inversionista'], terreno: ['Dueños del terreno', 'Agregar dueño del terreno'], operador: ['Operador', 'Agregar operador'] };

const VER = {
  personas() {
    const r = reparto(D), l = { inversion: r.inv, terreno: r.ter, operador: r.op }, compra = r.compra, listas = D.partes.filter((x) => x.recibida).length;
    const persona = (x) => `<div class="persona" data-id="${x.id}"><div><b>${esc(x.nombre || x.alias)}</b><p>${x.recibida ? `<span class="ya">Constancia lista</span> · ${esc(x.rfc)}` : x.liga ? 'Ya tiene su liga. Falta que suba su constancia' : 'Falta su constancia'}</p></div>
      ${x.lado === 'operador' ? '<span></span><span></span>' : `<input class="campo" inputmode="numeric" data-aporta aria-label="Cuánto aporta ${esc(x.nombre || x.alias)}, en pesos" value="${x.aporta ? x.aporta.toLocaleString('en-US') : ''}" placeholder="$"><span class="pt">${r.socios.includes(x) && r.total ? pct(r.parte(x)) : compra && x.lado === 'terreno' ? 'Vende' : ''}</span>`}
      <div class="acc"><button class="liga" type="button" data-liga>${x.recibida ? 'Pedirla otra vez' : 'Pedir con una liga'}</button><button class="liga" type="button" data-sube>${x.recibida ? 'Ver o cambiar' : 'Subirla yo'}</button><button class="liga" type="button" data-quita>Quitar</button></div><div class="abajo"></div></div>`;
    V.innerHTML = `<h1>Quién participa</h1><p class="bajo">Cada quien sube su constancia de situación fiscal y sus datos entran solos al contrato.</p>
      <dl class="suma"><div><dt>Hay que juntar</dt><dd>${mill(r.base)}</dd><p>Más ${mill(r.extra)} comprometidos, solo si la obra sube.</p></div><div><dt>Va comprometido</dt><dd>${mill(r.total)}</dd><p>${Math.abs(r.falta) < 1000 && r.total ? 'Está completo.' : r.falta > 0 ? `Faltan ${mill(r.falta)}.` : `Sobran ${mill(-r.falta)}.`}</p></div><div><dt>Constancias</dt><dd>${listas} de ${D.partes.length}</dd><p>${D.partes.length ? '' : 'Empieza por agregar a las personas.'}</p></div></dl>
      <p class="bajo">Todos entran igual: a cada quien le toca lo que puso entre lo que pusieron todos. El dinero lo ponen de uno a cuatro socios; entre menos, mejor.</p>${D.partes.length ? '' : `<div class="grupo-p"><h2>¿Cuántos ponen el dinero?</h2></div><div class="fila-b" id="arma">${['Uno', 'Dos', 'Tres', 'Cuatro'].map((t, i) => `<button class="boton quieto" type="button" data-cuantos="${i + 1}">${t}</button>`).join('')}</div>`}
      ${Object.entries(LADO).map(([k, [t, b]]) => `<div class="grupo-p"><h2>${t}</h2><span>${k === 'operador' ? 'Pone la tecnología y opera' : k === 'terreno' ? (compra ? 'Venden el terreno y no participan' : 'Ponen el terreno y reciben su porcentaje') : 'Ponen el dinero'}</span></div>${l[k].map(persona).join('')}<div class="fila-b">${k === 'inversion' && r.inv.length >= SOCIOS ? '' : `<button class="boton quieto" type="button" data-mas="${k}">${b}</button>`}${k !== 'operador' && l[k].length > 1 ? `<button class="liga" type="button" data-parejo="${k}">Repartir parejo entre los ${l[k].length}</button>` : ''}</div>`).join('')}`;
    const cambia = async (f) => { try { await f(); await carga(); VER.personas(); } catch (e) { falla(e); } }, de = (b) => D.partes.find((x) => x.id === b.closest('.persona').dataset.id);
    const parejo = (lista, monto) => lista.map((x, i) => ({ id: x.id, aporta: Math.floor(monto / lista.length) + (i < monto % lista.length ? 1 : 0) }));
    if ($('#arma')) $('#arma').onclick = (e) => { const cuantos = +e.target.dataset.cuantos; if (cuantos) cambia(async () => { for (const [lado, n] of [['inversion', cuantos], ['terreno', 1], ['operador', 1]]) await pide('admin/parte', { lado, cuantos: n }); await carga(); const q = reparto(D); await pide('admin/aportes', { aportes: [...parejo(q.inv, q.meta), ...parejo(q.ter, D.cfg.valorTerreno || 0)] }); }); };
    $$('[data-mas]').forEach((b) => { b.onclick = () => cambia(() => pide('admin/parte', { lado: b.dataset.mas })); });
    $$('[data-parejo]').forEach((b) => { b.onclick = () => { if (b.dataset.parejo === 'terreno' && !D.cfg.valorTerreno) { location.hash = 'banco'; return; } cambia(() => pide('admin/aportes', { aportes: b.dataset.parejo === 'terreno' ? parejo(l.terreno, D.cfg.valorTerreno) : parejo(l.inversion, r.meta) })); }; });
    $$('[data-aporta]').forEach((i) => { i.onchange = () => { const n = Math.round(Number(i.value.replace(/[$,\s]/g, '') || 0)), x = de(i); if (!Number.isFinite(n) || n < 0) { i.value = x.aporta ? x.aporta.toLocaleString('en-US') : ''; return; } cambia(() => pide('admin/parte', { id: x.id, alias: x.alias, aporta: n })); }; });
    $$('[data-quita]').forEach((b) => { b.onclick = () => { const x = de(b); if (confirm(`Se quita a ${x.nombre || x.alias} y se borran sus datos. No se puede deshacer. ¿Lo quitamos?`)) cambia(() => pide('admin/parte', { id: x.id, borrar: true })); }; });
    $$('[data-liga]').forEach((b) => { b.onclick = async () => {
      const x = de(b), abajo = $('.abajo', b.closest('.persona')); if (x.liga && !confirm('La liga anterior deja de servir. ¿Hacemos una nueva?')) return;
      try { const { clave } = await pide('admin/parte', { id: x.id, liga: true }), liga = `${location.origin}/constancia#${clave}`; x.liga = 1; abajo.innerHTML = `<div class="manda"><p>Mándasela. Sirve una vez y vence en 30 días.<br><code>${esc(liga)}</code></p><button class="boton quieto" type="button">Copiar</button></div>`; $('button', abajo).onclick = async (e) => { try { await navigator.clipboard.writeText(liga); e.target.textContent = 'Copiada'; } catch { e.target.textContent = 'Cópiala a mano'; } }; } catch (e) { falla(e); }
    }; });
    $$('[data-sube]').forEach((b) => { b.onclick = () => { const x = de(b), abajo = $('.abajo', b.closest('.persona')); if (abajo.firstChild) { abajo.innerHTML = ''; return; } abajo.innerHTML = '<div class="sube"></div>'; formaConstancia(abajo.firstChild, { boton: 'Guardar sus datos', aviso: false, previo: x.recibida ? x : null, guarda: async (datos) => { await pide('admin/parte', { id: x.id, datos }); await carga(); VER.personas(); } }); }; });
  },

  banco() {
    const c = D.cfg, campo = (k, t, clase = '', o = '') => `<label class="${clase}"><span>${t}</span><input class="campo" name="${k}" value="${esc(c[k] || '')}" ${o}></label>`;
    V.innerHTML = `<h1>Banco y notaría</h1><p class="bajo">El terreno y el dinero quedan a nombre del fideicomiso. El banco los cuida y solo paga lo que dice el contrato.</p>
      <h2>El banco</h2><div class="bancos">${BANCOS.map((b, i) => `<article class="banco${c.banco === b.completo ? ' elegido' : ''}"><p class="papel fuerte">${b.papel}</p><h3>${b.nombre}</h3><p class="fuerte">${b.porque}</p><p>${b.donde}</p><p>${b.digital}</p><p>No publica sus honorarios: se piden por escrito.</p><div class="fila-b"><button class="boton${c.banco === b.completo ? ' quieto' : ''}" type="button" data-banco="${i}"${c.banco === b.completo ? ' disabled' : ''}>${c.banco === b.completo ? 'Elegido' : 'Usar este'}</button><a href="${b.liga}" target="_blank" rel="noopener">Ver su página</a></div></article>`).join('')}</div>
      <p class="bajo" style="margin:22px 0 0;max-width:52em;color:var(--suave)"><b style="color:var(--texto)">Quien ya lo resolvió: <a href="${MODELO.liga}" target="_blank" rel="noopener">${MODELO.nombre}</a>.</b> ${MODELO.texto}</p>
      <form id="cfg"><h2>El terreno</h2><div class="chips-f" id="modo" style="margin-bottom:20px"><button type="button" data-m="aportar">Los dueños lo aportan y reciben un porcentaje</button><button type="button" data-m="comprar">Los inversionistas lo compran</button></div>
        <div class="dosc">${campo('valorTerreno', 'Valor acordado, en pesos', '', 'inputmode="numeric"')}${campo('superficie', 'Superficie, en m²', '', 'inputmode="decimal"')}${campo('terreno', 'Ubicación, medidas y colindancias', 'todo', 'maxlength="400"')}${campo('folio', 'Folio real', '', 'maxlength="160"')}${campo('plaza', 'Ciudad donde se firma', '', 'maxlength="80"')}</div>
        <h2>La notaría</h2><div class="dosc">${campo('notario', 'Notario', '', 'maxlength="160"')}${campo('notaria', 'Notaría', '', 'maxlength="200"')}${campo('domicilioNotaria', 'Domicilio y teléfono', 'todo', 'maxlength="200"')}</div>
        <h2>Para el contrato</h2><div class="dosc">${campo('banco', 'Nombre completo del banco', 'todo', 'maxlength="160"')}${campo('delegado', 'Delegado fiduciario', '', 'maxlength="160"')}${campo('plataforma', 'Plataforma que opera el edificio', '', 'maxlength="80"')}${campo('cuota', 'Honorarios que cotizó el banco', 'todo', 'maxlength="200"')}</div>
        <div class="fila-b" style="margin-top:34px"><button class="boton">Guardar</button><span class="hecho" role="status" style="color:#8fd6a0;font-weight:600"></span></div></form>`;
    const f = $('#cfg'), modo = () => $$('#modo button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.m === c.modo)); let m = c.modo; modo(); for (const k of ['valorTerreno', 'superficie']) f[k].value = c[k] ? c[k].toLocaleString('en-US') : '';
    const guarda = async (extra = {}) => { const d = Object.fromEntries(new FormData(f)); for (const k of ['valorTerreno', 'superficie']) d[k] = Number(d[k].replace(/[$,\s]/g, '') || 0); const r = await pide('admin/fideicomiso', { ...c, ...d, modo: m, ...extra }); D.cfg = r.cfg; };
    $('#modo').onclick = (e) => { if (e.target.dataset.m) { m = c.modo = e.target.dataset.m; modo(); } }; f.onsubmit = async (e) => { e.preventDefault(); try { await guarda(); $('.hecho').textContent = 'Guardado'; setTimeout(() => { const h = $('.hecho'); if (h) h.textContent = ''; }, 2500); } catch (x) { falla(x); } };
    $$('[data-banco]').forEach((b) => { b.onclick = async () => { try { await guarda({ banco: BANCOS[+b.dataset.banco].completo }); VER.banco(); } catch (x) { falla(x); } }; });
  },

  contrato() {
    if (!D.corrida) { V.innerHTML = '<h1>El contrato</h1><p class="bajo">Primero guarda la corrida del inversionista: de ahí salen los montos.</p>'; return; }
    const { bloques } = contrato(D, hoy()), falta = pendientes(D), T = (t) => trozos(t).map((x) => { const y = esc(x.x); return x.falta ? `<mark>${y}</mark>` : x.b ? `<b>${y}</b>` : y; }).join('');
    const pinta = (b) => ({ titulo: () => `<h1>${T(b.x)}</h1>`, sub: () => `<p class="sub">${T(b.x)}</p>`, aviso: () => `<p class="aviso">${T(b.x)}</p>`, parte: () => `<h2>${T(b.x)}</h2>`, h: () => `<h3>${T(b.x)}</h3>`, p: () => `<p>${T(b.x)}</p>`, inciso: () => `<p class="inciso">${b.n}&nbsp; ${T(b.x)}</p>`, notorio: () => `<p class="notorio">${T(b.x)}</p>`, formula: () => `<p class="formula">${T(b.x)}</p>`, salto: () => '<div class="salto"></div>',
      tabla: () => `<div class="t"><table${b.cab.length > 2 || /Importe/.test(b.cab[1]) ? ' class="n"' : ''}><thead><tr>${b.cab.map((c) => `<th scope="col">${T(c)}</th>`).join('')}</tr></thead><tbody>${b.filas.map((f) => `<tr>${f.map((c) => `<td>${T(c)}</td>`).join('')}</tr>`).join('')}</tbody>${b.pie ? `<tfoot><tr>${b.pie.map((c) => `<td>${T(c)}</td>`).join('')}</tr></tfoot>` : ''}</table></div>`, firmas: () => `<div class="firmas">${b.l.map((x) => `<div><b>${T(x.n)}</b>${T(x.papel)}</div>`).join('')}</div>` })[b.t]();
    V.innerHTML = `<div class="no-imprime"><h1>El contrato</h1><p class="bajo">Se arma con los datos de las otras dos secciones. Bájalo y mándalo a la notaría y al banco.</p><div class="fila-b" style="margin:0 0 26px"><button class="boton" type="button" id="word">Descargar en Word</button><button class="boton quieto" type="button" id="pdf">Imprimir o guardar en PDF</button></div>
      ${falta.length ? `<details class="falta"><summary>${falta.length === 1 ? 'Falta un dato' : `Faltan ${falta.length} datos`}. En el contrato van marcados en amarillo</summary><ul>${falta.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></details>` : '<p class="bajo">Tiene todos los datos.</p>'}</div>
      <article class="hoja">${bloques.map(pinta).join('')}</article>
      <div class="no-imprime"><h2>Quién tiene que revisarlo antes de firmar</h2><dl class="revisa">${REVISAR.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></div>`;
    $('#word').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(word(bloques)); a.download = `Fideicomiso Departamento Ideal ${hoy()}.docx`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
    $('#pdf').onclick = () => { const t = document.title; document.title = `Fideicomiso Departamento Ideal ${hoy()}`; print(); document.title = t; };
  },
};
try {
  await carga(); const { yo } = await pide('mia');
  menu({ yo, grupos: [{ l: [['personas', 'Quién participa', 'solicitudes'], ['banco', 'Banco y notaría', 'banco'], ['contrato', 'El contrato', 'solicitud']] }, { t: 'Administrador', l: [['inversionista', 'Inversionista', 'propuesta', { href: '/inversionista' }], ['tablero', 'Tablero', 'tablero', { href: '/admin' }]] }], ver: async (k) => { const n = ++sesion; try { await carga(); if (n === sesion) VER[k](); } catch (e) { falla(e); } } });
} catch (e) { if (e.estado === 401 || e.estado === 403) location.reload(); else V.innerHTML = `<h1>No pudimos abrir el fideicomiso</h1><p class="bajo">${esc(e.message)}</p>`; }
