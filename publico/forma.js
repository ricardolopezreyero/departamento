// ─────────────────────────────────────────────────────────────────────────────
//  FORMA · el pre registro. La usan el home y el portal (ahí el correo es el de la cuenta).
// ─────────────────────────────────────────────────────────────────────────────
export const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
export async function pide(ruta, datos) {
  let r; try { r = await fetch('/api/' + ruta, datos === undefined ? {} : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(datos) }); } catch { throw new Error('No hay conexión. Revisa tu internet e inténtalo otra vez.'); }
  const d = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(d.error || 'Algo falló. Inténtalo otra vez.'), { estado: r.status }); return d;
}
// De qué anuncio llegó: se recuerda mientras la pestaña siga abierta
const origen = () => {
  const p = new URLSearchParams(location.search), o = { origen: p.get('utm_source'), medio: p.get('utm_medium'), campana: p.get('utm_campaign'), anuncio: p.get('utm_content') };
  try { if (o.origen) sessionStorage.di_origen = JSON.stringify(o); return JSON.parse(sessionStorage.di_origen || '{}'); } catch { return o; }
};
const CIUDADES = ['Monterrey', 'San Pedro, Nuevo León', 'Torreón'], OTRA = 'Otra: escribe tu ciudad';
const op = (l) => l.map((x) => `<option>${x}</option>`).join('');
export function forma(el, { cuenta = null, alTerminar }) {
  const de = origen();
  el.innerHTML = `<form class="forma" novalidate>
    <label class="todo"><span>Nombre completo</span><input name="nombre" autocomplete="name" maxlength="90" required value="${esc(cuenta?.nombre)}"></label>
    ${cuenta ? '' : '<label><span>Correo</span><input name="correo" type="email" autocomplete="email" maxlength="120" required></label>'}
    <label${cuenta ? ' class="todo"' : ''}><span>WhatsApp</span><input name="telefono" type="tel" autocomplete="tel" inputmode="tel" maxlength="25" required></label>
    <label class="todo"><span>¿En qué ciudad quieres vivir? <i>El primer edificio va en San Pedro Garza García</i></span><select name="ciudad" required><option value="" disabled selected>Elige tu ciudad</option>${op(CIUDADES)}<option value="${OTRA}">${OTRA}</option></select></label>
    <label class="todo" id="otra" hidden><span>Escribe tu ciudad</span><input name="otra" autocomplete="address-level2" maxlength="80" disabled></label>
    <label><span>¿Cuántos van a vivir ahí?</span><select name="personas">${op(['Una persona', 'Dos', 'Tres', 'Cuatro o más'])}</select></label>
    <label><span>¿Para cuándo?</span><select name="mudanza">${op(['Lo antes posible', 'En los próximos 6 meses', 'En un año', 'Solo quiero información'])}</select></label>
    <label class="todo"><span>¿Qué te gustaría saber? <i>(opcional)</i></span><textarea name="mensaje" maxlength="600"></textarea></label>
    <label class="trampa" aria-hidden="true">Sitio<input name="sitio" tabindex="-1" autocomplete="off"></label>
    <label class="acepto todo"><input type="checkbox" name="acepto"><span>Acepto que usen mis datos para darme información del proyecto. Leí el <a href="/privacidad" target="_blank">aviso de privacidad</a>.</span></label>
    <p class="falla todo" role="alert" hidden></p>
    <button class="boton todo">Enviar mi pre registro</button></form>`;
  const f = el.querySelector('form'), falla = f.querySelector('.falla'), b = f.querySelector('button');
  // «Otra» abre un renglón para escribirla; con las demás no estorba ni se manda
  f.ciudad.onchange = () => { const si = f.ciudad.value === OTRA; f.querySelector('#otra').hidden = f.otra.disabled = !si; if (si) f.otra.focus(); };
  f.onsubmit = async (e) => {
    e.preventDefault(); falla.hidden = true; b.disabled = true;
    try {
      const r = await pide(cuenta ? 'mia/solicitud' : 'solicitud', { ...Object.fromEntries(new FormData(f)), ciudad: f.ciudad.value === OTRA ? f.otra.value : f.ciudad.value, acepto: f.acepto.checked, ...de });
      if (r.clave) try { localStorage.di_clave = r.clave; } catch {}
      alTerminar(f.nombre.value.trim().split(' ')[0]);
    } catch (x) { falla.textContent = x.message; falla.hidden = false; }
    b.disabled = false;
  };
}
