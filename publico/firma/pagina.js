// ─────────────────────────────────────────────────────────────────────────────
//  FIRMA · la liga personal: se abre en el celular, se lee el contrato, se dibuja la firma y listo. Sin entrar con ninguna cuenta.
//  La clave va después del #, que el navegador no manda en la dirección. Quién puede firmar y qué se guarda lo decide servidor/firma.js
// ─────────────────────────────────────────────────────────────────────────────
import { esc, pide } from '/forma.js';
import { T, guarda, hoja, hora } from '/hoja.js';
const V = document.querySelector('#todo'), k = location.hash.slice(1), pesos = (n) => '$' + n.toLocaleString('en-US');
const dice = (t, p) => { V.innerHTML = `<h1>${t}</h1><p class="dice">${p}</p>`; };
const camino = (n) => `<ol class="camino">${['Firmas', 'Pagas tu cuota de ingreso', 'Escoges tu departamento'].map((x, i) => `<li class="${i < n ? 'ya' : i === n ? 'aqui' : ''}"${i === n ? ' aria-current="step"' : ''}><i>${i < n ? '✓' : i + 1}</i>${x}</li>`).join('')}</ol>`;

// El recuadro: se dibuja con el dedo o el ratón, o se escribe el nombre. Entrega la firma recortada, con fondo transparente
function recuadro(f, nombre) {
  const c = f.querySelector('canvas'), x = c.getContext('2d'), marco = f.querySelector('.cuadro'), nota = marco.querySelector('p'), D = Math.min(3, Math.max(2, devicePixelRatio || 1));
  let modo = 'dibujada', trazos = [], en = null;
  const pinta = () => {
    const w = c.clientWidth, h = c.clientHeight; if (c.width !== Math.round(w * D)) { c.width = Math.round(w * D); c.height = Math.round(h * D); } x.setTransform(D, 0, 0, D, 0, 0); x.clearRect(0, 0, w, h); x.strokeStyle = x.fillStyle = '#0B1A44'; x.lineWidth = 2.6; x.lineCap = x.lineJoin = 'round';
    if (modo === 'escrita') { let t = 58; const letra = () => { x.font = `${t}px "Snell Roundhand","Segoe Script","Brush Script MT","Apple Chancery",cursive`; }; letra(); while (t > 18 && x.measureText(nombre()).width > w * 0.84) { t -= 2; letra(); } x.textAlign = 'center'; x.fillText(nombre(), w / 2, h - 62); return; }
    // Los trazos se guardan en proporción al ancho: al girar el celular no se pierden
    for (const l of trazos) { x.beginPath(); l.forEach(([a, b], i) => { const p = [a * w, b * w]; if (!i) { x.moveTo(...p); if (l.length === 1) x.lineTo(p[0] + 0.1, p[1]); } else { const q = l[i - 1]; x.quadraticCurveTo(q[0] * w, q[1] * w, (q[0] * w + p[0]) / 2, (q[1] * w + p[1]) / 2); } }); x.stroke(); }
  };
  const punto = (e) => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.width]; };
  c.onpointerdown = (e) => { if (modo !== 'dibujada' || e.button) return; e.preventDefault(); c.setPointerCapture(e.pointerId); en = [punto(e)]; trazos.push(en); f.querySelector('.falla').hidden = true; pinta(); };
  c.onpointermove = (e) => { if (!en) return; for (const q of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) en.push(punto(q)); pinta(); }; c.onpointerup = c.onpointercancel = () => { en = null; };
  const pon = (m) => { modo = m; marco.classList.toggle('escrita', m === 'escrita'); nota.textContent = m === 'escrita' ? 'Así queda tu firma' : 'Firma aquí con el dedo'; marco.querySelector('.borra').hidden = m === 'escrita'; f.querySelectorAll('[data-modo]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.modo === m)); pinta(); };
  f.querySelectorAll('[data-modo]').forEach((b) => { b.onclick = () => pon(b.dataset.modo); }); marco.querySelector('.borra').onclick = () => { trazos = []; pinta(); };
  new ResizeObserver(pinta).observe(c); pon('dibujada');
  return { pinta, modo: () => modo, hay: () => (modo === 'escrita' ? nombre().length > 4 : trazos.reduce((s, l) => s + l.length, 0) >= 12),
    imagen() {
      const { width: w, height: h } = c, d = x.getImageData(0, 0, w, h).data; let a = w, b = h, a2 = 0, b2 = 0; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (d[(j * w + i) * 4 + 3]) { a = Math.min(a, i); a2 = Math.max(a2, i); b = Math.min(b, j); b2 = Math.max(b2, j); }
      const m = 10, q = document.createElement('canvas'), e = Math.min(1, 900 / (a2 - a + 2 * m)); q.width = Math.round((a2 - a + 2 * m) * e); q.height = Math.round((b2 - b + 2 * m) * e); q.getContext('2d').drawImage(c, a - m, b - m, a2 - a + 2 * m, b2 - b + 2 * m, 0, 0, q.width, q.height); return q.toDataURL('image/png');
    } };
}

const cambios = (r) => `<section class="caja pide no-imprime"><h2>Qué cambió desde que firmaste</h2><p>Firmaste la versión ${r.anterior.version} el ${hora(r.anterior.cuando)}. Esta es la versión ${r.version.id}.</p>${r.cambios.nuevos.length + r.cambios.quitados.length ? '' : '<p>El texto es el mismo; cambió solo la forma.</p>'}${[['nuevos', 'Ahora dice'], ['quitados', 'Ya no dice']].map(([q, t]) => r.cambios[q].map((c) => `<p><b>${t}, en «${esc(c.donde)}»:</b><br>${T(c.x).replace(/\n/g, '<br>')}</p>`).join('')).join('')}<p><button class="liga" type="button" data-v="${r.anterior.version}">Leer la que firmé</button></p></section>`;

function firmado(r) {
  const n = r.version, C = r.cuota, falta = r.estado === 'autorizada' && !r.nueva;
  V.innerHTML = `<div class="no-imprime"><h1>${r.nueva ? 'El contrato que firmaste' : 'Tu contrato quedó firmado'}</h1><p class="dice">Lo firmaste el ${hora(r.firma.cuando)}. Esta liga es tu copia: ábrela cuando quieras.</p>${falta ? camino(1) : ''}
    ${falta ? `<section class="caja pide"><h2>Sigue tu cuota de ingreso</h2><p>Son dos meses de renta, ${pesos(C.importe)} más IVA: <b>${pesos(C.total)}</b> en total, una sola vez. Entras con tu cuenta de Google y, al pagar, escoges tu departamento.</p><div class="botones"><a class="boton" href="/ingreso">Seguir al pago</a></div></section>` : ''}
    <div class="botones"><button class="boton quieto" type="button" id="pdf">Guardar en PDF</button>${r.nueva ? '<button class="boton" type="button" data-v="">Ver la versión nueva</button>' : ''}</div></div>${hoja(r)}`;
  V.querySelector('#pdf').onclick = () => guarda(n);
}

function porFirmar(r) {
  const n = r.version, no = r.muestra ? ' disabled' : '';
  V.innerHTML = `<div class="no-imprime"><h1>${r.anterior ? 'El contrato cambió' : `${r.muestra ? '' : `${esc(r.nombre.split(' ')[0])}, `}${r.muestra ? 'Este' : 'este'} es tu contrato`}</h1><p class="dice">${r.anterior ? 'Lee qué cambió y firma la versión nueva para seguir.' : 'Léelo con calma y fírmalo aquí mismo, con el dedo. Es una sola vez y sirve para todas tus estancias.'}</p>${camino(0)}
      ${r.muestra ? `<p class="demo"><b>Así lo ve quien firma.</b> ${n.id ? `Es la versión ${n.id}, la publicada.` : 'Todavía no está publicado: es el texto de hoy.'} Desde esta vista no se puede firmar.${r.falta?.length ? ` Para publicarlo falta: ${esc(r.falta.join('; ').toLowerCase())}.` : ''}</p>` : ''}${r.cambios ? cambios(r) : ''}</div>${hoja(r)}
    <form id="firma" class="caja no-imprime" novalidate><h2>Tu firma</h2>
      <label><span>Tu nombre completo, como aparece en tu identificación</span><input class="campo" name="nombre" maxlength="120" autocomplete="name" value="${esc(r.nombre)}"${no}></label>
      <div class="modos" role="group" aria-label="Cómo quieres firmar"><button type="button" data-modo="dibujada">Dibujar mi firma</button><button type="button" data-modo="escrita">Escribir mi nombre</button></div>
      <div class="cuadro"><canvas role="img" aria-label="Recuadro para firmar. Si no puedes dibujar, usa Escribir mi nombre"></canvas><p></p><button class="liga borra" type="button">Borrar</button></div>
      <label class="acepto"><input type="checkbox" name="acepto"${no}><span>Leí el contrato completo, con sus reglas principales, sus dos diagramas y sus anexos, y lo acepto. También acepto el <a href="/privacidad" target="_blank">aviso de privacidad</a>.</span></label>
      <p class="falla" role="alert" hidden></p><button class="boton"${no}>Firmar mi contrato</button>
      <p class="chico">Se guarda tu firma con la fecha, la hora y el texto exacto. Tu copia queda en esta misma liga.</p></form>
    <div class="a-firmar no-imprime"><button class="boton" type="button" id="ir">Ir a firmar</button></div>`;
  const f = V.querySelector('#firma'), falla = f.querySelector('.falla'), R = recuadro(f, () => f.nombre.value.replace(/\s+/g, ' ').trim()), ir = V.querySelector('.a-firmar');
  V.querySelector('#ir').onclick = () => f.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  new IntersectionObserver(([e]) => { ir.hidden = e.isIntersecting; }).observe(f);
  f.oninput = () => { falla.hidden = true; if (R.modo() === 'escrita') R.pinta(); };
  f.onsubmit = async (e) => {
    e.preventDefault(); const b = f.querySelector('button.boton'), mal = (t, q) => { falla.textContent = t; falla.hidden = false; (q || falla).scrollIntoView({ block: 'center' }); q?.focus?.({ preventScroll: true }); };
    if (!/\p{L}{2,}\s+\p{L}{2,}/u.test(f.nombre.value)) return mal('Escribe tu nombre completo, con apellidos.', f.nombre);
    if (!R.hay()) return mal('Falta tu firma: dibújala en el recuadro o toca «Escribir mi nombre».');
    if (!f.acepto.checked) return mal('Falta marcar que leíste el contrato y que lo aceptas.');
    b.disabled = true; b.textContent = 'Guardando tu firma…';
    try { await pide('firma', { k, a: 'firmar', version: n.id, nombre: f.nombre.value, trazo: R.imagen(), modo: R.modo(), acepto: true }); await abre(); } catch (x) { mal(x.message); } finally { b.disabled = false; b.textContent = 'Firmar mi contrato'; }
  };
}

async function abre(v = '') {
  const r = await pide('firma', { k, v });
  if (r.espera) return dice(`${esc(r.nombre.split(' ')[0])}, tu contrato casi está listo`, 'Esta es tu liga personal para firmarlo. Todavía estamos terminando el texto; te avisamos por WhatsApp y lo abres aquí mismo.');
  (r.firma ? firmado : porFirmar)(r); V.querySelectorAll('[data-v]').forEach((b) => { b.onclick = () => abre(b.dataset.v).catch((e) => alert(e.message)); }); scrollTo(0, 0); V.focus({ preventScroll: true });
}
const empieza = async () => { try { if (!k) throw new Error('A esta liga le falta un pedazo. Ábrela completa, como te llegó.'); await abre(); } catch (e) { dice('Esta liga no abre', esc(e.message)); } };
addEventListener('hashchange', () => location.reload()); empieza();
