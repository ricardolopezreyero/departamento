// ─────────────────────────────────────────────────────────────────────────────
//  GALERÍA · las fotos salen de fotos.json (lo arma herramientas/galeria.py). El administrador decide desde aquí si la ve todo el mundo.
// ─────────────────────────────────────────────────────────────────────────────
import { esc, pide } from '/forma.js';
const $ = (s) => document.querySelector(s);
const TEMAS = [['edificio', 'El edificio'], ['departamento', 'El departamento'], ['rooftop', 'El rooftop'], ['parque', 'El parque elevado'], ['amenidades', 'Lobby y amenidades']];
const fotos = await fetch('/galeria/fotos.json').then((r) => r.json()), orden = TEMAS.flatMap(([k]) => fotos.filter((f) => f.tema === k));

$('#temas').innerHTML = TEMAS.map(([k, n]) => `<a href="#${k}">${n}</a>`).join('');
$('#fotos').innerHTML = TEMAS.map(([k, n], t) => `<section class="tema" id="${k}"><h2>${n}</h2><div class="hilera">${orden.map((f, i) => f.tema === k ? `<button type="button" data-i="${i}" style="--r:${(f.w / f.h).toFixed(4)}" aria-label="${esc(f.titulo)}"><img src="/galeria/m/${f.id}.webp" width="${f.w}" height="${f.h}" alt="${esc(f.alt)}"${t || i > 5 ? ' loading="lazy"' : ''} decoding="async"></button>` : '').join('')}</div></section>`).join('');
if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
const marca = new IntersectionObserver((l) => l.forEach((x) => { if (!x.isIntersecting) return; document.querySelectorAll('#temas a').forEach((a) => a.hash === '#' + x.target.id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); }), { rootMargin: '-30% 0px -65%' });
document.querySelectorAll('.tema').forEach((s) => marca.observe(s));

// ── En grande ───────────────────────────────────────────────────────────────
const v = $('#visor'), img = v.querySelector('img'); let en = 0;
function pon(i) {
  en = (i + orden.length) % orden.length; const f = orden[en];
  img.src = `/galeria/m/${f.id}.webp`; img.alt = f.alt; const g = new Image(); g.src = `/galeria/g/${f.id}.webp`; g.decode().then(() => { if (orden[en] === f) img.src = g.src; }).catch(() => {});
  v.querySelector('b').textContent = f.titulo; v.querySelector('span').textContent = f.alt; v.querySelector('i').textContent = `${en + 1} de ${orden.length}`;
  new Image().src = `/galeria/g/${orden[(en + 1) % orden.length].id}.webp`;
}
$('#fotos').onclick = (e) => { const b = e.target.closest('button'); if (b) { pon(+b.dataset.i); v.showModal(); } };
v.onclick = (e) => { const b = e.target.closest('button'); if (b) +b.dataset.v ? pon(en + +b.dataset.v) : v.close(); };
v.onkeydown = (e) => { if (e.key === 'ArrowRight') pon(en + 1); if (e.key === 'ArrowLeft') pon(en - 1); };
v.onclose = () => document.querySelector(`[data-i="${en}"]`)?.focus();
let x0 = null; img.onpointerdown = (e) => { x0 = e.isPrimary ? e.clientX : null; }; img.onpointerup = (e) => { const d = x0 === null ? 0 : e.clientX - x0; x0 = null; if (Math.abs(d) > 50) pon(en + (d < 0 ? 1 : -1)); }; img.ondragstart = () => false; img.onpointercancel = () => { x0 = null; };

// ── Publicar ────────────────────────────────────────────────────────────────
const P = $('#publica'), listas = fotos.filter((f) => f.mejorada).length, n = fotos.length;
function panel({ publica, admin }) {
  P.hidden = !admin; if (!admin) return;
  P.innerHTML = `<div><h2>${publica ? 'Ya la ve todo el mundo' : 'Por ahora solo la ves tú'}</h2><p>${listas === n ? `Las ${n} fotos ya están mejoradas.` : listas ? `${listas} de ${n} fotos ya están mejoradas.` : `Son ${n} fotos. Ninguna ha pasado todavía por Unreal.`}</p><p role="alert"></p></div><button type="button" class="boton${publica ? ' quieto' : ''}">${publica ? 'Quitar de la vista' : 'Publicar'}</button>`;
  const b = P.querySelector('button'); b.onclick = async () => { b.disabled = true; try { panel(await pide('admin/galeria', { publica: !publica })); P.querySelector('[role=alert]').textContent = 'Listo. Puede tardar un minuto en notarse.'; } catch (e) { b.disabled = false; P.querySelector('[role=alert]').textContent = e.message; } };
}
pide('galeria').then(panel).catch(() => {});
