// ─────────────────────────────────────────────────────────────────────────────
//  RESIDENTE · lo que contesta la app: elevador, códigos, visitas, gimnasio y rooftop.
//  Cada quien ve solo lo de su departamento. Del gimnasio se dice cuántos van, nunca quiénes.
// ─────────────────────────────────────────────────────────────────────────────
import { pedir, leLleva, ver, actual, cancelar, REAL } from './elevador.js';
import { existe } from '../publico/src/datos/elevador.js';
import { ciclo, enCual, esInicio, siguiente } from '../publico/app/ciclos.js';
import { estado as firmado } from './firma.js';
import { DEMO, PRIMERO, lugar, unidad } from './edificios.js';
import { partes, local, masDias, instante, esDia, leToca, terraza, proximos, ventana, cajon, GRADOS, TERRAZAS, ABRE, HORAS } from './turnos.js';

const AFORO = 12, MAX_CODIGOS = 12, FALLAS = 3, CASTIGOS = [1, 5, 30];
const json = (d, estado = 200) => new Response(JSON.stringify(d), { status: estado, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const mal = (error, estado = 400) => json({ error }, estado);
const texto = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
const iso = (t = Date.now()) => new Date(t).toISOString();

// Quién es en el edificio. El administrador que no vive aquí usa el departamento de muestra, con la ubicación del 6A
export async function residencia(env, yo) {
  const r = await env.DB.prepare('SELECT depto FROM residentes WHERE correo = ?').bind(yo.correo).first(), k = r?.depto || (yo.admin ? DEMO : ''), l = lugar(k); if (!l) return null;
  // `k` es la llave con la que se guarda lo suyo; `depto` es su lugar dentro del edificio
  return { k, ...l, nombreEdificio: (await env.DB.prepare('SELECT nombre FROM edificios WHERE clave = ?').bind(l.edificio).first())?.nombre || '', ...(r ? {} : { demo: true }) };
}

// ── Códigos ──────────────────────────────────────────────────────────────────
const OBVIOS = /^(\d)\1{3}$|^(0123|1234|2345|3456|4567|5678|6789|9876|8765|7654|6543|5432|4321|3210|2580|0852|1212|6969)$|^(19|20)\d\d$/;
const dado = () => { let n; do n = crypto.getRandomValues(new Uint32Array(1))[0]; while (n >= 4294960000); const c = String(n % 10000).padStart(4, '0'); return OBVIOS.test(c) ? dado() : c; };
const vence = (env) => env.DB.prepare('UPDATE codigos SET activo = 0 WHERE activo = 1 AND hasta <= ?').bind(iso()).run();
async function crea(env, k, tipo, nombre, desde, hasta, tope = null) {
  for (let i = 0; i < 12; i++) {                                                             // si salió uno que ya está vivo, se tira otra vez
    const c = { id: crypto.randomUUID(), tipo, nombre, codigo: dado(), desde: iso(desde), hasta: iso(hasta), usos: 0 };
    const r = await env.DB.prepare('INSERT INTO codigos (id, depto, edificio, tipo, nombre, codigo, desde, hasta, tope, creado) VALUES (?,?,?,?,?,?,?,?,?,?) ON CONFLICT DO NOTHING').bind(c.id, k, lugar(k).edificio, tipo, nombre, c.codigo, c.desde, c.hasta, tope, iso()).run();
    if (r.meta.changes) return c;
  }
  throw new Error('sin códigos libres');
}
const SIEMPRE = Date.parse('2099-01-01T00:00:00Z');
async function codigos(env, k) {
  await vence(env); const q = () => env.DB.prepare('SELECT id, tipo, nombre, codigo, desde, hasta, usos FROM codigos WHERE depto = ? AND activo = 1 ORDER BY creado DESC').bind(k).all();
  let { results } = await q(); if (!results.some((c) => c.tipo === 'casa')) { await crea(env, k, 'casa', 'Tu código', Date.now(), SIEMPRE); ({ results } = await q()); }
  return { casa: results.find((c) => c.tipo === 'casa'), otros: results.filter((c) => c.tipo !== 'casa') };
}

// ── Suscripción ──────────────────────────────────────────────────────────────
const RENTA = 55000;                                                             // la de la página, por si la corrida todavía no está guardada
// Un edificio puede tener su propia renta; si no, es la de la corrida
const rentaDeHoy = async (env, k) => (k && (await env.DB.prepare('SELECT renta FROM edificios WHERE clave = ?').bind(lugar(k).edificio).first())?.renta) || (await env.ACCESO.get('inversion', 'json'))?.renta || RENTA;
const abreContrato = async (env, k, inicio, renta) => env.DB.prepare('INSERT INTO contratos (depto, inicio, renta) VALUES (?,?,?) ON CONFLICT DO NOTHING').bind(k, inicio, renta ?? await rentaDeHoy(env, k)).run();
const leeContrato = (env, k) => env.DB.prepare('SELECT inicio, renta, hasta, aviso FROM contratos WHERE depto = ?').bind(k).first();
async function contrato(env, yo, hoy) {
  let c = await leeContrato(env, yo.k); if (!c && yo.k === DEMO) { await abreContrato(env, DEMO, ciclo(hoy.dia, -4)); c = await leeContrato(env, DEMO); }
  return c && { ...c, siguiente: siguiente(c, hoy.dia) };
}

// ── Rooftop ──────────────────────────────────────────────────────────────────
async function turnos(env, yo) {
  const hoy = local(Date.now() - 4 * 3600000).dia, mios = proximos(yo.depto, hoy, 5);       // un turno de ayer sigue vivo hasta las 4:00
  const { results } = await env.DB.prepare('SELECT * FROM rooftop WHERE dia >= ? AND (depto = ? OR tomo = ? OR (estado = ? AND depto LIKE ?))').bind(hoy, yo.k, yo.k, 'libre', yo.edificio + '-%').all();
  const fila = (dia, dueno, r) => ({ dia, de: dueno, terraza: TERRAZAS[terraza(lugar(dueno).depto, dia)], alberca: terraza(lugar(dueno).depto, dia) < 3, estado: r?.estado || 'tuyo', cedido: !!r?.tomo && r.tomo !== yo.k, grados: r?.grados || GRADOS.base });
  const propios = mios.map((d) => fila(d, yo.k, results.find((r) => r.dia === d && r.depto === yo.k)));
  const tomados = results.filter((r) => r.tomo === yo.k).map((r) => ({ ...fila(r.dia, r.depto, r), estado: 'tuyo', tomado: true }));
  const libres = results.filter((r) => r.estado === 'libre' && !r.tomo && r.depto !== yo.k && r.depto !== DEMO && yo.k !== DEMO).map((r) => fila(r.dia, r.depto, r));
  const orden = (a, b) => a.dia.localeCompare(b.dia);
  return { turnos: [...propios, ...tomados].sort(orden), libres: libres.sort(orden) };
}
const vigente = (t) => t.estado === 'tuyo' && !t.cedido;
const ahoraEnRooftop = async (env, yo) => (await turnos(env, yo)).turnos.some((t) => { const [a, b] = ventana(t.dia), n = Date.now(); return vigente(t) && n >= a && n < b; });

// ── Elevador ─────────────────────────────────────────────────────────────────
const lugares = (yo) => ({ casa: 'P' + partes(yo.depto).piso, auto: cajon(yo.depto) });
async function puede(env, yo, nivel) {
  const l = lugares(yo); if (['L', 'A', 'PQ', l.casa, l.auto].includes(nivel)) return true;
  return nivel === 'RT' && ahoraEnRooftop(env, yo);
}

export async function app(ruta, post, req, env, url, quien) {
  const r = await residencia(env, quien); if (!r) return mal('Tu cuenta todavía no tiene departamento.', 403);
  const yo = { ...quien, ...r }, hoy = local(), c = post ? await req.json() : null;

  if (ruta === 'mia') {
    const [t, u, fuera] = await Promise.all([turnos(env, yo), env.DB.prepare('SELECT nombre, tipo, cuando FROM visitas WHERE depto = ? ORDER BY cuando DESC LIMIT 1').bind(yo.k).first(), env.DB.prepare('SELECT carro FROM elevadores WHERE edificio = ? AND fuera = 1 ORDER BY carro').bind(yo.edificio).all()]);
    return json({ yo: { correo: yo.correo, nombre: yo.nombre, foto: yo.foto, admin: yo.admin }, depto: yo.depto, edificio: yo.nombreEdificio, demo: !!yo.demo, real: REAL, lugares: lugares(yo), carro: await leLleva(env, yo.edificio, yo.depto), hoy, aforo: AFORO, grados: GRADOS, turno: { abre: ABRE, horas: HORAS }, proximo: t.turnos.find(vigente) || null, ultima: u, fuera: fuera.results.map((x) => x.carro), viaje: await actual(env, yo.k) });
  }
  if (ruta === 'elevador' && !post) return json({ viaje: await actual(env, yo.k), rooftop: await ahoraEnRooftop(env, yo) });
  if (ruta === 'elevador/pedir' && post) {
    const de = String(c.de), a = String(c.a), adentro = [1, 2].includes(c.adentro) ? c.adentro : 0;
    if (!existe(de) || !existe(a) || de === a) return mal('Elige de dónde sales y a dónde vas.');
    if (!(await puede(env, yo, de)) || !(await puede(env, yo, a))) return mal([de, a].includes('RT') ? 'El rooftop se abre durante tu turno.' : 'No puedes ir a ese piso.', 403);
    if (adentro && a === lugares(yo).casa) { const suyo = await leLleva(env, yo.edificio, yo.depto); if (suyo && suyo !== adentro) return mal(`A tu casa llega el elevador ${suyo}. Está junto a este.`, 409); }
    await cancelar(env, yo.k); const v = await pedir(env, { depto: yo.k, edificio: yo.edificio, geo: yo.depto, de, a, origen: 'app', adentro });
    return v ? json({ viaje: v }) : mal('Los dos elevadores están en mantenimiento. Llama a recepción.', 503);
  }
  if (ruta === 'elevador/cancelar' && post) { await cancelar(env, yo.k); return json({ ok: true }); }

  if (ruta === 'codigos' && !post) return json(await codigos(env, yo.k));
  if (ruta === 'codigo' && post) {
    const nombre = texto(c.nombre, 40), n = Date.now(); if (nombre.length < 2) return mal(c.tipo === 'entrega' ? 'Escribe qué te van a traer.' : 'Escribe quién viene.');
    if ((await codigos(env, yo.k)).otros.length >= MAX_CODIGOS) return mal(`Puedes tener ${MAX_CODIGOS} códigos a la vez. Quita uno para crear otro.`, 409);
    if (c.tipo === 'entrega') return json({ codigo: await crea(env, yo.k, 'entrega', nombre, n, n + 3600000, 1) });
    if (c.tipo === 'visita') {
      if (!esDia(c.dia) || c.dia < hoy.dia || c.dia > masDias(hoy.dia, 60)) return mal('Elige un día entre hoy y los próximos 60.');
      return json({ codigo: await crea(env, yo.k, 'visita', nombre, instante(c.dia), instante(c.dia, 24)) });
    }
    if (c.tipo === 'rooftop') {
      const t = (await turnos(env, yo)).turnos.find((x) => x.dia === c.dia && vigente(x)); if (!t) return mal('Ese día no tienes turno.', 409);
      return json({ codigo: await crea(env, yo.k, 'rooftop', nombre, ...ventana(t.dia)) });
    }
    return mal('Elige si es visita o entrega.');
  }
  if (ruta === 'codigo/quitar' && post) { const x = await env.DB.prepare("UPDATE codigos SET activo = 0 WHERE id = ? AND depto = ? AND activo = 1 AND tipo <> 'casa'").bind(String(c.id), yo.k).run(); return x.meta.changes ? json({ ok: true }) : mal('Ese código ya no existe.', 404); }
  if (ruta === 'codigo/cambiar' && post) { await env.DB.prepare("UPDATE codigos SET activo = 0 WHERE depto = ? AND tipo = 'casa' AND activo = 1").bind(yo.k).run(); return json(await codigos(env, yo.k)); }

  if (ruta === 'contrato' && !post) return json({ hoy: hoy.dia, contrato: await contrato(env, yo, hoy), firma: await firmado(env, quien.correo) });
  if (ruta === 'contrato' && post) {
    const x = await contrato(env, yo, hoy); if (!x) return mal('Tu contrato todavía no está cargado. Pregunta en recepción.', 409);
    if (c.hasta !== null) {
      if (!esDia(c.hasta) || !esInicio(x.inicio, c.hasta)) return mal('Elige el mes completo que ya no quieres.');
      if (c.hasta <= hoy.dia || c.hasta <= x.inicio) return mal('Ese mes ya empezó. Elige uno que todavía no.', 409);
      if (enCual(x.inicio, c.hasta) > enCual(x.inicio, hoy.dia) + 36) return mal('Elige un mes de los próximos tres años.');
    }
    if (x.hasta && x.hasta <= hoy.dia) return mal('Tu contrato ya terminó. Habla con recepción para volver a empezar.', 409);
    await env.DB.prepare('UPDATE contratos SET hasta = ?, aviso = ? WHERE depto = ?').bind(c.hasta, iso(), yo.k).run(); return json({ hoy: hoy.dia, contrato: await contrato(env, yo, hoy), firma: await firmado(env, quien.correo) });
  }

  if (ruta === 'visitas' && !post) { const { results } = await env.DB.prepare('SELECT id, nombre, tipo, cuando FROM visitas WHERE depto = ? ORDER BY cuando DESC LIMIT 200').bind(yo.k).all(); return json({ visitas: results }); }
  if (ruta === 'visitas/borrar' && post) { await env.DB.prepare('DELETE FROM visitas WHERE depto = ?').bind(yo.k).run(); return json({ ok: true }); }

  if (ruta === 'gimnasio' && !post) {
    const dia = url.searchParams.get('dia') || hoy.dia; if (!esDia(dia) || dia < hoy.dia || dia > masDias(hoy.dia, 6)) return mal('Elige un día de esta semana.');
    const { results } = await env.DB.prepare('SELECT hora, SUM(personas) AS n, SUM(CASE WHEN correo = ?2 THEN personas ELSE 0 END) AS mias FROM gimnasio WHERE dia = ?1 AND (depto LIKE ?3 OR correo = ?2) GROUP BY hora').bind(dia, yo.correo, yo.edificio + '-%').all();
    const horas = Array.from({ length: 24 }, (_, h) => { const x = results.find((y) => y.hora === h); return { hora: h, van: x?.n || 0, mias: x?.mias || 0, paso: dia === hoy.dia && h < hoy.hora }; });
    return json({ dia, hoy: hoy.dia, ahora: hoy.hora, aforo: AFORO, horas });
  }
  if (ruta === 'gimnasio' && post) {
    const hora = Number(c.hora), personas = Number(c.personas ?? 1);
    if (!esDia(c.dia) || c.dia < hoy.dia || c.dia > masDias(hoy.dia, 6) || !Number.isInteger(hora) || hora < 0 || hora > 23 || (c.dia === hoy.dia && hora < hoy.hora)) return mal('Elige una hora que no haya pasado.');
    if (c.quitar === true) { await env.DB.prepare('DELETE FROM gimnasio WHERE dia = ? AND hora = ? AND correo = ?').bind(c.dia, hora, yo.correo).run(); return json({ ok: true }); }
    if (!Number.isInteger(personas) || personas < 1 || personas > 4) return mal('Puedes apartar de 1 a 4 lugares.');
    // La cuenta y el apartado van en una sola orden: dos personas no se quedan con el mismo lugar
    const x = await env.DB.prepare(`INSERT INTO gimnasio (dia, hora, correo, depto, personas) SELECT ?1, ?2, ?3, ?4, ?5
      WHERE (SELECT COALESCE(SUM(personas), 0) FROM gimnasio WHERE dia = ?1 AND hora = ?2 AND correo <> ?3 AND depto LIKE ?7) + ?5 <= ?6 AND (SELECT COUNT(*) FROM gimnasio WHERE dia = ?1 AND correo = ?3 AND hora <> ?2) < 3
      ON CONFLICT (dia, hora, correo) DO UPDATE SET personas = excluded.personas`).bind(c.dia, hora, yo.correo, yo.k, personas, AFORO, yo.edificio + '-%').run();
    if (x.meta.changes) return json({ ok: true });
    const { n } = await env.DB.prepare('SELECT COUNT(*) AS n FROM gimnasio WHERE dia = ? AND correo = ? AND hora <> ?').bind(c.dia, yo.correo, hora).first();
    return mal(n >= 3 ? 'Puedes apartar hasta tres horas por día.' : 'Esa hora ya se llenó. Elige otra.', 409);
  }

  if (ruta === 'rooftop' && !post) return json(await turnos(env, yo));
  if (ruta === 'rooftop' && post) {
    const t = await turnos(env, yo), mio = t.turnos.find((x) => x.dia === c.dia && x.de === String(c.de)), pon = (campos) => env.DB.prepare('INSERT INTO rooftop (dia, depto, estado, grados) VALUES (?1, ?2, ?3, ?4) ON CONFLICT (dia, depto) DO UPDATE SET estado = excluded.estado, grados = excluded.grados WHERE tomo IS NULL OR ?5').bind(c.dia, String(c.de), campos.estado, campos.grados, campos.tomado ? 1 : 0).run();
    if (c.accion === 'tomar') { if (!t.libres.some((l) => l.dia === c.dia && l.de === c.de)) return mal('Alguien más ya tomó ese turno.', 409); const x = await env.DB.prepare("UPDATE rooftop SET tomo = ? WHERE dia = ? AND depto = ? AND estado = 'libre' AND tomo IS NULL AND depto <> ? AND depto <> ?").bind(yo.k, String(c.dia), String(c.de), yo.k, DEMO).run(); return x.meta.changes ? json({ ok: true }) : mal('Alguien más ya tomó ese turno.', 409); }
    if (!mio || mio.cedido || ventana(mio.dia)[1] < Date.now()) return mal('Ese turno ya no es tuyo.', 409);
    if (c.accion === 'soltar') {
      await env.DB.prepare("UPDATE codigos SET activo = 0 WHERE depto = ? AND tipo = 'rooftop' AND activo = 1 AND desde = ?").bind(yo.k, iso(ventana(mio.dia)[0])).run();        // sin turno, el código de los invitados deja de servir
      if (mio.tomado) await env.DB.prepare('UPDATE rooftop SET tomo = NULL WHERE dia = ? AND depto = ? AND tomo = ?').bind(c.dia, mio.de, yo.k).run(); else await pon({ estado: 'libre', grados: mio.grados }); return json({ ok: true });
    }
    if (c.accion === 'recuperar') { const x = await env.DB.prepare('UPDATE rooftop SET estado = ? WHERE dia = ? AND depto = ? AND tomo IS NULL').bind('tuyo', c.dia, yo.k).run(); return x.meta.changes ? json({ ok: true }) : mal('Alguien más ya tomó ese turno.', 409); }
    if (c.accion === 'grados') { const g = Number(c.grados); if (!mio.alberca || !Number.isInteger(g) || g < GRADOS.min || g > GRADOS.max) return mal(`Elige entre ${GRADOS.min} y ${GRADOS.max} grados.`); await pon({ estado: mio.tomado ? 'libre' : mio.estado, grados: g, tomado: mio.tomado }); return json({ ok: true }); }
    return mal('No existe.', 404);
  }
  return mal('No existe.', 404);
}

// ── El teclado de la cabina ──────────────────────────────────────────────────
// Tres intentos malos lo cierran un minuto; si siguen, cinco, y luego media hora. Un código bueno lo deja como nuevo.
const espera = (ms) => { const m = Math.ceil(ms / 60000); return `Espera ${m === 1 ? 'un minuto' : m + ' minutos'} o toca Ayuda para hablar con recepción.`; };
// Solo contesta lo que la persona necesita ver. Nunca el piso ni el departamento
export async function cabina(ruta, post, req, env, url) {
  const deCual = (v) => String(v || PRIMERO).toUpperCase();
  if (ruta === 'estado' && !post) {
    const n = Date.now(), edificio = deCual(url.searchParams.get('edificio')), carro = Number(url.searchParams.get('carro')), v = await env.DB.prepare('SELECT * FROM viajes WHERE edificio = ? AND carro = ? AND llega <= ? AND fin > ? ORDER BY llega DESC LIMIT 1').bind(edificio, carro, n, n).first(), e = await env.DB.prepare('SELECT l.fuera, l.bloqueo, e.nombre FROM elevadores l JOIN edificios e ON e.clave = l.edificio WHERE l.edificio = ? AND l.carro = ?').bind(edificio, carro).first();
    if (!e) return mal('No existe ese elevador.', 404);
    return json({ edificio: e.nombre, viaje: v && { ...ver(v), viene: undefined, origen: v.origen, a: undefined, de: undefined, dice: v.a === 'L' ? 'Al lobby' : v.a === 'A' ? 'A amenidades' : v.a === 'PQ' ? 'Al parque' : v.a === 'RT' ? 'Al rooftop' : v.a.startsWith('E') ? 'A tu auto' : v.origen === 'app' ? 'A tu casa' : 'Vas en camino' }, fuera: !!e.fuera, bloqueado: e.bloqueo && Date.parse(e.bloqueo) > n ? Math.ceil((Date.parse(e.bloqueo) - n) / 1000) : 0 });
  }
  if (ruta === 'codigo' && post) {
    const c = await req.json(), n = Date.now(), edificio = deCual(c.edificio), carro = Number(c.carro), e = await env.DB.prepare('SELECT id, fuera, bloqueo FROM elevadores WHERE edificio = ? AND carro = ?').bind(edificio, carro).first(); if (!e) return mal('No existe ese elevador.', 404);
    if (e.fuera) return mal('Este elevador está en mantenimiento. Usa el otro.', 503);
    if (e.bloqueo && Date.parse(e.bloqueo) > n) return mal(espera(Date.parse(e.bloqueo) - n), 429);
    await vence(env);
    // Un código solo abre en su edificio. Si su puerta es la del otro elevador, se le avisa sin gastar el código
    const cual = /^\d{4}$/.test(c.codigo || '') ? await env.DB.prepare('SELECT depto, tipo FROM codigos WHERE edificio = ? AND codigo = ? AND activo = 1 AND desde <= ?').bind(edificio, c.codigo, iso()).first() : null;
    if (cual && cual.tipo !== 'rooftop') { const suyo = await leLleva(env, edificio, lugar(cual.depto).depto); if (suyo !== carro) return json({ ok: true, tipo: cual.tipo, otro: suyo }); }
    const x = cual ? await env.DB.prepare('UPDATE codigos SET usos = usos + 1, activo = CASE WHEN tope IS NOT NULL AND usos + 1 >= tope THEN 0 ELSE 1 END WHERE edificio = ? AND codigo = ? AND activo = 1 AND desde <= ? RETURNING depto, tipo, nombre').bind(edificio, c.codigo, iso()).first() : null;
    if (!x) {
      const f = await env.DB.prepare('UPDATE elevadores SET fallas = fallas + 1 WHERE id = ? RETURNING fallas').bind(e.id).first();
      if (f.fallas % FALLAS === 0) { const min = CASTIGOS[Math.min(f.fallas / FALLAS, CASTIGOS.length) - 1]; await env.DB.prepare('UPDATE elevadores SET bloqueo = ? WHERE id = ?').bind(iso(n + min * 60000), e.id).run(); return mal(espera(min * 60000), 429); }
      return mal('Ese código no abre. Revísalo con quien te lo dio.', 404);
    }
    const geo = lugar(x.depto).depto, a = x.tipo === 'rooftop' ? 'RT' : 'P' + partes(geo).piso;
    await env.DB.batch([env.DB.prepare('UPDATE elevadores SET fallas = 0 WHERE id = ?').bind(e.id), env.DB.prepare('INSERT INTO visitas (id, depto, nombre, tipo, cuando) VALUES (?,?,?,?,?)').bind(crypto.randomUUID(), x.depto, x.nombre, x.tipo, iso())]);
    const v = await pedir(env, { depto: x.depto, edificio, geo, de: 'L', a, origen: 'codigo', regresa: x.tipo === 'entrega', adentro: carro });
    return json({ ok: true, tipo: x.tipo, segundos: v ? Math.max(1, v.destino - v.sale) : 0, otro: 0 });
  }
  return mal('No existe.', 404);
}

// ── Administrador: quién vive dónde, y sacar un elevador a mantenimiento ─────
const NOHAY = 'Ese departamento no existe. Van del 1A al 11D; si hay varios edificios, di de cuál.';
export async function admin(ruta, post, req, env) {
  if (ruta === 'residentes' && !post) {
    const [r, e, c, d] = (await env.DB.batch(['SELECT correo, depto, alta FROM residentes ORDER BY correo', 'SELECT id, edificio, carro, fuera FROM elevadores ORDER BY edificio, carro', "SELECT depto, inicio, renta, hasta, aviso FROM contratos WHERE depto <> 'DEMO'", 'SELECT d.clave, d.edificio, d.depto, e.nombre FROM departamentos d JOIN edificios e ON e.clave = d.edificio ORDER BY d.edificio, d.piso, d.letra'].map((q) => env.DB.prepare(q)))).map((x) => x.results), hoy = local().dia;
    const puesto = new Map(d.map((x, i) => [x.clave, i])), orden = (x, y) => puesto.get(x.depto) - puesto.get(y.depto);
    return json({ hoy, departamentos: d, residentes: r.sort(orden), elevadores: e, contratos: c.sort(orden).map((x) => ({ ...x, siguiente: siguiente(x, hoy) })) });
  }
  if (ruta === 'contrato' && post) {
    const c = await req.json(), depto = await unidad(env, c.depto), renta = Number(c.renta); if (!depto) return mal(NOHAY);
    if (!esDia(c.inicio)) return mal('Revisa la fecha en que entró.'); if (!Number.isInteger(renta) || renta < 1 || renta > 1e6) return mal('Revisa la renta.');
    // Si se mueve el día de entrada, los meses cambian: la fecha de salida se tiene que volver a elegir
    const x = await env.DB.prepare('UPDATE contratos SET renta = ?2, hasta = CASE WHEN inicio = ?3 THEN hasta ELSE NULL END, inicio = ?3 WHERE depto = ?1').bind(depto, renta, c.inicio).run();
    return x.meta.changes ? json({ ok: true }) : mal('Ese departamento no tiene contrato.', 404);
  }
  if (ruta === 'residente' && post) {
    const c = await req.json(), correo = texto(c.correo, 120).toLowerCase(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(correo)) return mal('Revisa el correo.');
    const antes = await env.DB.prepare('SELECT depto FROM residentes WHERE correo = ?').bind(correo).first(), depto = c.quitar === true ? '' : await unidad(env, c.depto);
    if (c.quitar !== true && c.inicio && !esDia(c.inicio)) return mal('Revisa la fecha en que entra.');
    if (c.quitar === true) await env.DB.prepare('DELETE FROM residentes WHERE correo = ?').bind(correo).run();
    else { if (!depto) return mal(NOHAY); await env.DB.prepare('INSERT INTO residentes (correo, depto, alta) VALUES (?,?,?) ON CONFLICT (correo) DO UPDATE SET depto = excluded.depto, alta = excluded.alta').bind(correo, depto, iso()).run(); await abreContrato(env, depto, c.inicio || local().dia); }
    // Quien se va no deja nada abierto: si ya no queda nadie en ese departamento, se borran sus códigos, visitas, apartados y turnos
    if (antes && antes.depto !== depto) {
      const { n } = await env.DB.prepare('SELECT COUNT(*) AS n FROM residentes WHERE depto = ?').bind(antes.depto).first(); await env.DB.prepare('DELETE FROM gimnasio WHERE correo = ?').bind(correo).run();
      if (!n) await env.DB.batch(['DELETE FROM codigos WHERE depto = ?', 'DELETE FROM visitas WHERE depto = ?', 'DELETE FROM viajes WHERE depto = ?', 'DELETE FROM rooftop WHERE depto = ?', 'DELETE FROM contratos WHERE depto = ?', 'UPDATE rooftop SET tomo = NULL WHERE tomo = ?'].map((s) => env.DB.prepare(s).bind(antes.depto)));
      else await env.DB.prepare("UPDATE codigos SET activo = 0 WHERE depto = ? AND tipo = 'casa'").bind(antes.depto).run();                      // quien se fue conocía el código de siempre: cambia solo
    }
    return json({ ok: true });
  }
  if (ruta === 'elevador' && post) { const c = await req.json(), x = await env.DB.prepare('UPDATE elevadores SET fuera = ? WHERE id = ?').bind(c.fuera === true ? 1 : 0, Number(c.id)).run(); return x.meta.changes ? json({ ok: true }) : mal('No existe ese elevador.', 404); }
  return null;
}

// Cada noche se borra lo que ya no sirve
export const limpieza = (env) => env.DB.batch([
  env.DB.prepare('DELETE FROM visitas WHERE cuando < ?').bind(iso(Date.now() - 90 * 86400000)), env.DB.prepare('DELETE FROM codigos WHERE hasta < ?1 OR (activo = 0 AND creado < ?1)').bind(iso(Date.now() - 7 * 86400000)),
  env.DB.prepare('DELETE FROM viajes WHERE fin < ?').bind(Date.now() - 86400000), env.DB.prepare('DELETE FROM gimnasio WHERE dia < ?').bind(masDias(local().dia, -1)), env.DB.prepare('DELETE FROM rooftop WHERE dia < ?').bind(masDias(local().dia, -2)),
]);
