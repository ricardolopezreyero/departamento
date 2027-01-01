// ─────────────────────────────────────────────────────────────────────────────
//  GALERÍA · las fotos salen de fotos.json (lo arma herramientas/galeria.py). El administrador decide desde aquí si la ve todo el mundo.
// ─────────────────────────────────────────────────────────────────────────────
import { esc, pide } from '/forma.js';
const $ = (s) => document.querySelector(s);
const fotos = await fetch('/galeria/fotos.json').then((r) => r.json()), $F = $('#fotos'), $B = $('#filtros');
const TEMAS = ['edificio', 'departamento', 'rooftop', 'parque', 'amenidades'], orden = TEMAS.flatMap((k) => fotos.filter((f) => f.tema === k));

// Filtros: una foto puede salir en dos. Todo lo que no es un cuarto cerrado es «por afuera»; `fuera` marca la excepción (una terraza vista desde la calle)
const fuera = (f) => f.fuera || ['edificio', 'rooftop', 'parque'].includes(f.tema);
const FILTROS = { todas: ['Todas', () => true], afuera: ['Por afuera', fuera], adentro: ['Por adentro', (f) => !fuera(f)], departamento: ['Departamento', (f) => f.tema === 'departamento'], amenidades: ['Amenidades', (f) => ['rooftop', 'parque', 'amenidades'].includes(f.tema)] };
const botones = new Map(orden.map((f, i) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.id = f.id; b.style.setProperty('--r', (f.w / f.h).toFixed(4)); b.setAttribute('aria-label', f.titulo); b.innerHTML = `<img src="/galeria/m/${f.id}.webp" width="${f.w}" height="${f.h}" alt="${esc(f.alt)}"${i > 5 ? ' loading="lazy"' : ''} decoding="async">`; return [f.id, b]; }));
let vista = orden, filtro = '', ancho = 0;

// Filas parejas: de todas las formas de partir la lista, la que deja las alturas más cerca de --alto y ninguna foto suelta al final
const alto = document.createElement('i'); alto.style.cssText = 'position:absolute;visibility:hidden;height:var(--alto)'; $F.after(alto);
function acomoda() {
  const W = ancho = $F.clientWidth, H = alto.offsetHeight, g = parseFloat(getComputedStyle($F).rowGap), r = vista.map((f) => f.w / f.h), mejor = [[0, 0]];
  for (let j = 1; j <= r.length; j++) { mejor[j] = [Infinity, 0]; for (let i = j - 1, s = 0; i >= 0 && j - i < 9; i--) { s += r[i]; const c = mejor[i][0] + Math.log((W - g * (j - i - 1)) / s / H) ** 2; if (c < mejor[j][0]) mejor[j] = [c, i]; } }
  const filas = []; for (let j = r.length; j; j = mejor[j][1]) { const d = document.createElement('div'); d.className = 'fila'; d.append(...vista.slice(mejor[j][1], j).map((f) => botones.get(f.id))); filas.unshift(d); }
  $F.replaceChildren(...filas);
}
new ResizeObserver(() => { if ($F.clientWidth && $F.clientWidth !== ancho) acomoda(); }).observe($F);

// Al cambiar de filtro, las fotos que siguen se mueven a su lugar nuevo y las que entran aparecen
const quieto = matchMedia('(prefers-reduced-motion: reduce)'), enPantalla = (r) => r.bottom > 0 && r.top < innerHeight;
function filtra(k, anima = true) {
  if (!FILTROS[k] || k === filtro) return; filtro = k;
  const antes = new Map([...$F.querySelectorAll('button')].map((b) => [b, b.getBoundingClientRect()]));
  vista = orden.filter(FILTROS[k][1]); if (k === 'adentro') vista.sort((a, b) => (b.tema === 'amenidades') - (a.tema === 'amenidades')); acomoda();   // por adentro se entra por el lobby
  $B.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.k === k)); $('#cuantas').textContent = `${vista.length} fotos`;
  history.replaceState(null, '', k === 'todas' ? location.pathname + location.search : '#' + k);
  const tope = $F.getBoundingClientRect().top + scrollY - $B.parentNode.offsetHeight; if (scrollY > tope) scrollTo({ top: tope, behavior: 'instant' });
  if (!anima || quieto.matches) return;
  $F.querySelectorAll('button').forEach((b) => {
    b.getAnimations().forEach((a) => a.cancel()); const d = b.getBoundingClientRect(), a = antes.get(b); if (!enPantalla(d)) return;
    b.animate(a && enPantalla(a) ? [{ transformOrigin: '0 0', transform: `translate(${a.left - d.left}px, ${a.top - d.top}px) scale(${a.width / d.width})` }, { transformOrigin: '0 0', transform: 'none' }] : [{ opacity: 0, transform: 'scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2, .8, .2, 1)' });
  });
}
$B.innerHTML = Object.entries(FILTROS).map(([k, [n]]) => `<button type="button" data-k="${k}">${n}</button>`).join('');
$B.onclick = (e) => { const b = e.target.closest('button'); if (b) filtra(b.dataset.k); };
const deLiga = () => { const k = location.hash.slice(1); return FILTROS[k] ? k : ['rooftop', 'parque'].includes(k) ? 'amenidades' : 'todas'; };
filtra(deLiga(), false); addEventListener('hashchange', () => filtra(deLiga()));

// ── En grande ───────────────────────────────────────────────────────────────
const v = $('#visor'), img = v.querySelector('img'); let en = 0;
function pon(i) {
  en = (i + vista.length) % vista.length; const f = vista[en];
  img.src = `/galeria/m/${f.id}.webp`; img.alt = f.alt; const g = new Image(); g.src = `/galeria/g/${f.id}.webp`; g.decode().then(() => { if (vista[en] === f) img.src = g.src; }).catch(() => {});
  v.querySelector('b').textContent = f.titulo; v.querySelector('span').textContent = f.alt; v.querySelector('i').textContent = `${en + 1} de ${vista.length}`;
  new Image().src = `/galeria/g/${vista[(en + 1) % vista.length].id}.webp`;
}
$F.onclick = (e) => { const b = e.target.closest('button'); if (b) { pon(vista.findIndex((f) => f.id === b.dataset.id)); v.showModal(); } };
v.onclick = (e) => { const b = e.target.closest('button'); if (b) +b.dataset.v ? pon(en + +b.dataset.v) : v.close(); };
v.onkeydown = (e) => { if (e.key === 'ArrowRight') pon(en + 1); if (e.key === 'ArrowLeft') pon(en - 1); };
v.onclose = () => botones.get(vista[en].id).focus();
let x0 = null; img.onpointerdown = (e) => { x0 = e.isPrimary ? e.clientX : null; }; img.onpointerup = (e) => { const d = x0 === null ? 0 : e.clientX - x0; x0 = null; if (Math.abs(d) > 50) pon(en + (d < 0 ? 1 : -1)); }; img.ondragstart = () => false; img.onpointercancel = () => { x0 = null; };

// ── Publicar ────────────────────────────────────────────────────────────────
const P = $('#publica'), n = fotos.length;
function panel({ publica, admin }) {
  P.hidden = !admin; if (!admin) return;
  P.innerHTML = `<div><h2>${publica ? 'Ya la ve todo el mundo' : 'Por ahora solo la ves tú'}</h2><p>${publica ? `Son ${n} fotos, en departamento.capitaltorreon.com/galeria.` : `Las ${n} fotos están listas. Al publicar, cualquiera con la dirección puede verlas.`}</p><p role="alert"></p></div><button type="button" class="boton${publica ? ' quieto' : ''}">${publica ? 'Quitar de la vista' : 'Publicar'}</button>`;
  const b = P.querySelector('button'); b.onclick = async () => { b.disabled = true; try { panel(await pide('admin/galeria', { publica: !publica })); P.querySelector('[role=alert]').textContent = 'Listo. Puede tardar un minuto en notarse.'; } catch (e) { b.disabled = false; P.querySelector('[role=alert]').textContent = e.message; } };
}
pide('galeria').then(panel).catch(() => {});
