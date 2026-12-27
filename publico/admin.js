// ─────────────────────────────────────────────────────────────────────────────
//  TABLERO · solicitudes, residentes, contratos y anuncios. Solo lo recibe quien es administrador.
// ─────────────────────────────────────────────────────────────────────────────
import { pide, esc } from '/forma.js';
import { menu } from '/menu.js';
import { ANUNCIOS } from '/anuncios/textos.js';
const V = document.querySelector('#vista'), ESTADOS = [['recibida', 'Recibida'], ['revision', 'En revisión'], ['espera', 'Lista de espera'], ['invitada', 'Te toca'], ['cerrada', 'Cerrada']];
let datos, filtro = '';
const fecha = (f) => new Date(f).toLocaleString('es-MX', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
const dia = (d) => new Date(d + 'T12:00').toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' });
const wa = (t) => { const d = t.replace(/\D/g, ''); return 'https://wa.me/' + (d.length === 10 ? '52' + d : d); };

const VER = {
  solicitudes() {
    const l = datos.solicitudes, cuenta = (e) => l.filter((s) => s.estado === e).length, ve = l.filter((s) => !filtro || s.estado === filtro);
    V.innerHTML = `<h1>Solicitudes</h1><div class="filtros"><button type="button" data-f="" aria-pressed="${!filtro}">Todas ${l.length}</button>${ESTADOS.map(([k, n]) => `<button type="button" data-f="${k}" aria-pressed="${filtro === k}">${n} ${cuenta(k)}</button>`).join('')}</div>
      ${ve.map((s) => `<article class="soli" data-id="${s.id}"><div><h3>${esc(s.nombre)}</h3><p><b>${esc(s.ciudad)}</b></p><p>${esc(s.folio)}, ${fecha(s.creada)}</p><p><a href="${wa(s.telefono)}" target="_blank" rel="noopener">${esc(s.telefono)}</a></p><p>${esc(s.correo)}${s.cuenta && s.cuenta !== s.correo ? `<br>Entra con ${esc(s.cuenta)}` : ''}</p></div>
        <div><p>Van a vivir: <b>${esc(s.personas || 'sin dato')}</b></p><p>Para cuándo: <b>${esc(s.mudanza || 'sin dato')}</b></p><p>Llegó por: <b>${esc([s.origen, s.anuncio].filter(Boolean).join(', ') || 'directo')}</b></p>${s.mensaje ? `<p>Quiere saber: <b>${esc(s.mensaje)}</b></p>` : ''}</div>
        <div><select class="campo" aria-label="Estado de ${esc(s.nombre)}">${ESTADOS.map(([k, n]) => `<option value="${k}"${k === s.estado ? ' selected' : ''}>${n}</option>`).join('')}</select><textarea class="campo" aria-label="Nota sobre ${esc(s.nombre)}" placeholder="Nota. Solo tú la ves">${esc(s.nota)}</textarea><div class="acc"><button class="liga" type="button" data-borra>Borrar</button><span class="hecho" role="status"></span></div></div></article>`).join('') || `<p class="vacio">${l.length ? 'Ninguna solicitud en este estado.' : 'Todavía no hay solicitudes. Aquí van a aparecer en cuanto alguien llene el pre registro.'}</p>`}`;
  },
  async residentes() {
    V.innerHTML = '<h1>Residentes</h1>'; const r = await pide('admin/residentes'); if (location.hash !== '#residentes') return;
    V.innerHTML = `<h1>Residentes</h1><p class="bajo">Quien agregues aquí entra con Google a la app de su departamento. Quien no está, solo ve cómo va a ser. <a href="/app">Abrir la app de muestra</a></p>
      <form class="forma caja" style="max-width:760px" id="alta"><label><span>Correo de Google</span><input name="correo" type="email" maxlength="120" required autocomplete="off"></label><label><span>Departamento</span><select name="depto">${Array.from({ length: 44 }, (_, i) => `<option>${Math.floor(i / 4) + 1}${'ABCD'[i % 4]}</option>`).join('')}</select></label><label><span>Entra el</span><input name="inicio" type="date" value="${r.hoy}" required style="color-scheme:dark"></label><p class="falla todo" role="alert" hidden></p><button class="boton todo">Dar acceso</button></form>
      <h2>Con acceso</h2>${r.residentes.map((x) => `<div class="soli" style="grid-template-columns:90px 1fr auto;align-items:center"><h3>${x.depto}</h3><p>${esc(x.correo)}</p><button class="liga" style="margin:0;min-height:44px" type="button" data-saca="${esc(x.correo)}">Quitar</button></div>`).join('') || '<p class="vacio">Todavía no vive nadie.</p>'}
      ${r.contratos.length ? `<h2>Suscripciones</h2><p class="bajo">Se cobra por mes, desde el día en que entró. Todavía no se cobra solo: aquí ves a quién le toca y cuándo.</p>${r.contratos.map((c) => `<form class="soli susc" data-contrato="${c.depto}"><h3>${c.depto}</h3><p>${c.siguiente ? `Siguiente cobro: <b>${dia(c.siguiente)}</b>` : '<b>Ya no se le cobra</b>'}${c.hasta ? `<br><b style="color:#ff8a80">Se va el ${dia(c.hasta)}</b>` : '<br>Sin fecha de salida'}</p><label>Entró<input class="campo" type="date" name="inicio" value="${c.inicio}" required style="color-scheme:dark"></label><label>Renta, sin IVA<input class="campo" type="number" name="renta" min="1" step="1" value="${c.renta}" required></label><button class="boton quieto">Guardar</button></form>`).join('')}` : ''}
      <h2>Elevadores</h2>${r.elevadores.map((x) => `<div class="soli" style="grid-template-columns:1fr auto;align-items:center"><div><h3>Elevador ${x.id}</h3><p>${x.id === 1 ? 'Departamentos A y B' : 'Departamentos C y D'}. ${x.fuera ? 'En mantenimiento: el otro cubre sus viajes' : 'En servicio'}</p></div><button class="boton quieto" type="button" data-elevador="${x.id}" data-fuera="${x.fuera ? '' : 1}">${x.fuera ? 'Regresar a servicio' : 'Mandar a mantenimiento'}</button></div>`).join('')}<p class="bajo" style="margin-top:22px">Hoy son de prueba: no hay elevador conectado. <a href="/cabina">Probar el teclado de la cabina</a></p>`;
    const f = V.querySelector('#alta'), falla = f.querySelector('.falla'); f.onsubmit = async (e) => { e.preventDefault(); falla.hidden = true; try { await pide('admin/residente', Object.fromEntries(new FormData(f))); await VER.residentes(); } catch (x) { falla.textContent = x.message; falla.hidden = false; } };
    V.querySelectorAll('[data-contrato]').forEach((f) => { f.onsubmit = async (e) => { e.preventDefault(); const c = r.contratos.find((x) => x.depto === f.dataset.contrato); if (c.hasta && c.inicio !== f.inicio.value && !confirm('Al cambiar el día en que entró cambian sus meses, y se borra la fecha en que se va. ¿Lo cambiamos?')) return; try { await pide('admin/contrato', { depto: c.depto, inicio: f.inicio.value, renta: +f.renta.value }); await VER.residentes(); } catch (x) { alert(x.message); } }; });
    V.querySelectorAll('[data-saca]').forEach((b) => { b.onclick = async () => { if (!confirm(`${b.dataset.saca} pierde el acceso. Si nadie más vive en ese departamento, se borran su contrato, sus códigos, visitas y turnos. ¿Quitamos el acceso?`)) return; try { await pide('admin/residente', { correo: b.dataset.saca, quitar: true }); await VER.residentes(); } catch (x) { alert(x.message); } }; });
    V.querySelectorAll('[data-elevador]').forEach((b) => { b.onclick = async () => { b.disabled = true; try { await pide('admin/elevador', { id: +b.dataset.elevador, fuera: !!b.dataset.fuera }); await VER.residentes(); } catch (x) { b.disabled = false; alert(x.message); } }; });
  },
  anuncios() {
    const una = (a) => `<article class="anuncio"><img src="/anuncios/${a.id}-4x5.jpg" width="1080" height="1350" alt="${esc(a.nombre)}" loading="lazy"><h3>${esc(a.nombre)}</h3><dl>${[['Texto', a.texto], ['Título', a.titulo], ['Descripción', a.descripcion], ['Botón', a.boton], ['Liga', `https://departamento.capitaltorreon.com/?utm_source=facebook&utm_medium=anuncio&utm_campaign=pre-registro&utm_content=${a.id}`]].map(([n, t]) => `<div><dt>${n}</dt><dd>${esc(t)}</dd>${n === 'Botón' ? '' : `<button class="copia" type="button" data-copia="${esc(t)}">Copiar</button>`}</div>`).join('')}</dl><div class="baja"><a class="boton" href="/anuncios/${a.id}-4x5.jpg" download>Publicación</a><a class="boton quieto" href="/anuncios/${a.id}-9x16.jpg" download>Historia</a></div></article>`;
    V.innerHTML = `<h1>Anuncios</h1><p class="bajo">Cada uno en dos tamaños: publicación (4:5) e historia (9:16). La liga dice de qué anuncio llegó cada solicitud.</p><h2>Próximamente en tu ciudad</h2><div class="anuncios">${ANUNCIOS.filter((a) => a.grupo === 'pronto').map(una).join('')}</div><h2>Los 9 anuncios</h2><div class="anuncios">${ANUNCIOS.filter((a) => a.grupo !== 'pronto').map(una).join('')}</div>`;
  },
};
const guarda = async (a) => {
  const id = a.dataset.id, s = datos.solicitudes.find((x) => x.id === id), estado = a.querySelector('select').value, nota = a.querySelector('textarea').value, h = a.querySelector('.hecho');
  if (estado === s.estado && nota === (s.nota || '')) return;
  try { await pide('admin/solicitud', { id, estado, nota }); s.estado = estado; s.nota = nota; h.textContent = 'Guardado'; V.querySelectorAll('.filtros button').forEach((b) => { const k = b.dataset.f; if (k) b.textContent = ESTADOS.find((e) => e[0] === k)[1] + ' ' + datos.solicitudes.filter((x) => x.estado === k).length; }); setTimeout(() => { h.textContent = ''; }, 2500); } catch (e) { h.textContent = ''; alert(e.message); }
};
V.addEventListener('change', (e) => { const a = e.target.closest('article.soli'); if (a) guarda(a); });
V.addEventListener('click', async (e) => {
  const f = e.target.closest('[data-f]'), c = e.target.closest('[data-copia]'), b = e.target.closest('[data-borra]');
  if (f) { filtro = f.dataset.f; VER.solicitudes(); }
  if (c) { try { await navigator.clipboard.writeText(c.dataset.copia); c.textContent = 'Copiado'; } catch { c.textContent = 'No se pudo'; } setTimeout(() => { c.textContent = 'Copiar'; }, 1800); }
  if (b) { const id = b.closest('.soli').dataset.id, s = datos.solicitudes.find((x) => x.id === id); if (!confirm(`Se borra la solicitud de ${s.nombre}. No se puede deshacer. ¿La borramos?`)) return; try { await pide('admin/borrar', { id }); datos.solicitudes = datos.solicitudes.filter((x) => x.id !== id); VER.solicitudes(); } catch (x) { alert(x.message); } }
});
try {
  datos = await pide('admin/solicitudes');
  menu({ yo: datos.yo, ver: (k) => VER[k](), grupos: [{ l: [['solicitudes', 'Solicitudes', 'solicitudes'], ['residentes', 'Residentes', 'llave'], ['anuncios', 'Anuncios', 'anuncios'], ['app', 'App del residente', 'elevador', { href: '/app' }], ['inversionista', 'Inversionista', 'propuesta', { href: '/inversionista' }], ['fideicomiso', 'Fideicomiso', 'banco', { href: '/fideicomiso' }], ['molde', 'Modelo 3D', 'molde', { href: '/molde' }], ['portal', 'Portal del solicitante', 'solicitud', { href: '/ingreso' }], ['sitio', 'Página pública', 'sitio', { href: '/' }]] }] });
} catch (e) { if (e.estado === 401 || e.estado === 403) location.reload(); else V.innerHTML = `<h1>No pudimos abrir el tablero</h1><p class="bajo">${esc(e.message)}</p>`; }
