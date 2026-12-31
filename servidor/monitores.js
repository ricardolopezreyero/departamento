// ─────────────────────────────────────────────────────────────────────────────
//  MONITORES · los tres tableros de la oficina del administrador del edificio: tickets, edificio y negocio.
//  Los ve el dueño, el gerente (KV rol:<correo> = gerente) y cada pantalla de pared con su propia liga, que solo abre su tablero.
//  Cuelgan de una pared: nunca llevan nombres, correos ni pesos. La rentabilidad va en porcentaje.
//  Los sensores mandan a POST /api/sensores con la misma llave del edificio que usan los medidores.
// ─────────────────────────────────────────────────────────────────────────────
import { calculo as agua } from '../publico/src/datos/instalaciones.js';
import { calculo as luz, BATERIAS, autonomia, RED } from '../publico/src/datos/electricidad.js';
import { CALOR } from '../publico/src/datos/alberca.js';
import { AREAS, queDe, tramo } from '../publico/ayuda-datos.js';
import { LUGARES, PRIMERO, cual, lugar } from './edificios.js';
import { esDia, instante, local, masDias } from './turnos.js';

const json = (d, estado = 200, extra = {}) => new Response(JSON.stringify(d), { status: estado, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra } });
const mal = (error, estado = 400) => json({ error }, estado), iso = (t = Date.now()) => new Date(t).toISOString(), MIN = 60000, HORA = 3600000;
const huella = async (t) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map((x) => x.toString(16).padStart(2, '0')).join('');
const texto = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max), esMes = (m) => /^\d{4}-\d{2}$/.test(m || '') && esDia(m + '-01');
const nuevaClave = () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const TABLEROS = ['tickets', 'edificio', 'negocio'], GALLETA = 'di_pantalla';
const plural = (n, uno, varios) => (n === 1 ? `Un ${uno}` : `${n} ${varios}`), r1 = (n) => Math.round(n * 10) / 10;

// ── Quién mira ──────────────────────────────────────────────────────────────
// La pantalla de pared: su clave viaja en una galleta que el navegador no deja leer
export async function pantalla(req, env) {
  const m = (req.headers.get('cookie') || '').match(/(?:^|;\s*)di_pantalla=([\w-]{43})(?:;|$)/); if (!m) return null;
  return env.DB.prepare('SELECT id, edificio, tablero, vista FROM pantallas WHERE clave = ?').bind(await huella(m[1])).first();
}
async function entrar(req, env, url) {
  const clave = String((await req.json()).clave ?? ''), p = /^[\w-]{43}$/.test(clave) && await env.DB.prepare('SELECT tablero FROM pantallas WHERE clave = ?').bind(await huella(clave)).first();
  if (!p) return mal('Esta liga ya no sirve. Pide una nueva.', 401);
  return json({ tablero: p.tablero }, 200, { 'set-cookie': `${GALLETA}=${clave}; Path=/; HttpOnly; SameSite=Lax; Max-Age=34560000${url.protocol === 'https:' ? '; Secure' : ''}` });
}
export async function api(ruta, post, req, env, url, yo) {
  if (ruta === 'entrar' && post) return entrar(req, env, url);
  if (post) return mal('No existe.', 404);
  const p = yo?.gerente ? null : await pantalla(req, env); if (!yo?.gerente && !p) return mal(yo ? 'Tu cuenta no tiene acceso.' : 'Entra con tu cuenta.', yo ? 403 : 401);
  if (p && (!p.vista || Date.now() - Date.parse(p.vista) > 10 * MIN)) await env.DB.prepare('UPDATE pantallas SET vista = ? WHERE id = ?').bind(iso(), p.id).run();
  const e = p ? p.edificio : (await cual(env, url.searchParams.get('edificio') || PRIMERO))?.clave; if (!e) return mal('Ese edificio no existe.', 404);
  if (!ruta) return json({ tableros: p ? [p.tablero] : TABLEROS, pantalla: !!p });
  if (!TABLEROS.includes(ruta)) return mal('No existe.', 404); if (p && p.tablero !== ruta) return mal('Esta pantalla enseña otro tablero.', 403);
  return json({ tablero: ruta, ahora: iso(), ...await ({ tickets, edificio, negocio })[ruta](env, e, !p && url.searchParams.has('muestra')) });
}
// Antes de que viva alguien no hay nada que contar: se enseña una muestra, y el tablero lo dice
const vive = async (env, e) => (await env.DB.prepare("SELECT 1 AS si FROM contratos WHERE depto >= ?1 || '-' AND depto < ?1 || '.' LIMIT 1").bind(e).first()) !== null;
const peor = (l, bien) => l.find((x) => x.estado === 'mal') || l.find((x) => x.estado === 'ojo') || { estado: 'bien', texto: bien };

// ── 1. Tickets ──────────────────────────────────────────────────────────────
const MUESTRA_T = [['fuga', 4, 'haciendo', '7B', 0.4], ['caliente', 3, 'hoy', '3C', 2.2], ['clima', 3, 'fila', '9D', 5.5], ['internet', 2, 'nuevo', '2A', 0.3], ['otro', 2, 'hoy', 'Gimnasio', 20], ['ajuste', 1, 'nuevo', '10B', 1.1], ['lavadora', 1, 'fila', '5A', 26], ['puerta', 1, 'fila', '8C', 30], ['refrigerador', 1, 'terminado', '4D', 6], ['luz', 1, 'terminado', '11A', 9]];
async function tickets(env, e, muestra) {
  const hoy = local(), n = Date.now(); let l, mu;
  const { results } = await env.DB.prepare("SELECT que, donde, nivel, estado, depto, creado, movido FROM tickets WHERE edificio = ?1 AND (estado <> 'listo' OR movido >= ?2) ORDER BY nivel DESC, creado LIMIT 400").bind(e, iso(instante(hoy.dia))).all();
  const finge = muestra || (!results.length && !(await vive(env, e)));
  if (finge) {
    l = MUESTRA_T.map(([que, nivel, estado, donde, h]) => ({ que, nivel, estado, lugar: donde, horas: h })).sort((a, b) => b.nivel - a.nivel); mu = [{ tipo: 'sale', depto: '6C', cuando: `Hoy, ${tramo(10)}`, estado: 'pendiente' }, { tipo: 'llega', depto: '2D', cuando: `Mañana, ${tramo(13)}`, estado: 'pendiente' }];
  } else {
    l = results.map((t) => ({ que: t.que, nivel: t.nivel, estado: t.estado, lugar: AREAS.includes(t.donde) ? t.donde : lugar(t.depto).depto, horas: (n - Date.parse(t.creado)) / HORA }));
    mu = (await env.DB.prepare("SELECT depto, tipo, dia, hora, estado FROM mudanzas WHERE edificio = ? AND estado <> 'lista' AND dia BETWEEN ? AND ? ORDER BY dia, hora LIMIT 3").bind(e, hoy.dia, masDias(hoy.dia, 1)).all()).results.map((m) => ({ tipo: m.tipo, depto: lugar(m.depto).depto, cuando: `${m.dia === hoy.dia ? 'Hoy' : 'Mañana'}, ${tramo(m.hora)}`, estado: m.estado }));
  }
  const abiertos = l.filter((t) => !['terminado', 'listo'].includes(t.estado)), quieto = abiertos.filter((t) => t.estado !== 'haciendo');
  const u = quieto.filter((t) => t.nivel === 4), a = quieto.filter((t) => t.nivel === 3 && t.horas > 24), v = quieto.filter((t) => t.horas > 72);
  const cuenta = (k) => l.filter((t) => t.estado === k).length;
  return { muestra: finge, primero: peor([
    ...(u.length ? [{ estado: 'mal', texto: `${plural(u.length, 'urgente', 'urgentes')} sin empezar` }] : []), ...(a.length ? [{ estado: 'ojo', texto: `${plural(a.length, 'ticket alto lleva', 'tickets altos llevan')} más de un día` }] : []), ...(v.length ? [{ estado: 'ojo', texto: `${plural(v.length, 'ticket lleva', 'tickets llevan')} más de tres días` }] : []),
  ], abiertos.length ? 'Todo a tiempo' : 'No hay nada pendiente'),
  cuentas: [['nuevo', 'Nuevos'], ['fila', 'En fila'], ['hoy', 'Para hoy'], ['haciendo', 'Haciéndose']].map(([k, nombre]) => ({ k, nombre, n: cuenta(k) })), cerrados: cuenta('terminado') + cuenta('listo'),
  lista: abiertos.slice(0, 7).map((t) => ({ ...t, que: queDe(t.que)[1], horas: r1(t.horas) })), mas: Math.max(0, abiertos.length - 7), mudanzas: mu };
}

// ── 2. Edificio ─────────────────────────────────────────────────────────────
// Lo que puede mandar el equipo del edificio: [clave, qué es, mínimo, máximo]. Los límites de aviso son propuesta: los confirma cada ingeniero
export const SENSORES = [
  ['agua1', 'Nivel de la celda 1 de la cisterna, en %', 0, 100], ['agua2', 'Nivel de la celda 2 de la cisterna, en %', 0, 100], ['incendio', 'Nivel de la reserva contra incendio, en %', 0, 100],
  ['red', 'Luz de la calle: 1 si hay, 0 si no', 0, 1], ['demanda', 'Luz que se está usando, en kW', 0, 2000], ['bateria', 'Carga de las baterías, en %', 0, 100],
  ['presion', 'Presión a la salida de las bombas, en kg/cm²', 0, 40], ['caliente', 'Agua caliente en los tanques, en °C', 0, 100], ['alberca', 'Agua de las albercas, en °C', 0, 60],
  ['carcamo', 'Nivel del cárcamo del sótano, en %', 0, 100], ['co', 'Monóxido en los estacionamientos, en ppm', 0, 1000], ['internet', 'Internet: 1 si hay, 0 si no', 0, 1],
];
const CALLA = 15 * MIN, A = agua(), KW = Math.round(luz().total / 1000 * RED.fp), DIBUJO = [92, 84, 78, 74, 72, 80, 118, 164, 172, 150, 146, 152, 166, 171, 168, 160, 158, 172, 206, 238, 251, 236, 190, 134];
const MUESTRA_S = { agua1: 88, agua2: 84, incendio: 100, red: 1, demanda: 184, bateria: 96, presion: r1(A.bombeo), caliente: 59, alberca: 29, carcamo: 18, co: 6, internet: 1 };
export async function sensores(req, env) {
  if (!(await env.LIMITE.limit({ key: 'sensores' + (req.headers.get('cf-connecting-ip') || '') })).success) return mal('Demasiados envíos seguidos.', 429);
  const clave = /^Bearer ([\w-]{43})$/.exec(req.headers.get('authorization') || '')?.[1], q = clave && await env.DB.prepare("SELECT id FROM llaves WHERE valor = ? AND id LIKE 'lecturas:%'").bind(await huella(clave)).first(); if (!q) return mal('Llave no válida.', 401);
  const e = q.id.slice(9); let l; try { l = (await req.json()).sensores; } catch { return mal('Manda JSON.'); } if (!Array.isArray(l) || !l.length || l.length > 100) return mal('Manda de 1 a 100 sensores.');
  const n = Date.now(), buenas = new Map(), malas = [];
  l.forEach((x, i) => {
    const s = SENSORES.find((y) => y[0] === x?.id), t = x?.cuando === undefined ? n : typeof x.cuando === 'string' && /^\d{4}-\d\d-\d\dT[\d:.]+Z$/.test(x.cuando) ? Date.parse(x.cuando) : NaN;
    const error = !s ? 'Ese sensor no existe.' : typeof x.valor !== 'number' || !(x.valor >= s[2] && x.valor <= s[3]) ? `El valor va de ${s[2]} a ${s[3]}.` : !(t <= n + 5 * MIN && t >= n - 24 * HORA) ? 'Revisa la fecha.' : '';
    if (error) malas.push({ sensor: i, error }); else if (!(buenas.get(x.id)?.t > t)) buenas.set(x.id, { id: x.id, valor: x.valor, t, cuando: iso(Math.min(t, n)) });
  });
  const b = JSON.stringify([...buenas.values()].map((x) => ({ ...x, hora: x.cuando.slice(0, 13) })));
  if (buenas.size) await env.DB.batch([
    env.DB.prepare("INSERT INTO sensores (edificio, id, valor, cuando) SELECT ?1, value ->> 'id', value ->> 'valor', value ->> 'cuando' FROM json_each(?2) WHERE true ON CONFLICT (edificio, id) DO UPDATE SET valor = excluded.valor, cuando = excluded.cuando WHERE excluded.cuando >= sensores.cuando").bind(e, b),
    env.DB.prepare("INSERT INTO sensor_horas (edificio, id, hora, valor) SELECT ?1, value ->> 'id', value ->> 'hora', value ->> 'valor' FROM json_each(?2) WHERE value ->> 'id' = 'demanda' ON CONFLICT (edificio, id, hora) DO UPDATE SET valor = max(excluded.valor, sensor_horas.valor)").bind(e, b)]);
  return json({ ok: true, guardados: buenas.size, malas });
}
const horas = (n) => (n < 1 ? 'menos de una hora' : Math.floor(n) === 1 ? 'una hora' : `${Math.floor(n)} horas`), dias = (n) => (n < 1 ? horas(n * 24) : Math.floor(n) === 1 ? 'un día' : `${Math.floor(n)} días`);
// Pura: de lo que dicen los sensores a lo que se lee en la pared. `v(id)` es null si nunca llegó o si ya se quedó callado
export function leeEdificio(v, carros, hist) {
  const l = [], pon = (estado, t) => { if (estado !== 'bien') l.push({ estado, texto: t }); return estado; }, si = (x, m, o) => (x === null ? 'nada' : m(x) ? 'mal' : o(x) ? 'ojo' : 'bien'), DICE = { bien: 'Bien', ojo: 'Revisar', mal: 'Atender', nada: 'Sin señal' };
  const c1 = v('agua1'), c2 = v('agua2'), pct = c1 === null || c2 === null ? null : (c1 + c2) / 2, m3 = pct === null ? null : A.consumo * pct / 100, d = m3 === null ? null : m3 / A.diario;
  const red = v('red'), kw = v('demanda'), bat = v('bateria'), dura = bat === null ? null : autonomia() * bat / 100;
  const ci = v('incendio'), pr = v('presion'), ca = v('caliente'), al = v('alberca'), cr = v('carcamo'), co = v('co'), it = v('internet'), fuera = carros.filter((x) => x.fuera).length;
  const eLuz = si(red, (x) => x === 0, () => false), eAgua = si(d, (x) => x < 1, (x) => x < 2), eBat = si(bat, (x) => x < 20, (x) => x < 60 && red !== 0);
  const unos = [
    ['elevadores', 'Elevadores', carros.length ? `${carros.length - fuera} de ${carros.length}` : null, '', !carros.length ? 'nada' : fuera === carros.length ? 'mal' : fuera ? 'ojo' : 'bien', fuera === carros.length ? 'Los dos elevadores están fuera' : 'Un elevador está fuera'],
    ['incendio', 'Contra incendio', ci, '%', si(ci, (x) => x < 85, (x) => x < 97), 'La reserva contra incendio no está llena'],
    ['presion', 'Presión del agua', pr, 'kg/cm²', si(pr, (x) => x < A.bombeo * 0.75, (x) => x < A.bombeo * 0.9 || x > A.bombeo * 1.2), pr > A.bombeo ? 'La presión del agua está alta' : 'La presión del agua está baja'],
    ['caliente', 'Agua caliente', ca, '°C', si(ca, (x) => x < 45, (x) => x < 54), 'El agua caliente está bajando'],
    ['internet', 'Internet', it === null ? null : it ? 'Sí' : 'No', '', si(it, (x) => x === 0, () => false), 'El edificio no tiene internet'],
    ['co', 'Aire del sótano', co, 'ppm', si(co, (x) => x > 50, (x) => x > 25), co > 50 ? 'Hay monóxido en los estacionamientos' : 'Sube el monóxido en los estacionamientos'],
    ['carcamo', 'Cárcamo', cr, '%', si(cr, (x) => x > 85, (x) => x > 65), 'El cárcamo del sótano se está llenando'],
    ['alberca', 'Albercas', al, '°C', si(al, () => false, (x) => x < CALOR.min - 2 || x > CALOR.max + 1), al > CALOR.max ? 'Las albercas están muy calientes' : 'Las albercas están frías'],
  ];
  if (red === 0) pon('mal', dura === null ? 'No hay luz de la calle' : `No hay luz: las baterías dan ${horas(dura)}`);
  for (const k of ['co', 'elevadores']) { const x = unos.find((y) => y[0] === k); if (x[4] === 'mal') pon('mal', x[5]); }           // primero lo que toca a las personas
  if (eAgua === 'mal' || eAgua === 'ojo') pon(eAgua, `Queda agua para ${dias(d)}`); if (red !== 0 && (eBat === 'mal' || eBat === 'ojo')) pon(eBat, `Las baterías están al ${Math.round(bat)} %`);
  for (const x of unos) if (x[4] === 'mal' || x[4] === 'ojo') pon(x[4], x[5]);
  const eKw = si(kw, (x) => x > KW * 0.95, (x) => x > KW * 0.85); if (eKw === 'mal' || eKw === 'ojo') pon(eKw, `Se usa el ${Math.round(kw / KW * 100)} % de la luz contratada`);
  const callados = SENSORES.filter(([id]) => v(id) === null).length; if (callados) l.push({ estado: 'ojo', texto: callados === 1 ? 'Un sensor dejó de avisar' : `${callados} sensores no avisan` });
  return { primero: peor(l, 'Todo funciona'), agua: { pct: pct === null ? null : Math.round(pct), m3: m3 === null ? null : Math.round(m3), total: Math.round(A.consumo), dura: d === null ? null : dias(d), estado: eAgua, dice: DICE[eAgua] },
    luz: { red: red === null ? null : red === 1, kw: kw === null ? null : Math.round(kw), tope: KW, horas: hist, estado: eLuz === 'mal' ? 'mal' : eKw, dice: DICE[eLuz === 'mal' ? 'mal' : eKw] }, bateria: { pct: bat === null ? null : Math.round(bat), dura: dura === null ? null : horas(dura), kwh: bat === null ? null : Math.round(BATERIAS.instalados * BATERIAS.kWh * bat / 100), estado: eBat, dice: DICE[eBat] },
    otros: unos.map(([id, nombre, valor, unidad, estado]) => ({ id, nombre, valor: typeof valor === 'number' ? String(r1(valor)) : valor, unidad, estado, dice: DICE[estado] })) };
}
async function edificio(env, e, muestra) {
  const n = Date.now(), desde = iso(n - 23 * HORA).slice(0, 13), [s, c, h] = (await env.DB.batch([env.DB.prepare('SELECT id, valor, cuando FROM sensores WHERE edificio = ?').bind(e), env.DB.prepare('SELECT fuera FROM elevadores WHERE edificio = ? ORDER BY carro').bind(e), env.DB.prepare("SELECT hora, valor FROM sensor_horas WHERE edificio = ? AND id = 'demanda' AND hora >= ?").bind(e, desde)])).map((x) => x.results);
  const finge = muestra || !s.length, hora0 = local(n).hora, clave = (i) => iso(n - (23 - i) * HORA).slice(0, 13);
  const v = finge ? (k) => MUESTRA_S[k] : (k) => { const x = s.find((y) => y.id === k); return x && n - Date.parse(x.cuando) < CALLA ? x.valor : null; };
  const hist = Array.from({ length: 24 }, (_, i) => ({ h: (hora0 - 23 + i + 24) % 24, kw: finge ? (i === 23 ? MUESTRA_S.demanda : DIBUJO[(hora0 - 23 + i + 24) % 24]) : Math.round(h.find((x) => x.hora === clave(i))?.valor ?? -1) })).map((x) => ({ ...x, kw: x.kw < 0 ? null : x.kw }));
  return { muestra: finge, ...leeEdificio(v, finge ? [{ fuera: 0 }, { fuera: 0 }] : c, hist) };
}

// ── 3. Negocio ──────────────────────────────────────────────────────────────
const mesMas = (m, n) => { const d = new Date(m + '-15T00:00:00Z'); d.setUTCMonth(d.getUTCMonth() + n); return d.toISOString().slice(0, 7); }, pc = (x) => Math.round(x * 100);
async function negocio(env, e, muestra) {
  const hoy = local().dia, mes = hoy.slice(0, 7), pasado = mesMas(mes, -1);
  const [c, f, r, m] = (await env.DB.batch([
    env.DB.prepare("SELECT depto, inicio, hasta FROM contratos WHERE depto >= ?1 || '-' AND depto < ?1 || '.'").bind(e),
    env.DB.prepare("SELECT SUM(estado IN ('espera', 'invitada')) AS fila, SUM(estado IN ('recibida', 'revision', 'preaprobada', 'autorizar', 'autorizada')) AS proceso FROM solicitudes WHERE zona_clave = (SELECT zona_clave FROM edificios WHERE clave = ?1) OR (zona_clave IS NULL AND ?1 = ?2)").bind(e, PRIMERO),
    env.DB.prepare('SELECT mes, ingreso, gasto FROM resultados WHERE edificio = ? AND mes >= ? ORDER BY mes').bind(e, mesMas(mes, -12)), env.DB.prepare('SELECT ocupacion, margen FROM metas WHERE edificio = ?').bind(e)])).map((x) => x.results);
  const finge = muestra || !c.length; let vacios, salen, llegan, fila, proceso, meses, meta = m[0] || {};
  const doce = Array.from({ length: 12 }, (_, i) => mesMas(mes, i - 12));
  if (finge) { vacios = ['4B', '9C']; salen = 1; llegan = 2; fila = 17; proceso = 23; meta = { ocupacion: 0.95, margen: 0.5 }; meses = doce.map((x, i) => ({ mes: x, margen: [31, 36, 40, 43, 45, 44, 47, 49, 48, 51, 52, 54][i] })); }
  else {
    const dentro = new Set(c.filter((x) => x.inicio <= hoy && (!x.hasta || x.hasta >= hoy)).map((x) => lugar(x.depto).depto)), lim = masDias(hoy, 60);
    vacios = LUGARES.filter((x) => !dentro.has(x)); salen = c.filter((x) => x.hasta && x.hasta >= hoy && x.hasta <= lim).length; llegan = c.filter((x) => x.inicio > hoy && x.inicio <= lim).length; ({ fila, proceso } = f[0]);
    meses = doce.map((x) => { const y = r.find((z) => z.mes === x); return { mes: x, margen: y && y.ingreso > 0 ? pc((y.ingreso - y.gasto) / y.ingreso) : null }; });
  }
  const n = LUGARES.length - vacios.length, oc = pc(n / LUGARES.length), mO = meta.ocupacion ? pc(meta.ocupacion) : null, mM = meta.margen ? pc(meta.margen) : null, ult = meses.at(-1).margen, antes = meses.at(-2).margen;
  const eM = ult === null ? 'nada' : mM === null ? (ult < 0 ? 'mal' : 'bien') : ult >= mM ? 'bien' : ult >= mM - 5 ? 'ojo' : 'mal', eO = mO === null ? 'bien' : oc >= mO ? 'bien' : oc >= mO - 7 ? 'ojo' : 'mal', falta = mO === null ? 0 : Math.ceil(LUGARES.length * meta.ocupacion - 1e-9) - n;
  return { muestra: finge, primero: peor([
    ...(eM === 'mal' || eM === 'ojo' ? [{ estado: eM, texto: mM === null ? 'El mes cerró con pérdida' : `Faltan ${mM - ult} puntos para la meta de rentabilidad` }] : []),
    ...(eO === 'mal' || eO === 'ojo' ? [{ estado: eO, texto: `${falta === 1 ? 'Falta rentar un departamento' : `Faltan ${falta} departamentos por rentar`} para la meta` }] : []),
    ...(ult === null ? [{ estado: 'ojo', texto: 'Falta capturar el resultado del mes pasado' }] : []), ...(salen > (fila || 0) + llegan ? [{ estado: 'ojo', texto: 'Se van más de los que esperan' }] : []),
  ], mM !== null || mO !== null ? 'En la meta' : 'Todo en orden'),
  margen: { pct: ult, meta: mM, cambio: ult === null || antes === null ? null : ult - antes, mes: pasado, meses, estado: eM }, ocupacion: { pct: oc, rentados: n, total: LUGARES.length, meta: mO, vacios, estado: eO }, fila: { n: fila || 0, proceso: proceso || 0, salen, llegan } };
}

// ── Lo que administra el dueño ──────────────────────────────────────────────
export async function admin(ruta, post, req, env, url) {
  if (ruta !== 'monitores' && !ruta.startsWith('monitores/')) return null;
  const c = post ? await req.json() : null, e = await cual(env, post ? c.edificio : url.searchParams.get('edificio') || PRIMERO); if (!e) return mal('Ese edificio no existe.', 404);
  const hoy = local().dia, mes = hoy.slice(0, 7);
  if (ruta === 'monitores' && !post) {
    const [p, r, m, s, k, i] = (await env.DB.batch([env.DB.prepare('SELECT id, tablero, nombre, creada, vista FROM pantallas WHERE edificio = ? ORDER BY creada').bind(e.clave), env.DB.prepare('SELECT mes, ingreso, gasto FROM resultados WHERE edificio = ? ORDER BY mes DESC LIMIT 24').bind(e.clave), env.DB.prepare('SELECT ocupacion, margen FROM metas WHERE edificio = ?').bind(e.clave), env.DB.prepare('SELECT id, valor, cuando FROM sensores WHERE edificio = ?').bind(e.clave), env.DB.prepare('SELECT 1 AS hay FROM llaves WHERE id = ?').bind('lecturas:' + e.clave),
      env.DB.prepare("SELECT COUNT(*) AS n, SUM(renta) AS suma FROM contratos WHERE depto >= ?1 || '-' AND depto < ?1 || '.' AND inicio <= ?2 AND (hasta IS NULL OR hasta >= ?2)").bind(e.clave, hoy)])).map((x) => x.results);
    return json({ edificio: e.clave, pantallas: p, resultados: r, meta: m[0] || { ocupacion: null, margen: null }, llave: k.length > 0, sensores: SENSORES.map(([id, n]) => { const x = s.find((y) => y.id === id); return { id, nombre: n, valor: x?.valor ?? null, cuando: x?.cuando ?? null }; }), rentas: i[0], mes: mesMas(mes, -1), tope: mes });
  }
  const num = (v, max) => { const t = String(v ?? '').replace(/[$%,\s]/g, ''); if (!t) return null; const n = Number(t); if (!Number.isFinite(n) || n < 0 || n > max) throw new RangeError('numero'); return n; };
  if (ruta === 'monitores/pantalla' && post) {
    if (c.quitar === true) { const r = await env.DB.prepare('DELETE FROM pantallas WHERE id = ? AND edificio = ?').bind(String(c.id), e.clave).run(); return r.meta.changes ? json({ ok: true }) : mal('Esa pantalla ya no está.', 404); }
    const nombre = texto(c.nombre, 40); if (!TABLEROS.includes(c.tablero)) return mal('Escoge qué tablero enseña.'); if (!nombre) return mal('Ponle un nombre a la pantalla.');
    if ((await env.DB.prepare('SELECT COUNT(*) AS n FROM pantallas WHERE edificio = ?').bind(e.clave).first()).n >= 20) return mal('Son demasiadas pantallas. Quita las que ya no se usan.');
    const clave = nuevaClave(); await env.DB.prepare('INSERT INTO pantallas (id, edificio, tablero, nombre, clave, creada) VALUES (?,?,?,?,?,?)').bind(crypto.randomUUID(), e.clave, c.tablero, nombre, await huella(clave), iso()).run(); return json({ clave, tablero: c.tablero });
  }
  if (ruta === 'monitores/meta' && post) {
    let v; try { v = [num(c.ocupacion, 100), num(c.margen, 100)].map((x) => (x === null || x === 0 ? null : x / 100)); } catch { return mal('Las metas van de 1 a 100.'); }
    await env.DB.prepare('INSERT OR REPLACE INTO metas (edificio, ocupacion, margen) VALUES (?,?,?)').bind(e.clave, ...v).run(); return json({ ok: true });
  }
  if (ruta === 'monitores/mes' && post) {
    if (!esMes(c.mes) || c.mes >= mes || c.mes < mesMas(mes, -24)) return mal('Escoge un mes que ya haya terminado, de los últimos dos años.');
    if (c.quitar === true) { await env.DB.prepare('DELETE FROM resultados WHERE edificio = ? AND mes = ?').bind(e.clave, c.mes).run(); return json({ ok: true }); }
    let v; try { v = [num(c.ingreso, 1e9), num(c.gasto, 1e9)]; } catch { return mal('Hay un número que no se entiende. Revísalo.'); } if (!v[0] || v[1] === null) return mal('Escribe lo que se cobró y lo que se gastó.');
    await env.DB.prepare('INSERT OR REPLACE INTO resultados (edificio, mes, ingreso, gasto, cuando) VALUES (?,?,?,?,?)').bind(e.clave, c.mes, ...v, iso()).run(); return json({ ok: true });
  }
  return mal('No existe.', 404);
}
export const limpieza = (env) => env.DB.prepare('DELETE FROM sensor_horas WHERE hora < ?').bind(iso(Date.now() - 8 * 24 * HORA).slice(0, 13)).run();
