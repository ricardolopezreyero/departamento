// ─────────────────────────────────────────────────────────────────────────────
//  FICHAS DE CONSTRUCTORES · una por empresa: su página, su contacto, sus obras, qué comprobar y en qué paso vamos.
//  La investigación viene de KV y se puede cambiar sin tocar lo que tú escribes: tu avance vive aparte, en la base de datos.
// ─────────────────────────────────────────────────────────────────────────────
import { pide, esc } from '/forma.js';
import { PASOS, CALIFICA } from '/admin-avance.js';
const paso = (k) => (PASOS.find((x) => x[0] === k) || PASOS[0])[1];
const dia = (d) => new Date(d + 'T12:00').toLocaleDateString('es-MX', { day: 'numeric', month: 'long' }), fecha = (f) => new Date(f).toLocaleString('es-MX', { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' });
const promedio = (a) => { const l = CALIFICA.map(([k]) => a[k]).filter(Boolean); return l.length ? (l.reduce((s, x) => s + x, 0) / l.length).toFixed(1).replace('.0', '') + ' de 5' : ''; };
const abiertas = () => { try { return new Set(JSON.parse(localStorage.di_fichas || '[]')); } catch { return new Set(); } };
const borrador = {};          // lo escrito y no guardado: sigue ahí si te vas a otra sección y regresas
const estado = (a = {}) => `<b>${paso(a.paso)}</b>${promedio(a) ? `<i>${promedio(a)}</i>` : ''}`;
const papel = (a = {}) => [a.persona && `Con quién: ${a.persona}`, a.sigue && `Qué sigue: ${a.sigue}${a.dia ? ', ' + dia(a.dia) : ''}`, a.notas].filter(Boolean).map((x) => `<p>${esc(x)}</p>`).join('');

function ficha(c, a = {}, T, mensaje) {
  const l = (x) => `<ul class="puntos">${x.map((y) => `<li>${T(y)}</li>`).join('')}</ul>`, va = (href, n, q = 'quieto') => `<a class="boton ${q}" href="${esc(href)}"${/^https/.test(href) ? ' target="_blank" rel="noopener noreferrer"' : ''}>${n}</a>`;
  const e = { ...a, ...borrador[c.id] };
  const correo = c.correo && `mailto:${c.correo}?subject=${encodeURIComponent(mensaje.asunto)}&body=${encodeURIComponent(mensaje.texto.replace('{ciudad}', c.ciudad))}`;
  const datos = [['Página', c.web && `[${c.web.replace(/^https:\/\/(www\.)?|\/$/g, '')}](${c.web})`], ['Teléfono', c.tel], ['Correo', c.correo]].filter((d) => d[1]);
  return `<details class="ficha" data-id="${esc(c.id)}"${abiertas().has(c.id) ? ' open' : ''}><summary><b class="num">${esc(c.lugar)}</b><div><h3>${T(c.nombre)}</h3><p>${T(c.lema)}</p></div><span class="va" data-paso="${esc(a.paso || 'llamar')}">${estado(a)}</span></summary>
    <div class="dentro"><div class="acciones">${c.web ? va(c.web, 'Ver su página', '') : ''}${c.tel ? va('tel:+52' + c.tel.replace(/\D/g, ''), 'Llamar al ' + esc(c.tel)) : ''}${correo ? va(correo, 'Escribirles') : c.forma ? va(c.forma, 'Escribirles en su página') : ''}${c.mapa ? va('https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(c.mapa), 'Cómo llegar') : ''}</div>
    <div class="dos"><div><h4>Por qué está aquí</h4>${l(c.porque)}</div><div><h4>Lo que nos frena</h4>${l(c.frena)}</div></div>
    <h4>Sus datos</h4><dl class="sus">${[...datos, ...c.datos].map(([t, v]) => `<div><dt>${T(t)}</dt><dd>${T(v)}</dd></div>`).join('')}</dl>
    <h4>Sus obras</h4><ul class="obras">${c.obras.map(([n, d]) => `<li><b>${T(n)}</b><span>${T(d)}</span></li>`).join('')}</ul>
    <div class="dos"><div><h4>Qué ir a ver</h4>${l(c.ver)}</div><div><h4>Qué preguntarles</h4>${l(c.pregunta)}</div></div>
    <div class="papel">${papel(a)}</div>
    <form class="forma avance"><h4>Cómo vas con ellos</h4>
      <label><span>En qué paso van</span><select name="paso">${PASOS.map(([k, n]) => `<option value="${k}"${k === (e.paso || 'llamar') ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
      <label><span>Con quién hablaste</span><input name="persona" maxlength="160" value="${esc(e.persona || '')}"></label>
      <label><span>Qué sigue</span><input name="sigue" maxlength="200" value="${esc(e.sigue || '')}"></label>
      <label><span>Para cuándo</span><input name="dia" type="date" value="${esc(e.dia || '')}"></label>
      <fieldset><legend>Tu calificación, del 1 al 5</legend>${CALIFICA.map(([k, n]) => `<label><span>${n}</span><select name="${k}"><option value="">Sin calificar</option>${[1, 2, 3, 4, 5].map((x) => `<option${+e[k] === x ? ' selected' : ''}>${x}</option>`).join('')}</select></label>`).join('')}</fieldset>
      <label class="todo"><span>Notas</span><textarea name="notas" maxlength="4000">${esc(e.notas || '')}</textarea></label>
      <div class="todo guarda"><button class="boton">Guardar</button><p role="status">${borrador[c.id] ? 'Sin guardar' : a.cuando ? `Guardado el ${fecha(a.cuando)} por ${esc(a.quien)}` : ''}</p></div></form></div></details>`;
}
const pendientes = (l, av) => { const s = l.filter((c) => av[c.id]?.sigue && av[c.id].paso !== 'no').sort((a, b) => ((av[a.id].dia || '9') < (av[b.id].dia || '9') ? -1 : 1)); return s.length ? `<h2>Lo que sigue</h2><ul class="obras">${s.map((c) => `<li><b>${av[c.id].dia ? dia(av[c.id].dia) : 'Sin fecha'}</b><span>${esc(av[c.id].sigue)}. ${esc(c.nombre)}</span></li>`).join('')}</ul>` : ''; };

export const fichas = (b, x) => b.l.map((c) => ficha(c, x.avance[c.id], x.T, x.mensaje)).join('');
export function conecta(V, x) {
  const todas = x.secciones.flatMap((s) => s.b).filter((b) => b.k === 'fichas').flatMap((b) => b.l), sigue = V.querySelector('#sigue'), pinta = () => { sigue.innerHTML = pendientes(todas, x.avance); };
  pinta();
  V.querySelectorAll('.ficha').forEach((d) => {
    const id = d.dataset.id, f = d.querySelector('form'), dice = f.querySelector('[role=status]');
    d.addEventListener('toggle', () => { if (d.dataset.imprime) return; const s = abiertas(); s[d.open ? 'add' : 'delete'](id); try { localStorage.di_fichas = JSON.stringify([...s]); } catch { /* sin memoria, abre cerradas */ } });
    f.oninput = () => { dice.className = ''; dice.textContent = 'Sin guardar'; borrador[id] = { antes: borrador[id] ? borrador[id].antes : x.avance[id]?.cuando || null, ...Object.fromEntries(new FormData(f)) }; };
    f.onsubmit = async (e) => {
      e.preventDefault(); const b = f.querySelector('.boton'); b.disabled = true;
      try {
        const { avance: a } = await pide('admin/constructores', { id, antes: borrador[id] ? borrador[id].antes : x.avance[id]?.cuando || null, ...Object.fromEntries(new FormData(f)) }); x.avance[id] = a; delete borrador[id];
        const v = d.querySelector('.va'); v.innerHTML = estado(a); v.dataset.paso = a.paso; d.querySelector('.papel').innerHTML = papel(a); dice.className = ''; dice.textContent = `Guardado el ${fecha(a.cuando)} por ${a.quien}`; pinta();
      } catch (y) { dice.className = 'falla'; dice.textContent = y.message; } finally { b.disabled = false; }
    };
  });
}
// En papel salen todas abiertas; al terminar quedan como estaban
addEventListener('beforeprint', () => document.querySelectorAll('.ficha:not([open])').forEach((d) => { d.dataset.imprime = '1'; d.open = true; }));
addEventListener('afterprint', () => document.querySelectorAll('.ficha[data-imprime]').forEach((d) => { d.open = false; setTimeout(() => delete d.dataset.imprime, 200); }));
addEventListener('beforeunload', (e) => { if (Object.keys(borrador).length) e.preventDefault(); });
