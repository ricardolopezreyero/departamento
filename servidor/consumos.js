// ─────────────────────────────────────────────────────────────────────────────
//  CONSUMOS · luz, agua e internet de cada departamento.
//  El equipo del edificio manda lo que dice cada medidor (POST /api/lecturas, con la llave del edificio) y aquí se resta y se guarda por día.
//  Ante la duda no se cobra: una lectura repetida no suma, y si un medidor de luz o de agua baja, se empieza de nuevo sin cargarle nada a nadie.
// ─────────────────────────────────────────────────────────────────────────────
import { MIDE, COBRA, diasDe, excede, mueveMes, tarifa } from '../publico/app/gasto.js';
import { DEMO, LUGARES, cual as cualEdificio, lugar } from './edificios.js';
import { esDia, local } from './turnos.js';

const json = (d, estado = 200) => new Response(JSON.stringify(d), { status: estado, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const mal = (error, estado = 400) => json({ error }, estado), iso = (t = Date.now()) => new Date(t).toISOString(), DIA = 86400000, ZONA = 6 * 3600000;
const huella = async (t) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map((x) => x.toString(16).padStart(2, '0')).join('');
const esMes = (m) => /^\d{4}-\d{2}$/.test(m || '') && esDia(m + '-01'), QUE = Object.keys(MIDE), VECINOS = 5, r1 = (n) => Math.round(n * 10) / 10;

// ── Lo que mandan los medidores ─────────────────────────────────────────────
// Si pasaron varios días sin lectura, lo gastado se reparte entre ellos: así no cae todo en un mes
export function reparte(de, hasta, cantidad) {
  const l = []; for (let t = de; t < hasta;) { const fin = Math.min(hasta, (Math.floor((t - ZONA) / DIA) + 1) * DIA + ZONA); l.push([local(t).dia, cantidad * (fin - t) / (hasta - de)]); t = fin; } return l;
}
export async function lecturas(req, env) {
  if (!(await env.LIMITE.limit({ key: 'lecturas' + (req.headers.get('cf-connecting-ip') || '') })).success) return mal('Demasiados envíos seguidos.', 429);
  const clave = /^Bearer ([\w-]{43})$/.exec(req.headers.get('authorization') || '')?.[1], q = clave && await env.DB.prepare("SELECT id FROM llaves WHERE valor = ? AND id LIKE 'lecturas:%'").bind(await huella(clave)).first(); if (!q) return mal('Llave no válida.', 401);
  const edificio = q.id.slice(9); let l; try { l = (await req.json()).lecturas; } catch { return mal('Manda JSON.'); } if (!Array.isArray(l) || !l.length || l.length > 500) return mal('Manda de 1 a 500 lecturas.');
  const n = Date.now(), malas = [], buenas = [];
  l.forEach((x, i) => {
    const t = typeof x?.cuando === 'string' && /^\d{4}-\d\d-\d\dT[\d:.]+Z$/.test(x.cuando) ? Date.parse(x.cuando) : NaN;
    const error = !LUGARES.includes(x?.depto) ? 'Ese departamento no existe.' : !QUE.includes(x.cual) ? 'Mide luz, agua, baja o sube.' : typeof x.valor !== 'number' || !Number.isFinite(x.valor) || x.valor < 0 || x.valor > 1e9 ? 'Revisa el valor.' : !(t <= n + 600000 && t >= n - 40 * DIA) ? 'Revisa la fecha.' : '';
    if (error) malas.push({ lectura: i, error }); else buenas.push({ depto: `${edificio}-${x.depto}`, cual: x.cual, valor: x.valor, t });
  });
  const { results } = await env.DB.prepare("SELECT depto, cual, valor, cuando FROM medidores WHERE depto LIKE ? || '-%'").bind(edificio).all(), antes = new Map(results.map((x) => [x.depto + x.cual, x])), van = new Map(), gasto = new Map();
  let nuevas = 0;
  for (const x of buenas.sort((a, b) => a.t - b.t)) {
    const k = x.depto + x.cual, a = van.get(k) || (antes.has(k) ? { ...antes.get(k), t: Date.parse(antes.get(k).cuando) } : null); if (a && x.t <= a.t) continue;
    nuevas++; van.set(k, { ...x, cuando: iso(x.t), antes: antes.get(k)?.cuando ?? null }); if (!a) continue;                // la primera lectura solo dice desde dónde se cuenta
    const mas = x.valor >= a.valor ? x.valor - a.valor : COBRA.includes(x.cual) ? 0 : x.valor;                                     // el contador de internet vuelve a cero cuando se reinicia el equipo
    if (mas > 0) for (const [dia, c] of reparte(a.t, x.t, mas)) { const g = `${k} ${dia}`; gasto.set(g, { depto: x.depto, cual: x.cual, dia, cantidad: (gasto.get(g)?.cantidad || 0) + c, antes: antes.get(k)?.cuando ?? null }); }
  }
  // Solo suma si la lectura anterior sigue siendo la misma: si el equipo manda dos veces lo mismo a la vez, cuenta una
  if (nuevas) await env.DB.batch([
    env.DB.prepare(`INSERT INTO consumos (depto, dia, cual, cantidad) SELECT j.value ->> 'depto', j.value ->> 'dia', j.value ->> 'cual', j.value ->> 'cantidad' FROM json_each(?) j LEFT JOIN medidores m ON m.depto = j.value ->> 'depto' AND m.cual = j.value ->> 'cual'
      WHERE m.cuando IS (j.value ->> 'antes') ON CONFLICT (depto, dia, cual) DO UPDATE SET cantidad = cantidad + excluded.cantidad`).bind(JSON.stringify([...gasto.values()])),
    env.DB.prepare(`INSERT INTO medidores (depto, cual, valor, cuando) SELECT j.value ->> 'depto', j.value ->> 'cual', j.value ->> 'valor', j.value ->> 'cuando' FROM json_each(?) j WHERE true
      ON CONFLICT (depto, cual) DO UPDATE SET valor = excluded.valor, cuando = excluded.cuando WHERE excluded.cuando > medidores.cuando`).bind(JSON.stringify([...van.values()]))]);
  return json({ ok: true, nuevas, repetidas: buenas.length - nuevas, malas });
}

// ── Lo que ve quien vive ahí ────────────────────────────────────────────────
// El departamento de muestra enseña un año inventado, y la app lo dice
const EJEMPLO = { luz: [430, 390, 420, 480, 590, 690, 748, 762, 640, 510, 410, 420], agua: [11.8, 11.2, 12, 12.9, 14, 15.1, 15.8, 15.5, 14.2, 13, 12.2, 11.9], baja: [310, 290, 335, 320, 350, 372, 410, 395, 340, 360, 350, 405], sube: [28, 25, 31, 30, 33, 30, 38, 41, 36, 35, 40, 44] };
function ejemplo(hoy) {
  const l = []; for (let i = 0, m = mueveMes(hoy.slice(0, 7), -12); i < 13; i++, m = mueveMes(m, 1)) for (let d = 1, n = diasDe(m); d <= n; d++) { const dia = `${m}-${String(d).padStart(2, '0')}`; if (dia <= hoy) for (const c of QUE) l.push({ dia, cual: c, cantidad: EJEMPLO[c][+m.slice(5) - 1] * (i ? 0.94 : 1.03) / n * (1 + Math.sin(d * 2.3) * 0.12) }); }
  return l;
}
export async function app(ruta, post, env, yo, hoy) {
  if (ruta !== 'consumos' || post) return null;
  const demo = yo.k === DEMO, mes = hoy.dia.slice(0, 7), desde = mueveMes(mes, -12) + '-01';
  const [f, c, t, p, u] = (await env.DB.batch([
    env.DB.prepare('SELECT dia, cual, cantidad FROM consumos WHERE depto = ? AND dia >= ?').bind(yo.k, desde),
    env.DB.prepare('SELECT COALESCE((SELECT inicio FROM contratos WHERE depto = ?1), (SELECT substr(MIN(alta), 1, 10) FROM residentes WHERE depto = ?1)) AS inicio').bind(yo.k),
    env.DB.prepare('SELECT * FROM tarifas WHERE edificio = ? ORDER BY mes').bind(yo.edificio),
    env.DB.prepare(`SELECT mes, cual, AVG(suma) AS n FROM (SELECT depto, substr(dia, 1, 7) AS mes, cual, SUM(cantidad) AS suma FROM consumos WHERE depto >= ?1 || '-' AND depto < ?1 || '.' AND dia >= ?2 AND cual IN ('luz', 'agua') GROUP BY 1, 2, 3 HAVING suma > 0) GROUP BY 1, 2 HAVING COUNT(*) >= ${VECINOS}`).bind(yo.edificio, desde),
    env.DB.prepare('SELECT MAX(cuando) AS cuando FROM medidores WHERE depto = ?').bind(yo.k)])).map((x) => x.results);
  const inicio = demo ? '' : c[0]?.inicio || '', filas = demo ? ejemplo(hoy.dia) : f.filter((x) => x.dia >= inicio), tarifas = demo && !t.length ? [{ mes: desde.slice(0, 7), luz: 700, agua: 20, precio_luz: 3, precio_agua: 30 }] : t;
  const suma = (m, q, hasta = '99') => { const l = filas.filter((x) => x.cual === q && x.dia.slice(0, 7) === m && x.dia.slice(8) <= hasta); return l.length ? r1(l.reduce((n, x) => n + x.cantidad, 0)) : null; };
  const todo = (m, hasta) => Object.fromEntries(QUE.map((q) => [q, suma(m, q, hasta)])), d = filas.reduce((n, x) => (x.dia > n ? x.dia : n), mes + '-01').slice(8);      // hasta qué día hay lecturas de este mes
  const meses = Array.from({ length: 13 }, (_, i) => mueveMes(mes, i - 12)).map((m) => { const v = todo(m), a = tarifa(tarifas, m); return { mes: m, ...v, incluye: { luz: a.luz, agua: a.agua }, precio: { luz: a.precio_luz, agua: a.precio_agua }, excede: Object.fromEntries(COBRA.map((q) => [q, excede(v[q], a, q)])), promedio: Object.fromEntries(COBRA.map((q) => { const n = p.find((x) => x.mes === m && x.cual === q)?.n; return [q, demo ? r1(EJEMPLO[q][+m.slice(5) - 1] * 0.97 * (m === mes ? +d / diasDe(m) : 1)) : n ? r1(n) : null]; })) }; });
  // El mes que va a la mitad se compara con los mismos días de los otros, no con meses completos
  return json({ hoy: hoy.dia, ejemplo: demo, inicio, actualizado: demo ? iso() : u[0]?.cuando || null, meses, dias: +d - (inicio.slice(0, 7) === mes ? +inicio.slice(8) - 1 : 0), corte: { mes: todo(mueveMes(mes, -1), d), anio: todo(mueveMes(mes, -12), d) } });
}

// ── El tablero ──────────────────────────────────────────────────────────────
// De luz y agua ve cada departamento, porque de ahí sale el cobro. De internet solo ve el total del edificio
export async function admin(ruta, post, req, env, url) {
  if (ruta !== 'consumos' && !ruta.startsWith('consumos/')) return null;
  const c = post ? await req.json() : null, e = await cualEdificio(env, post ? c.edificio : url.searchParams.get('edificio')); if (!e) return mal('Ese edificio no existe.', 404);
  const hoy = local().dia, mes = hoy.slice(0, 7);
  if (ruta === 'consumos' && !post) {
    const m = url.searchParams.get('mes') || mes; if (!esMes(m) || m > mes || m < mueveMes(mes, -24)) return mal('Escoge un mes de los últimos dos años.');
    const [f, v, t, r, k] = (await env.DB.batch([
      env.DB.prepare("SELECT x.depto, x.cual, SUM(x.cantidad) AS n FROM consumos x LEFT JOIN contratos c ON c.depto = x.depto WHERE x.depto >= ?1 || '-' AND x.depto < ?1 || '.' AND x.dia >= ?2 || '-01' AND x.dia <= ?2 || '-31' AND (c.inicio IS NULL OR substr(c.inicio, 1, 7) <> ?2 OR x.dia >= c.inicio) GROUP BY 1, 2").bind(e.clave, m),
      env.DB.prepare("SELECT DISTINCT depto FROM residentes WHERE depto LIKE ? || '-%'").bind(e.clave), env.DB.prepare('SELECT * FROM tarifas WHERE edificio = ? ORDER BY mes').bind(e.clave),
      env.DB.prepare("SELECT depto, cual, cuando FROM medidores WHERE depto LIKE ? || '-%'").bind(e.clave), env.DB.prepare('SELECT 1 AS hay FROM llaves WHERE id = ?').bind('lecturas:' + e.clave)])).map((x) => x.results);
    const a = tarifa(t, m), viven = new Set(v.map((x) => x.depto)), de = (d, q) => { const n = f.find((x) => x.depto === d && x.cual === q)?.n; return n === undefined ? null : r1(n); }, viejo = iso(Date.now() - 2 * DIA), cfg = await env.ACCESO.get('fideicomiso', 'json');
    const deptos = LUGARES.map((d) => { const k2 = `${e.clave}-${d}`, luz = de(k2, 'luz'), agua = de(k2, 'agua'); return { depto: d, vive: viven.has(k2), luz, agua, excede: { luz: excede(luz, a, 'luz'), agua: excede(agua, a, 'agua') } }; }), total = (q) => { const l = f.filter((x) => x.cual === q); return l.length ? r1(l.reduce((n, x) => n + x.n, 0)) : null; };
    return json({ hoy, mes: m, tarifa: { mes: a.mes || null, luz: a.luz, agua: a.agua, precio_luz: a.precio_luz, precio_agua: a.precio_agua }, contrato: { luz: cfg?.topeLuz || '', agua: cfg?.topeAgua || '' }, deptos, total: Object.fromEntries(QUE.map((q) => [q, total(q)])), llave: k.length > 0, ultima: r.reduce((n, x) => (x.cuando > n ? x.cuando : n), '') || null, callados: COBRA.map((q) => [q, r.filter((x) => x.cual === q && x.cuando < viejo).map((x) => lugar(x.depto).depto)]).filter((x) => x[1].length) });
  }
  if (ruta === 'consumos/tarifa' && post) {
    const num = (v, max) => { const t = String(v ?? '').replace(/[$,\s]/g, ''); if (!t) return null; const n = Number(t); if (!Number.isFinite(n) || n < 0 || n > max) throw new RangeError('numero'); return n; };
    if (!esMes(c.mes) || c.mes < mueveMes(mes, -2) || c.mes > mueveMes(mes, 12)) return mal('Escoge desde qué mes vale.');
    let v; try { v = [num(c.luz, 1e5), num(c.agua, 1e4), num(c.precio_luz, 1000), num(c.precio_agua, 5000)]; } catch { return mal('Hay un número que no se entiende. Revísalo.'); }
    await env.DB.prepare('INSERT OR REPLACE INTO tarifas (edificio, mes, luz, agua, precio_luz, precio_agua, cuando) VALUES (?,?,?,?,?,?,?)').bind(e.clave, c.mes, ...v, iso()).run(); return json({ ok: true });
  }
  // Una línea por departamento: 6A, luz, agua. Sustituye ese mes completo y lo reparte en sus días. Sirve para capturar a mano y para corregir
  if (ruta === 'consumos/captura' && post) {
    if (!esMes(c.mes) || c.mes > mes || c.mes < mueveMes(mes, -24)) return mal('Escoge un mes de los últimos dos años.');
    const l = String(c.texto || '').slice(0, 20000).split('\n').map((x) => x.trim()).filter(Boolean), filas = [], quita = []; if (!l.length) return mal('Pega al menos una línea.'); if (l.length > 60) return mal('Son 44 departamentos: revisa que no haya líneas de más.');
    const ini = new Map((await env.DB.prepare("SELECT depto, inicio FROM contratos WHERE depto LIKE ? || '-%'").bind(e.clave).all()).results.map((x) => [x.depto, x.inicio])), fin = c.mes === mes ? +hoy.slice(8) : diasDe(c.mes), vistos = new Set();
    for (const [i, x] of l.entries()) {
      const p = x.split(/\t|;|,\s+|,(?=\d+(?:\.\d+)?(?:,|$))|\s+/).map((y) => y.trim()), d = p[0].toUpperCase(), n = p.slice(1).map((y) => (y === '' || y === '-' ? null : Number(y)));
      if (!LUGARES.includes(d) || vistos.has(d)) return mal(`Línea ${i + 1}: ${vistos.has(d) ? `el ${d} está dos veces` : 'empieza con el departamento, por ejemplo 6A'}.`);
      if (n.length < 1 || n.length > 2 || n.some((y) => y !== null && (!Number.isFinite(y) || y < 0 || y > 1e5)) || n.every((y) => y === null)) return mal(`Línea ${i + 1}: después del ${d} van la luz y el agua, por ejemplo «${d}, 412, 12.4».`);
      vistos.add(d); const k = `${e.clave}-${d}`, i0 = ini.get(k), de = i0?.slice(0, 7) === c.mes ? Math.min(+i0.slice(8), fin) : 1;
      n.forEach((y, j) => { if (y === null) return; const q = COBRA[j]; quita.push({ k, q }); for (let z = de; z <= fin; z++) filas.push({ k, q, dia: `${c.mes}-${String(z).padStart(2, '0')}`, n: y / (fin - de + 1) }); });
    }
    await env.DB.batch([
      env.DB.prepare("DELETE FROM consumos WHERE dia >= ?1 || '-01' AND dia <= ?1 || '-31' AND (depto, cual) IN (SELECT value ->> 'k', value ->> 'q' FROM json_each(?2))").bind(c.mes, JSON.stringify(quita)),
      env.DB.prepare("INSERT INTO consumos (depto, dia, cual, cantidad) SELECT value ->> 'k', value ->> 'dia', value ->> 'q', value ->> 'n' FROM json_each(?)").bind(JSON.stringify(filas))]);
    return json({ ok: true, deptos: vistos.size });
  }
  // La llave del equipo que lee los medidores. Se enseña una sola vez; aquí solo queda su huella
  if (ruta === 'consumos/llave' && post) {
    const b = crypto.getRandomValues(new Uint8Array(32)), llave = btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    await env.DB.prepare('INSERT OR REPLACE INTO llaves (id, valor) VALUES (?, ?)').bind('lecturas:' + e.clave, await huella(llave)).run(); return json({ llave });
  }
  return mal('No existe.', 404);
}
// Dos años y un mes: alcanza para comparar cada mes con el del año anterior
export const limpieza = (env) => env.DB.prepare('DELETE FROM consumos WHERE dia < ?').bind(mueveMes(local().dia.slice(0, 7), -25) + '-01').run();
