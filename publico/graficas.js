// ─────────────────────────────────────────────────────────────────────────────
//  GRÁFICAS · formatos, tablas y las piezas que comparten la página de inversión y los brochures. Aquí no hay montos.
// ─────────────────────────────────────────────────────────────────────────────
export const C = { tuyo: '#d9801a', iva: '#3987e5', sueldos: '#199e70', gastos: '#9085e9', operador: '#d55181', edificio: '#1b9e9e' };
export const pesos = (x) => (x < 0 ? '−$' : '$') + Math.round(Math.abs(x)).toLocaleString('en-US'), mill = (x) => `$${(x / 1e6).toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} millones`, corto = (x) => (x < 0 ? '−' : '') + (Math.abs(x) >= 1e6 ? `$${+(Math.abs(x) / 1e6).toFixed(1)}\u00a0M` : `$${Math.round(Math.abs(x) / 1000)} mil`);
export const pct = (x, d = 0) => (x * 100).toFixed(d) + '\u00a0%', anio = (m) => Math.ceil(m / 12), plural = (n, u, v) => n + ' ' + (n === 1 ? u : v), rinde1 = (t) => (t === null ? 'Pierde casi todo' : pct(t, 1).replace('-', '−'));
export const tabla = (cab, cuerpo, pie) => `<div class="tabla${cab.length > 5 ? ' ancha' : ''}"><table><thead><tr>${cab.map((c) => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${cuerpo.map((f) => `<tr>${f.map((c, i) => i ? `<td data-t="${cab[i]}">${c}</td>` : `<th scope="row">${c}</th>`).join('')}</tr>`).join('')}</tbody>${pie ? `<tfoot><tr>${pie.map((c, i) => i ? `<td>${c}</td>` : `<th scope="row">${c}</th>`).join('')}</tr></tfoot>` : ''}</table></div>`;
export const marca = (c, t) => `<span class="llave"><i style="background:${c}"></i>${t}</span>`;
export const escala = (max, n = 4) => { const b = max / n, p = 10 ** Math.floor(Math.log10(b)), s = [1, 2, 2.5, 5, 10].find((k) => k * p >= b) * p; return Array.from({ length: Math.ceil(max / s) + 1 }, (_, i) => i * s); };
const globo = (caja, x, html) => { const g = caja.querySelector('.globo'); if (html === null) { g.hidden = true; return; } g.innerHTML = html; g.hidden = false; const w = g.offsetWidth, vis = caja.scrollLeft; g.style.left = Math.max(vis + 4, Math.min(vis + caja.clientWidth - w - 4, x - w / 2)) + 'px'; };
// `alMover` recibe un índice y devuelve [x, html]; también se recorre con las flechas del teclado
export function interactua(caja, svg, n, indice, alMover) {
  let i = -1; const guia = svg.querySelector('.guia'), pon = (k) => { i = Math.max(0, Math.min(n - 1, k)); const [x, html] = alMover(i); guia.setAttribute('x1', x); guia.setAttribute('x2', x); guia.style.display = ''; globo(caja, x, html); }, quita = () => { guia.style.display = 'none'; globo(caja, 0, null); };
  svg.onpointermove = svg.onpointerdown = (e) => pon(indice(e.clientX - svg.getBoundingClientRect().left)); svg.onpointerleave = quita; svg.onblur = quita;
  svg.onkeydown = (e) => { const p = { ArrowRight: 1, ArrowLeft: -1, PageDown: 12, PageUp: -12 }[e.key]; if (p) { e.preventDefault(); pon(i < 0 ? 0 : i + p); } };
}
// Vuelve a dibujar cuando cambia el ancho. Regresa cómo dejar de hacerlo
export function alCambiar(pinta) { let an = innerWidth; const re = () => { if (innerWidth !== an) { an = innerWidth; pinta(); } }; addEventListener('resize', re); return () => removeEventListener('resize', re); }

// ── Lo que tiene un accionista, año por año ─────────────────────────────────
// Arriba, lo que ya cobró. Abajo, lo que vale su parte ese día. La línea punteada es lo que puso.
// `s` viene de porPeso() en corrida.js: cuánto por cada peso. `monto` lo vuelve pesos
export function patrimonioDe(caja, s, monto, ancho = 0) {
  const n = s.anual.length - 1, p = s.anual.map((a) => ({ c: a.cobro * monto, v: a.vale * monto })), W = ancho || Math.max(320, caja.clientWidth), chico = W < 620, H = ancho ? 220 : chico ? 320 : 370, L = 74, B = 30, T = 16, R = 6, t = escala(Math.max(monto * 1.1, ...p.map((a) => a.c + a.v)), 5), max = t.at(-1), ab = (W - L - R) / (n + 1), an = Math.min(26, ab - (chico ? 3 : 8)), y = (v) => T + (H - T - B) * (1 - v / max);
  const col = (x, a, b, c, punta) => { const h = y(a) - y(b); if (h < 0.5) return ''; const q = punta ? Math.min(4, an / 2, h) : 0; return `<path fill="${c}" d="M${x} ${y(a)}V${y(b) + q}q0 ${-q} ${q} ${-q}h${an - 2 * q}q${q} 0 ${q} ${q}V${y(a)}z"/>`; }, hueco = max * 2 / (H - T - B), fin = p[n];
  caja.innerHTML = `<svg width="${W}" height="${H}" tabindex="0" role="img" aria-label="Pones ${pesos(monto)}. Al año ${n} ya cobraste ${pesos(fin.c)}${fin.v > 1 ? ` y tu parte vale ${pesos(fin.v)}` : ''}.">${t.map((v) => `<line class="reja" x1="${L}" x2="${W}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 10}" y="${y(v) + 5}" text-anchor="end">${v ? corto(v) : '$0'}</text>`).join('')}
    ${p.map((a, i) => { const x = L + i * ab + (ab - an) / 2; return col(x, 0, a.v, C.edificio, a.c < hueco) + (a.c >= hueco ? col(x, a.v + (a.v > hueco ? hueco : 0), a.v + a.c, C.tuyo, true) : ''); }).join('')}
    <line x1="${L}" x2="${W}" y1="${y(monto)}" y2="${y(monto)}" class="puso" stroke-width="1.5" stroke-dasharray="6 5"/>
    ${p.map((_, i) => (i === 0 || i % 5 === 0 ? `<text x="${L + (i + .5) * ab}" y="${H - 8}" text-anchor="middle">${i || 'Abre'}</text>` : '')).join('')}<line class="guia" y1="${T}" y2="${H - B}" style="display:none"/></svg><div class="globo" hidden></div>`;
  interactua(caja, caja.querySelector('svg'), n + 1, (x) => Math.floor((x - L) / ab), (i) => { const a = p[i]; return [L + (i + .5) * ab, `<b>${pesos(a.c + a.v)}</b>${i ? `Al terminar el año ${i}` : 'El día que abre'}<br>${marca(C.tuyo, 'Ya cobraste ' + pesos(a.c))}<br>${marca(C.edificio, s.debe ? 'Te falta cobrar ' + pesos(a.v) : 'Tu parte vale ' + pesos(a.v))}`]; });
}
const PLAZOS = ['Años 1 a 5', 'Años 6 a 10', 'Años 11 a 20'];
// Escribe cuánto pones y mira qué te toca. `series`: { preferente, patrimonial } o { todos }
export function calcula(caja, series, { monto = 5e6, alMover = () => {} } = {}) {
  const N = { preferente: 'Cobrar primero y salir', patrimonial: 'Quedarme con el edificio' }, ks = Object.keys(series); let k = series.patrimonial ? 'patrimonial' : ks[0];
  caja.innerHTML = `<div class="calc"><label><span>¿Cuánto pondrías?</span><input class="campo" inputmode="numeric" autocomplete="off" maxlength="15" value="${pesos(monto)}"></label>${ks.length > 1 ? `<div class="filtros" role="group" aria-label="Cómo entras">${ks.map((x) => `<button type="button" data-s="${x}">${N[x]}</button>`).join('')}</div>` : ''}</div><div class="sale" aria-live="polite"></div><p class="llaves"></p><div class="graf"></div>`;
  const g = caja.querySelector('.graf'), i = caja.querySelector('input');
  const pinta = (ancho) => {
    const s = series[k], total = s.junto + s.final; alMover(monto, k); caja.querySelectorAll('[data-s]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.s === k));
    caja.querySelector('.sale').innerHTML = `<dl class="partes">${PLAZOS.map((t, x) => `<div><dt>${t}, al mes</dt><dd>${pesos(s.alMes[x] * monto)}</dd></div>`).join('')}<div><dt>En 20 años, en total</dt><dd>${pesos(total * monto)}</dd><p>${s.debe ? 'Todo en renta. Al recuperar tu dinero y tu rendimiento, sales.' : `${pesos(s.junto * monto)} en renta y ${pesos(s.final * monto)} si el edificio se vende en el año 20.`} Rinde ${rinde1(s.tasa)} al año, estimado.</p></div></dl>`;
    caja.querySelector('.llaves').innerHTML = marca(C.tuyo, 'Lo que ya cobraste') + marca(C.edificio, s.debe ? 'Lo que te falta cobrar' : 'Lo que vale tu parte del edificio') + '<span class="llave"><i class="raya"></i>Lo que pusiste</span>'; patrimonioDe(g, s, monto, ancho);
  };
  i.oninput = () => { const v = +i.value.replace(/\D/g, ''); i.value = v ? pesos(v) : ''; if (v >= 1000 && v <= 1e10) { monto = v; pinta(); } }; i.onblur = () => { i.value = pesos(monto); };
  caja.onclick = (e) => { const b = e.target.closest('[data-s]'); if (b) { k = b.dataset.s; pinta(); } }; pinta(); return pinta;
}

// Cuántos departamentos rentados debe haber cada mes
export function ritmo(caja, l, tope, ancho = 0) {
  const W = ancho || Math.max(320, caja.clientWidth), chico = W < 620, H = ancho ? 190 : 260, L = 0, B = 30, T0 = 22, ab = (W - L) / l.length, an = Math.min(44, ab - (chico ? 6 : 16)), y = (v) => T0 + (H - T0 - B) * (1 - v / tope);
  caja.innerHTML = `<svg width="${W}" height="${H}" tabindex="0" role="img" aria-label="Departamentos rentados: ${l.map((v, i) => `mes ${i + 1}, ${v}`).join('; ')}"><line class="cero" x1="0" x2="${W}" y1="${y(0)}" y2="${y(0)}"/>${l.map((v, i) => { const x = L + i * ab + (ab - an) / 2, h = y(v); return `<path fill="${C.tuyo}" d="M${x} ${y(0)}V${h + 4}q0 -4 4 -4h${an - 8}q4 0 4 4V${y(0)}z"/><text class="t" x="${x + an / 2}" y="${h - 7}" text-anchor="middle">${v}</text><text x="${x + an / 2}" y="${H - 8}" text-anchor="middle">${chico || i ? i + 1 : 'Mes 1'}</text>`; }).join('')}<line class="guia" y1="${T0}" y2="${H - B}" style="display:none"/></svg><div class="globo" hidden></div>`;
  interactua(caja, caja.querySelector('svg'), l.length, (x) => Math.floor((x - L) / ab), (i) => [L + (i + .5) * ab, `<b>${l[i]} rentados</b>Mes ${i + 1}${i ? `, ${plural(l[i] - l[i - 1], 'más', 'más')} que el anterior` : ', al abrir'}`]);
}
