// ─────────────────────────────────────────────────────────────────────────────
//  MONITORES · tres tableros de pared. Se ponen al día solos cada 15 segundos.
//  Si se cae la conexión lo dicen: un dato viejo nunca se queda en la pared como si fuera de ahora.
// ─────────────────────────────────────────────────────────────────────────────
import { esc } from '/forma.js';
import { NIVELES } from '/ayuda-datos.js';
const M = document.querySelector('#m'), N = { tickets: 'Tickets', edificio: 'Edificio', negocio: 'Negocio' }, MUESTRA = new URLSearchParams(location.search).has('muestra') ? '?muestra' : '';
const CEL = matchMedia('(max-width: 900px), (max-aspect-ratio: 1/1)');
const DIBUJO = { bien: '<circle cx="12" cy="12" r="10"/><path d="M7.500 12.500l3 3 6-6.500"/>', ojo: '<path d="M12 3L22 20.500H2zM12 10v4.500M12 17.500h.01"/>', mal: '<circle cx="12" cy="12" r="10"/><path d="M12 6.500V13M12 17h.01"/>' };
const num = (v, u = '') => (v === null ? '<p class="num">—</p>' : `<p class="num">${v}${u && `<small>${u}</small>`}</p>`), est = (e, t) => `<span class="est ${e}">${t}</span>`;
const lleva = (h) => (h < 1 ? `${Math.max(1, Math.round(h * 60))} min` : h < 24 ? `${Math.floor(h)} h` : Math.floor(h / 24) === 1 ? '1 día' : `${Math.floor(h / 24)} días`), hora = (h) => `${h % 12 || 12} ${h < 12 ? 'a.m.' : 'p.m.'}`;
const DONDE = { nuevo: 'Sin ver', fila: 'En fila', hoy: 'Para hoy', haciendo: 'Haciéndose' }, mesDe = (m, largo) => new Date(m + '-15T12:00:00Z').toLocaleDateString('es-MX', { month: largo ? 'long' : 'short', timeZone: 'UTC' }).replace('.', '');

const VER = {
  tickets: (d) => `<section class="panel">${d.lista.length ? `<ol class="cola">${d.lista.map((t) => `<li><span class="niv n${t.nivel}">${NIVELES[t.nivel]}</span><b>${esc(t.que)}</b><span>${esc(t.lugar)}</span><span>${DONDE[t.estado]}</span><span class="t">${lleva(t.horas)}</span></li>`).join('')}</ol>${d.mas ? `<p class="cerr">Y ${d.mas} más en el tablero del personal</p>` : ''}` : '<p class="vacio">Cuando alguien pida ayuda, aparece aquí.</p>'}</section>
    <div class="lado"><section class="panel"><div class="cuentas">${d.cuentas.map((c) => `<div>${num(c.n)}<p>${c.nombre}</p></div>`).join('')}</div><p class="cerr">${d.cerrados === 1 ? 'Uno terminado' : `${d.cerrados} terminados`}</p></section>
      <section class="panel mud"><h2>Mudanzas</h2>${d.mudanzas.length ? `<ul>${d.mudanzas.slice(0, 2).map((m) => `<li><b>${m.tipo === 'sale' ? 'Se va' : 'Llega'} el ${esc(m.depto)}</b><span>${m.estado === 'curso' ? 'En este momento' : esc(m.cuando)}</span></li>`).join('')}</ul>` : '<p class="vacio">Ninguna hoy ni mañana</p>'}</section></div>`,

  edificio: (d) => `<div class="tres">
      <section class="panel"><h2>Agua ${est(d.agua.estado, d.agua.dice)}</h2>${num(d.agua.pct, '%')}<p class="dice">${d.agua.pct === null ? 'La cisterna no avisa' : `${d.agua.m3} de ${d.agua.total} m³, para ${d.agua.dura}`}</p><div class="dibujo"><div class="tanque ${d.agua.estado}" role="img" aria-label="Nivel de la cisterna"><i style="height:${d.agua.pct ?? 0}%"></i></div></div></section>
      <section class="panel"><h2>Luz ${est(d.luz.estado, d.luz.dice)}</h2>${num(d.luz.kw, 'kW')}<p class="dice">${d.luz.red === null ? 'No sabemos si hay luz de la calle' : d.luz.red ? 'Llega de la calle' : 'Sale de las baterías'}</p><div class="dibujo">${curva(d.luz.horas)}</div></section>
      <section class="panel"><h2>Baterías ${est(d.bateria.estado, d.bateria.dice)}</h2>${num(d.bateria.pct, '%')}<p class="dice">${d.bateria.pct === null ? 'Las baterías no avisan' : `Si se va la luz, dan ${d.bateria.dura}`}</p><div class="dibujo"><div class="pila ${d.bateria.estado}" role="img" aria-label="Carga de las baterías">${Array.from({ length: 10 }, (_, i) => `<i${(d.bateria.pct ?? 0) > i * 10 + 4 ? ' class="si"' : ''}></i>`).join('')}</div></div></section></div>
    <div class="ocho">${d.otros.map((o) => `<div><h2>${o.nombre}</h2><p>${o.valor ?? '—'}${o.unidad && o.valor !== null ? `<small>${o.unidad}</small>` : ''}</p>${est(o.estado, o.dice)}</div>`).join('')}</div>`,

  negocio: (d) => { const m = d.margen, o = d.ocupacion, f = d.fila, ed = { bien: 'En la meta', ojo: 'Cerca', mal: 'Lejos', nada: 'Sin dato' };
    return `<section class="panel renta"><h2>Rentabilidad ${m.meta === null && m.estado !== 'nada' ? '' : est(m.estado, ed[m.estado])}</h2>
      <div class="cabeza">${num(m.pct, '%')}<p>${m.pct === null ? `Falta capturar ${mesDe(m.mes, true)}` : `<b>De cada $100 de renta, quedan $${m.pct}</b><br>${mesDe(m.mes, true).replace(/^./, (x) => x.toUpperCase())}${m.cambio ? `, ${Math.abs(m.cambio)} ${Math.abs(m.cambio) === 1 ? 'punto' : 'puntos'} ${m.cambio > 0 ? 'más' : 'menos'} que el mes anterior` : ''}`}</p></div><div class="barras">${barras(m)}</div></section>
    <div class="derecha"><section class="panel"><h2>Ocupación ${o.meta === null ? '' : est(o.estado, ed[o.estado])}</h2><div class="ocupa"><div>${num(o.pct, '%')}<p class="dice">${o.rentados} de ${o.total} rentados${o.meta === null ? '' : `. Meta: ${o.meta} %`}</p>${o.vacios.length && o.vacios.length < 6 ? `<p class="dice">Libres: ${o.vacios.join(', ')}</p>` : ''}</div><div class="torre" role="img" aria-label="${o.rentados} de ${o.total} departamentos rentados">${Array.from({ length: 44 }, (_, i) => `${11 - Math.floor(i / 4)}${'ABCD'[i % 4]}`).map((x) => `<i${o.vacios.includes(x) ? ' class="no"' : ''}></i>`).join('')}</div></div></section>
      <section class="panel"><h2>Lista de espera</h2><div class="espera">${num(f.n)}<ul class="dice"><li>${f.proceso === 1 ? 'Una solicitud en proceso' : `${f.proceso} solicitudes en proceso`}</li><li>En 60 días: ${f.llegan === 1 ? 'llega 1' : `llegan ${f.llegan}`}, ${f.salen === 1 ? 'se va 1' : `se van ${f.salen}`}</li></ul></div></section></div>`; },
};
// Las últimas 24 horas. Donde no hubo señal queda el hueco: no se inventa la línea
function curva(l) {
  const v = l.filter((x) => x.kw !== null); if (!v.length) return ''; const W = CEL.matches ? 460 : 1060, H = 230, top = Math.max(...v.map((x) => x.kw)) * 1.12 || 1, x = (i) => 8 + i * (W - 16) / 23, y = (k) => H - 40 - k / top * (H - 56);
  const tramos = []; l.forEach((p, i) => { if (p.kw === null) return; if (i && l[i - 1].kw !== null) tramos.at(-1).push([x(i), y(p.kw)]); else tramos.push([[x(i), y(p.kw)]]); }); const u = l.at(-1);
  return `<svg class="curva" viewBox="0 0 ${W} ${H}" role="img" aria-label="Luz usada en las últimas 24 horas">${tramos.map((t) => { const p = t.map((q) => q.map((n) => n.toFixed(1)).join(' ')).join('L'); return `<path d="M${p}L${t.at(-1)[0].toFixed(1)} ${H - 40}L${t[0][0].toFixed(1)} ${H - 40}Z" fill="#6fa8ff" opacity=".18"/><path d="M${p}" fill="none" stroke="#6fa8ff" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>`; }).join('')}${u.kw !== null ? `<circle cx="${x(23)}" cy="${y(u.kw)}" r="8" fill="#fff"/>` : ''}<path d="M0 ${H - 40}H${W}" stroke="#465064" stroke-width="2"/>${[0, 8, 16].map((i) => `<text x="${x(i)}" y="${H - 6}"${i ? ' text-anchor="middle"' : ''}>${hora(l[i].h)}</text>`).join('')}<text x="${W}" y="${H - 6}" text-anchor="end">Ahora</text></svg>`;
}
// Doce meses y la meta. Verde llega, ámbar está a cinco puntos, rojo no llega: igual que en los reportes
function barras(m) {
  const W = CEL.matches ? 620 : 1000, H = 360, v = m.meses.map((x) => x.margen).filter((x) => x !== null), top = Math.max(10, m.meta ?? 0, ...v) * 1.18, y0 = H - 48, y = (k) => y0 - Math.max(0, k) / top * (y0 - 34), a = W / 12, pinta = (k) => (m.meta === null ? '#6fa8ff' : k >= m.meta ? '#4cc38a' : k >= m.meta - 5 ? '#ffc233' : '#ff5a4f');
  return `<svg class="curva" viewBox="0 0 ${W} ${H}" role="img" aria-label="Rentabilidad de los últimos doce meses">${m.meses.map((x, i) => { const cx = i * a + a / 2; return `${x.margen === null ? `<path d="M${cx - 14} ${y0 - 3}h28" stroke="#465064" stroke-width="4"/>` : `<rect x="${cx - a * 0.33}" y="${y(x.margen)}" width="${a * 0.66}" height="${Math.max(3, y0 - y(x.margen))}" rx="6" fill="${pinta(x.margen)}"/><text x="${cx}" y="${y0 - y(x.margen) > 44 ? y0 - 16 : y(x.margen) - 10}" text-anchor="middle" style="fill:${y0 - y(x.margen) > 44 ? '#0b0c10' : '#f1f3f6'};font-weight:700">${x.margen}</text>`}<text x="${cx}" y="${H - 10}" text-anchor="middle">${mesDe(x.mes)}</text>`; }).join('')}<path d="M0 ${y0}H${W}" stroke="#465064" stroke-width="2"/>${m.meta === null ? '' : `<path d="M0 ${y(m.meta)}H${W}" stroke="#fff" stroke-width="3" stroke-dasharray="10 8"/><text x="0" y="${y(m.meta) - 12}" style="fill:#fff;font-weight:600;paint-order:stroke;stroke:#14161c;stroke-width:10px">Meta: ${m.meta} %</text>`}</svg>`;
}

// ── Al día ──────────────────────────────────────────────────────────────────
let datos = null, bueno = 0, puede = Object.keys(N), pared = false, vuelta = 0;
const cual = () => { const k = location.hash.slice(1); return puede.includes(k) ? k : puede[0]; };
const reloj = () => { const t = M.querySelector('time'); if (!t) return; const h = new Date(); t.innerHTML = `<small>${h.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' }).replace(/^./, (x) => x.toUpperCase()).replace(',', '')}</small>${h.toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit', hour12: true })}`;
  const c = M.querySelector('.corte'), viejo = Date.now() - bueno > 60000; c.hidden = !viejo; if (viejo) c.textContent = `Sin conexión desde las ${new Date(bueno).toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit', hour12: true })}`; };
function pinta() {
  const k = cual(); if (!datos || datos.tablero !== k) return; document.title = N[k] + ' · Monitores'; M.className = k;
  M.innerHTML = `<header class="arriba">${pared ? `<h1>${N[k]}</h1>` : `<nav aria-label="Tableros">${puede.map((x) => `<a href="#${x}"${x === k ? ' aria-current="page"' : ''}>${N[x]}</a>`).join('')}</nav>`}${datos.muestra ? '<span class="aviso">Números de ejemplo</span>' : ''}<span class="aviso corte" role="status" hidden></span><time></time></header>
    <p class="primero ${datos.primero.estado}"><svg viewBox="0 0 24 24" aria-hidden="true">${DIBUJO[datos.primero.estado]}</svg>${esc(datos.primero.texto)}</p><main class="cuerpo">${VER[k](datos)}</main>`; reloj();
}
async function trae() {
  const mia = ++vuelta, k = cual(); let r; try { r = await fetch(`/api/monitores/${k}${MUESTRA}`, { signal: AbortSignal.timeout(12000) }); } catch { return reloj(); }
  if (r.status === 401 || r.status === 403) return location.reload(); if (!r.ok || mia !== vuelta) return reloj();
  datos = await r.json(); bueno = Date.now(); pinta();
}
try { const r = await fetch('/api/monitores'); if (r.status === 401 || r.status === 403) location.reload(); else if (r.ok) ({ tableros: puede, pantalla: pared } = await r.json()); } catch { /* sin red: `trae` lo vuelve a intentar */ }
bueno = Date.now(); await trae(); addEventListener('hashchange', trae); CEL.onchange = pinta; setInterval(trae, 15000); setInterval(reloj, 5000);
// La pantalla no se duerme, y una vez al día vuelve a cargar para tomar lo que haya cambiado
const despierta = () => { if (!document.hidden) navigator.wakeLock?.request('screen').catch(() => {}); }; despierta(); document.addEventListener('visibilitychange', () => { despierta(); if (!document.hidden) trae(); });
const nacio = Date.now(); setInterval(() => { if (Date.now() - nacio > 20 * 3600000 && new Date().getHours() === 4) fetch('/monitores', { method: 'HEAD' }).then((r) => r.ok && location.reload()).catch(() => {}); }, 600000);
