// ─────────────────────────────────────────────────────────────────────────────
//  SELECCIÓN · quién puede vivir aquí, y en qué orden se le ofrece un departamento
//
//    recibida ─precalifica→ revision ─preaprobar→ preaprobada ─manda su expediente→ autorizar ─autorizar→ autorizada ─firma y paga→ espera
//    espera ─hay departamento→ invitada ─escoge→ acepta ─entrega→ vive
//    autorizada: firma su contrato de renta en su liga personal (servidor/firma.js) y paga su cuota de ingreso, si hay un departamento libre. Sin su firma no paga, no escoge y no se le entrega
//    invitada: la app le aparta un departamento, en el orden en que pagaron, y le deja escoger ese o cualquier otro que esté libre en su zona
//    invitada ─lo deja pasar, o no contesta en 72 horas→ espera, con el mismo lugar; el departamento pasa a quien sigue
//    «pedir» regresa un paso con una nota que sí ve. «cerrar» se puede desde cualquiera, con un motivo escrito; «reabrir» lo regresa a donde iba
//
//  La fila es por zona: si en una zona hay varios edificios, quien paga escoge entre los departamentos libres de todos ellos.
//
//  Cada cambio dice de qué estado sale: si dos personas aprietan al mismo tiempo, solo entra una. Todo queda en `historial`.
//  Un motivo para cerrar siempre es algo que se puede comprobar. Lo que la ley no deja usar (apariencia, religión, estado civil,
//  embarazo, orientación, salud, opiniones…; LFPED, artículo 1, fracción III) no está en la lista, y no se agrega.
// ─────────────────────────────────────────────────────────────────────────────
import { ADULTOS, FOTOS, HORAS, INGRESOS, PAGA, claveZona } from '../publico/etapas.js';
import { PROVEEDOR, proveedor } from './pago.js';
import * as residente from './residente.js';
import * as firma from './firma.js';
import { LUGARES, cual, enOrden, ofrecidos, uno } from './edificios.js';
import { esDia } from './turnos.js';

export const MOTIVOS = { ingresos: 'Los ingresos no alcanzan para la renta', datos: 'Los datos no coinciden o no se pudieron comprobar', falta: 'No mandó lo que le pedimos', uso: 'Lo quiere para algo que no es vivir ahí', caben: 'Son más personas de las que caben', rentas: 'Debe rentas o dañó un lugar anterior, comprobado', retiro: 'Ya no le interesa', zona: 'No vamos a abrir en su zona' };
const AVISAR = ['preaprobada', 'autorizada', 'invitada'], EN_FILA = "('espera','invitada','acepta','vive')", AVISO = '2026-12-29.1';
const json = (d, estado = 200) => new Response(JSON.stringify(d), { status: estado, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const mal = (error, estado = 400) => json({ error }, estado), YA = 'Esta solicitud ya cambió. Vuelve a cargar la página.', FIRMA = 'Primero firma tu contrato. La liga está en «Mi solicitud».', cuenta = (s) => s.cuenta || s.correo;
const texto = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max), iso = (t = Date.now()) => new Date(t).toISOString(), lee = (t) => { try { return JSON.parse(t) || null; } catch { return null; } };

const anota = (env, id, quien, estado, detalle = '') => env.DB.prepare('INSERT INTO historial (solicitud, cuando, quien, estado, detalle) VALUES (?,?,?,?,?)').bind(id, iso(), quien, estado, detalle || null).run();
// El único camino para cambiar de estado
async function pasa(env, id, de, a, quien, campos = {}, detalle = '') {
  const c = Object.entries(campos), hoy = iso();
  const r = await env.DB.prepare(`UPDATE solicitudes SET estado = ?2, desde = ?3, actualizada = ?3, avisada = NULL${c.map(([k], i) => `, ${k} = ?${i + 4}`).join('')} WHERE id = ?1 AND estado IN (${de.map((e) => `'${e}'`).join(',')})`).bind(id, a, hoy, ...c.map((x) => x[1])).run();
  if (!r.meta.changes) return false; await anota(env, id, quien, a, detalle); return true;
}

// ── La fila ─────────────────────────────────────────────────────────────────
const LLAVE = "v.edificio || '-' || v.depto", NOMBRE = "e.nombre || ' ' || v.depto";      // «SL01-6A» y «<nombre del edificio> 6A»
const PAGO = "EXISTS (SELECT 1 FROM pagos p WHERE p.solicitud = s.id AND p.estado = 'pagado' AND p.proveedor = ?)";
// Vence lo que nadie contestó y ofrece cada departamento libre a quien sigue. Se puede llamar las veces que sea
// Quien no escoge esta vez no recibe enseguida otro de los que ya vio: espera al siguiente que se abra, o vuelve a escoger cuando quiera (`mia/escoger`)
const descansa = (env, id, estado) => env.DB.prepare("INSERT OR IGNORE INTO ofertas (id, vacante, solicitud, creada, estado) SELECT lower(hex(randomblob(16))), v.id, s.id, ?2, ?3 FROM vacantes v JOIN solicitudes s ON s.id = ?1 AND s.zona_clave = v.zona_clave WHERE v.estado = 'abierta'").bind(id, iso(), estado).run();
export async function avanza(env) {
  const hoy = iso(), { results: v } = await env.DB.prepare("SELECT o.id, o.solicitud FROM ofertas o WHERE o.estado = 'abierta' AND o.vence IS NOT NULL AND o.vence < ?").bind(hoy).all();
  for (const o of v) { const r = await env.DB.prepare("UPDATE ofertas SET estado = 'vencio' WHERE id = ? AND estado = 'abierta'").bind(o.id).run(); if (r.meta.changes) { await descansa(env, o.solicitud, 'vencio'); await pasa(env, o.solicitud, ['invitada'], 'espera', 'la app', {}, `No escogió en ${HORAS} horas. Conserva su lugar`); } }
  const { results: libres } = await env.DB.prepare(`SELECT v.id, v.zona_clave, ${NOMBRE} AS nombre FROM vacantes v JOIN edificios e ON e.clave = v.edificio WHERE v.estado = 'abierta' AND NOT EXISTS (SELECT 1 FROM ofertas o WHERE o.vacante = v.id AND o.estado IN ('abierta','aceptada')) ORDER BY v.creada, v.rowid`).all();
  for (const x of libres) {
    const id = crypto.randomUUID();
    // Todo junto: o la persona queda invitada con su oferta, o no pasa nada
    const [, r] = await env.DB.batch([
      env.DB.prepare(`INSERT INTO ofertas (id, vacante, solicitud, creada) SELECT ?1, ?2, s.id, ?3 FROM solicitudes s WHERE s.estado = 'espera' AND s.zona_clave = ?4 AND ${PAGO.replace('?', '?5')}
        AND NOT EXISTS (SELECT 1 FROM ofertas o WHERE o.vacante = ?2 AND (o.solicitud = s.id OR o.estado IN ('abierta','aceptada'))) AND EXISTS (SELECT 1 FROM vacantes WHERE id = ?2 AND estado = 'abierta') ORDER BY s.lugar, s.id LIMIT 1`).bind(id, x.id, hoy, x.zona_clave, PROVEEDOR),
      env.DB.prepare("UPDATE solicitudes SET estado = 'invitada', desde = ?2, actualizada = ?2, avisada = NULL WHERE estado = 'espera' AND id = (SELECT solicitud FROM ofertas WHERE id = ?1)").bind(id, hoy)]);
    if (r.meta.changes) await anota(env, (await env.DB.prepare('SELECT solicitud FROM ofertas WHERE id = ?').bind(id).first()).solicitud, 'la app', 'invitada', `Le toca el ${x.nombre}`);
  }
}
const numero = async (env, s) => (s.estado !== 'espera' || !s.lugar ? null : (await env.DB.prepare("SELECT COUNT(*) AS n FROM solicitudes WHERE zona_clave = ?1 AND estado IN ('espera','invitada') AND (lugar < ?2 OR (lugar = ?2 AND id <= ?3))").bind(s.zona_clave, s.lugar, s.id).first()).n);
const oferta = (env, id) => env.DB.prepare(`SELECT o.id, o.vence, o.estado, v.depto, v.zona, v.id AS vacante, v.edificio, ${LLAVE} AS clave, ${NOMBRE} AS nombre FROM ofertas o JOIN vacantes v ON v.id = o.vacante JOIN edificios e ON e.clave = v.edificio WHERE o.solicitud = ? AND o.estado IN ('abierta','aceptada')`).bind(id).first();
// Los departamentos abiertos de una zona que nadie tiene apartados ni escogidos
const libres = async (env, zona) => (await env.DB.prepare(`SELECT ${LLAVE} AS clave FROM vacantes v WHERE v.estado = 'abierta' AND v.zona_clave = ? AND NOT EXISTS (SELECT 1 FROM ofertas o WHERE o.vacante = v.id AND o.estado IN ('abierta','aceptada'))`).bind(zona || '').all()).results.map((x) => x.clave);
const pagado = async (env, id) => !!(await env.DB.prepare("SELECT 1 AS si FROM pagos WHERE solicitud = ? AND estado = 'pagado' AND proveedor = ?").bind(id, PROVEEDOR).first());

// Lo que ve quien solicita: nunca la nota ni el motivo
export async function publica(env, s) {
  if (!s) return null;
  const acepto = firma.ACEPTADOS.includes(s.estado), escoge = ['autorizada', 'espera', 'invitada'].includes(s.estado);
  const [a, o, n, si, c, l, lib] = await Promise.all([env.DB.prepare('SELECT id, persona, tipo FROM archivos WHERE solicitud = ? ORDER BY subido').bind(s.id).all(), oferta(env, s.id), numero(env, s), pagado(env, s.id), firma.estado(env, cuenta(s)), acepto ? firma.ligas(env, [s.id]) : {}, escoge ? libres(env, s.zona_clave) : []]);
  // Los edificios que puede elegir al precalificar, o los de los departamentos que está viendo. La dirección, solo la del que ya escogió
  const hay = new Set([...lib, ...(o ? [o.clave] : [])].map((x) => x.split('-')[0])), suyo = ['acepta', 'vive'].includes(s.estado) && (o || await dondeVive(env, s));
  const eds = s.estado === 'recibida' ? await ofrecidos(env) : (await Promise.all([...hay].map((k) => uno(env, k)))).map((e) => ({ clave: e.clave, nombre: e.nombre, zona: e.zona, ciudad: e.ciudad, entrega: e.entrega, renta: e.renta })), casa = suyo && await uno(env, suyo.edificio);
  return { folio: s.folio, creada: s.creada, nombre: s.nombre, correo: s.correo, telefono: s.telefono, ciudad: s.ciudad, personas: s.personas, mudanza: s.mudanza, mensaje: s.mensaje, estado: s.estado, zona: s.zona, prec: lee(s.prec), expediente: lee(s.expediente), pide: s.pide || '', archivos: a.results, numero: n, pagado: si, contrato: { ...c, liga: l[s.id] || '' }, disponibles: lib.length, edificios: eds,
    casa: casa ? { clave: suyo.clave, depto: suyo.depto, nombre: suyo.nombre, direccion: casa.direccion || `${casa.zona}, ${casa.ciudad}`, entrega: casa.entrega } : null,
    // El que tiene apartado y los demás que están libres: escoge cualquiera
    oferta: o && { id: o.id, clave: o.clave, depto: o.depto, nombre: o.nombre, zona: o.zona, vence: o.vence, estado: o.estado, libres: o.estado === 'abierta' ? enOrden([o.clave, ...lib]) : [] } };
}
const dondeVive = (env, s) => env.DB.prepare("SELECT d.clave, d.edificio, d.depto, e.nombre || ' ' || d.depto AS nombre FROM residentes r JOIN departamentos d ON d.clave = r.depto JOIN edificios e ON e.clave = d.edificio WHERE r.correo = ?").bind(cuenta(s)).first();

// ── Archivos ────────────────────────────────────────────────────────────────
// Una foto de celular trae dentro dónde y cuándo se tomó. Se quita todo lo que no es imagen antes de guardarla
export function sinDatos(b) {
  if (b[0] !== 0xff || b[1] !== 0xd8 || b[2] !== 0xff) return null;
  const trozos = [b.subarray(0, 2)]; let i = 2, imagen = false;
  while (i + 4 <= b.length) {
    if (b[i] !== 0xff) return null; const m = b[i + 1]; if (m === 0xff) { i++; continue; } if (m === 0xda) { trozos.push(b.subarray(i)); imagen = true; break; }
    const n = (b[i + 2] << 8) | b[i + 3]; if (n < 2 || i + 2 + n > b.length) return null;
    if (!((m >= 0xe1 && m <= 0xef) || m === 0xfe)) trozos.push(b.subarray(i, i + 2 + n)); i += 2 + n;
  }
  if (!imagen) return null;
  const r = new Uint8Array(trozos.reduce((s, p) => s + p.length, 0)); let k = 0; for (const p of trozos) { r.set(p, k); k += p.length; } return r;
}
const PESO = { foto: 4e6, cv: 8e6 }, TIPO = { foto: 'image/jpeg', cv: 'application/pdf' };
async function sube(req, env, url, s) {
  const tipo = url.searchParams.get('tipo'), persona = Number(url.searchParams.get('persona') || 0), pesa = Number(req.headers.get('content-length') || 0);
  if (!Object.hasOwn(TIPO, tipo ?? '') || !Number.isInteger(persona) || persona < 0 || persona >= ADULTOS) return mal('Ese archivo no va aquí.');
  if (s.estado !== 'preaprobada') return mal(YA, 409);
  if (!pesa || pesa > PESO[tipo]) return mal(`Ese archivo pesa demasiado. El máximo son ${PESO[tipo] / 1e6} MB.`, 413);
  let b = new Uint8Array(await req.arrayBuffer()); if (b.length > PESO[tipo]) return mal('Ese archivo pesa demasiado.', 413);
  if (tipo === 'foto') { b = sinDatos(b); if (!b) return mal('No pudimos leer esa foto. Prueba con otra.'); } else if (new TextDecoder('latin1').decode(b.subarray(0, 5)) !== '%PDF-') return mal('El currículum tiene que ser un PDF.');
  const id = crypto.randomUUID(); await env.EXPEDIENTES.put(`${s.id}/${id}`, b, { httpMetadata: { contentType: TIPO[tipo] } });
  const viejos = tipo === 'cv' ? (await env.DB.prepare("SELECT id FROM archivos WHERE solicitud = ? AND tipo = 'cv' AND persona = ?").bind(s.id, persona).all()).results : [];
  const r = await env.DB.prepare(`INSERT INTO archivos (id, solicitud, persona, tipo, peso, subido) SELECT ?1,?2,?3,?4,?5,?6 WHERE EXISTS (SELECT 1 FROM solicitudes WHERE id = ?2 AND estado = 'preaprobada') AND (?4 = 'cv' OR (SELECT COUNT(*) FROM archivos WHERE solicitud = ?2 AND tipo = 'foto') < ${FOTOS[1]})`).bind(id, s.id, tipo === 'cv' ? persona : 0, tipo, b.length, iso()).run();
  if (!r.meta.changes) { await env.EXPEDIENTES.delete(`${s.id}/${id}`); return mal(`Caben ${FOTOS[1]} fotos. Quita una para subir otra.`, 409); }
  for (const v of viejos) await quitaArchivo(env, s.id, v.id);
  return json({ ok: true, id });
}
// Primero el archivo y luego su registro: si algo falla a la mitad, el registro sigue ahí para volver a intentarlo
async function quitaArchivo(env, solicitud, id) { await env.EXPEDIENTES.delete(`${solicitud}/${id}`); await env.DB.prepare('DELETE FROM archivos WHERE id = ? AND solicitud = ?').bind(id, solicitud).run(); }
async function quitaArchivos(env, solicitud) { const { results } = await env.DB.prepare('SELECT id FROM archivos WHERE solicitud = ?').bind(solicitud).all(); for (const a of results) await quitaArchivo(env, solicitud, a.id); }
export async function archivo(id, env, yo, deQuien) {
  const a = await env.DB.prepare('SELECT * FROM archivos WHERE id = ?').bind(id).first(), mia = a && !yo.admin ? await deQuien(env, yo.correo) : null;
  if (!a || (!yo.admin && mia?.id !== a.solicitud)) return mal('No existe.', 404);
  const o = await env.EXPEDIENTES.get(`${a.solicitud}/${a.id}`); if (!o) return mal('No existe.', 404);
  return new Response(o.body, { headers: { 'content-type': TIPO[a.tipo], 'content-disposition': a.tipo === 'cv' ? 'attachment; filename="curriculum.pdf"' : 'inline', 'cache-control': 'private, no-store', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'; sandbox", 'cross-origin-resource-policy': 'same-origin', 'x-robots-tag': 'noindex' } });
}

// ── Borrar ──────────────────────────────────────────────────────────────────
// Su contrato firmado no se borra con la solicitud: es la prueba de lo que aceptó (tabla `firmas`; lo dice el aviso de privacidad)
export async function borra(env, id) {
  await quitaArchivos(env, id);
  // Una demostración no deja rastro. Un pago de verdad se queda, sin datos de la persona, para poder devolverlo
  await env.DB.batch([env.DB.prepare("UPDATE pagos SET estado = 'devolver' WHERE solicitud = ? AND estado = 'pagado' AND proveedor <> 'demo'").bind(id), ...["DELETE FROM pagos WHERE solicitud = ? AND (proveedor = 'demo' OR estado = 'pendiente')", 'DELETE FROM ofertas WHERE solicitud = ?', 'DELETE FROM historial WHERE solicitud = ?', 'DELETE FROM solicitudes WHERE id = ?'].map((q) => env.DB.prepare(q).bind(id))]);
  await avanza(env);
}

// ── Lo que hace quien solicita ──────────────────────────────────────────────
export async function mia(ruta, req, env, url, yo, deQuien) {
  const s = await deQuien(env, yo.correo); if (!s) return mal('Con esta cuenta todavía no hay una solicitud.', 404);
  if (ruta === 'archivo') return sube(req, env, url, s);
  const c = await req.json(), sale = async () => json({ ok: true, solicitud: await publica(env, await deQuien(env, yo.correo)) });
  if (ruta === 'archivo/borrar') { if (s.estado !== 'preaprobada') return mal(YA, 409); await quitaArchivo(env, s.id, String(c.id)); return json({ ok: true }); }

  if (ruta === 'precalifica') {
    const n = (v, a, b) => (Number.isInteger(Number(v)) && v !== '' && v !== null && Number(v) >= a && Number(v) <= b ? Number(v) : null);
    const p = { adultos: n(c.adultos, 1, ADULTOS), menores: n(c.menores, 0, 5), mascotas: texto(c.mascotas, 80), ocupacion: texto(c.ocupacion, 160), ingreso: c.ingreso, paga: c.paga, porque: texto(c.porque, 800), acepto: AVISO }, ed = c.edificio ? await uno(env, c.edificio) : null, zona = ed?.ofrece ? ed.zona : c.edificio ? '' : texto(c.zona, 60);
    if (!claveZona(zona)) return mal('Dinos en qué ciudad o zona quieres vivir.'); if (p.adultos === null) return mal('Dinos cuántos adultos van a vivir ahí.'); if (p.menores === null) return mal('Dinos cuántos menores van a vivir ahí, o cero.');
    if (p.ocupacion.length < 3) return mal('Dinos a qué te dedicas.'); if (!INGRESOS.includes(p.ingreso)) return mal('Elige cuánto entra a tu casa al mes.'); if (!PAGA.includes(p.paga)) return mal('Dinos quién pagaría la renta.');
    if (p.porque.length < 15) return mal('Cuéntanos un poco más de por qué quieres vivir aquí.'); if (c.vivir !== true) return mal('El departamento es solo para vivir ahí. Falta que lo confirmes.'); if (c.acepto !== true) return mal('Falta aceptar que revisemos tus ingresos.');
    return (await pasa(env, s.id, ['recibida'], 'revision', 'quien solicita', { prec: JSON.stringify(p), zona, zona_clave: claveZona(zona), pide: null, cuenta: s.cuenta || yo.correo, aviso: AVISO })) ? sale() : mal(YA, 409);
  }
  if (ruta === 'expediente') {
    const debe = lee(s.prec)?.adultos || 1, l = Array.isArray(c.personas) ? c.personas.slice(0, ADULTOS) : [], a = (await env.DB.prepare('SELECT persona, tipo FROM archivos WHERE solicitud = ?').bind(s.id).all()).results;
    const e = l.map((x) => ({ nombre: texto(x?.nombre, 90), redes: texto(x?.redes, 300), liga: texto(x?.liga, 200) })), quien = (i) => (e[i].nombre.split(' ')[0] || (i ? `la persona ${i + 1}` : 'ti'));
    if (s.estado !== 'preaprobada') return mal(YA, 409);
    // Se guarda aunque esté a medias: subir fotos desde el celular puede tomar varios intentos
    if (c.enviar !== true) { const r = await env.DB.prepare("UPDATE solicitudes SET expediente = ?2 WHERE id = ?1 AND estado = 'preaprobada'").bind(s.id, JSON.stringify(e)).run(); return r.meta.changes ? json({ ok: true }) : mal(YA, 409); }
    if (e.length !== debe) return mal(`Falta la información de ${debe} ${debe === 1 ? 'persona' : 'personas'}.`);
    for (let i = 0; i < e.length; i++) {
      if (e[i].nombre.length < 3) return mal(`Falta el nombre completo de ${quien(i)}.`); if (e[i].redes.length < 3) return mal(`Falta al menos una red social de ${quien(i)}.`);
      if (e[i].liga && !/^https?:\/\/[^\s.]+\.[^\s]+$/i.test(e[i].liga)) return mal(`Revisa la liga del currículum de ${quien(i)}. Debe empezar con https://`); if (!e[i].liga && !a.some((x) => x.tipo === 'cv' && x.persona === i)) return mal(`Falta el currículum de ${quien(i)}: un PDF o una liga.`);
    }
    if (a.filter((x) => x.tipo === 'foto').length < FOTOS[0]) return mal(`Faltan fotos. Sube al menos ${FOTOS[0]}.`); if (debe > 1 && c.acuerdo !== true) return mal('Falta confirmar que las demás personas están de acuerdo.');
    return (await pasa(env, s.id, ['preaprobada'], 'autorizar', 'quien solicita', { expediente: JSON.stringify(e), pide: null })) ? sale() : mal(YA, 409);
  }
  // Dejó pasar su turno y ahora sí quiere escoger entre los que siguen libres
  if (ruta === 'escoger') {
    if (s.estado === 'espera' && await pagado(env, s.id)) { await env.DB.prepare("DELETE FROM ofertas WHERE solicitud = ? AND estado IN ('paso','vencio','retirada') AND vacante IN (SELECT id FROM vacantes WHERE estado = 'abierta')").bind(s.id).run(); await avanza(env); }
    return (await oferta(env, s.id)) ? sale() : mal('Ya no queda ninguno libre. Te avisamos en cuanto haya otro.', 409);
  }
  if (ruta === 'pago') {
    if (!(s.estado === 'autorizada' || (s.estado === 'espera' && !(await pagado(env, s.id))))) return mal(YA, 409);
    const e = await firma.estado(env, cuenta(s)); if (!e.vigente) return mal(e.hay ? FIRMA : 'Tu contrato todavía no está listo. Te avisamos por WhatsApp.', 409);
    // Solo se cobra si hay un departamento libre en su zona: quien paga siempre escoge
    if (!(await libres(env, s.zona_clave)).length) return mal('Hoy no hay departamentos libres en tu zona. Te avisamos por WhatsApp en cuanto haya uno.', 409);
    const p = { id: crypto.randomUUID() }, CENTAVOS = e.cuota.total * 100;                       // la cuota de ingreso del contrato que firmó, con IVA
    await env.DB.batch([env.DB.prepare("DELETE FROM pagos WHERE solicitud = ? AND estado = 'pendiente' AND proveedor = 'demo'").bind(s.id), env.DB.prepare("INSERT INTO pagos (id, solicitud, folio, proveedor, centavos, estado, creado) VALUES (?,?,?,?,?,'pendiente',?)").bind(p.id, s.id, s.folio, PROVEEDOR, CENTAVOS, iso())]);
    return json(await proveedor.abre(env, p, s, url.origin));
  }
  if (ruta === 'pago/demo') { if (PROVEEDOR !== 'demo') return mal('No existe.', 404); const p = await env.DB.prepare('SELECT centavos FROM pagos WHERE id = ? AND solicitud = ?').bind(String(c.id), s.id).first(); return p && (await confirma(env, String(c.id), { referencia: 'DEMO', centavos: p.centavos, solicitud: s.id })) ? sale() : mal(YA, 409); }
  if (ruta === 'oferta') {
    const CERRO = 'Tu turno para escoger ya se cerró. Vuelve a cargar la página.', GANARON = 'Ese departamento lo acaban de escoger. Escoge otro.';
    await avanza(env); const o = await oferta(env, s.id), hoy = iso(); if (!o || o.id !== c.id || o.estado !== 'abierta') return mal(CERRO, 409);
    if (c.acepta !== true) {
      const r = await env.DB.prepare("UPDATE ofertas SET estado = 'paso' WHERE id = ? AND estado = 'abierta' AND (vence IS NULL OR vence >= ?)").bind(o.id, hoy).run(); if (!r.meta.changes) return mal(CERRO, 409);
      await descansa(env, s.id, 'paso'); await pasa(env, s.id, ['invitada'], 'espera', 'quien solicita', {}, 'Esta vez no escogió. Conserva su lugar'); await avanza(env); return sale();
    }
    if (await firma.falta(env, cuenta(s))) return mal(FIRMA, 409);
    // Se queda con el que tiene apartado o lo cambia por otro que esté libre en su zona, en cualquier edificio. Un departamento nunca queda con dos personas (índice `ofertas_viva`)
    const quiere = texto(c.depto, 12).toUpperCase() || o.clave; let r, nombre = o.nombre;
    if (quiere === o.clave) r = await env.DB.prepare("UPDATE ofertas SET estado = 'aceptada' WHERE id = ? AND estado = 'abierta' AND (vence IS NULL OR vence >= ?)").bind(o.id, hoy).run();
    else {
      const v = await env.DB.prepare(`SELECT v.id, ${NOMBRE} AS nombre FROM vacantes v JOIN edificios e ON e.clave = v.edificio WHERE v.zona_clave = ? AND ${LLAVE} = ? AND v.estado = 'abierta'`).bind(s.zona_clave, quiere).first(); if (!v) return mal('Ese departamento ya no está disponible. Escoge otro.', 409); nombre = v.nombre;
      try {
        [, r] = await env.DB.batch([env.DB.prepare("DELETE FROM ofertas WHERE vacante = ? AND solicitud = ? AND estado IN ('paso','vencio','retirada')").bind(v.id, s.id),
          env.DB.prepare("UPDATE ofertas SET vacante = ?2, estado = 'aceptada' WHERE id = ?1 AND estado = 'abierta' AND (vence IS NULL OR vence >= ?3) AND NOT EXISTS (SELECT 1 FROM ofertas x WHERE x.vacante = ?2 AND x.estado IN ('abierta','aceptada'))").bind(o.id, v.id, hoy)]);
      } catch { return mal(GANARON, 409); }
    }
    if (!r.meta.changes) return mal(quiere === o.clave ? CERRO : GANARON, 409);
    await pasa(env, s.id, ['invitada'], 'acepta', 'quien solicita', {}, `Escogió el ${nombre}`); await avanza(env);       // el que tenía apartado pasa a quien sigue
    return sale();
  }
  return mal('No existe.', 404);
}
// Un pago confirmado. Lo llama la demostración o el aviso del proveedor, que puede llegar dos veces o llegar tarde
export async function confirma(env, id, { referencia, centavos, solicitud }) {
  const p = await env.DB.prepare('SELECT * FROM pagos WHERE id = ?').bind(id).first(); if (!p || p.centavos !== centavos || (solicitud && p.solicitud !== solicitud)) return false;
  if (p.estado !== 'pendiente') return p.estado === 'pagado';
  if (await pagado(env, p.solicitud)) { await env.DB.prepare("UPDATE pagos SET estado = 'devolver', referencia = ?2, pagado = ?3 WHERE id = ?1 AND estado = 'pendiente'").bind(id, referencia, iso()).run(); return true; }       // pagó dos veces: se devuelve la segunda
  const r = await env.DB.prepare("UPDATE pagos SET estado = 'pagado', referencia = ?2, pagado = ?3 WHERE id = ?1 AND estado = 'pendiente'").bind(id, referencia, iso()).run(); if (!r.meta.changes) return true;
  const s = await env.DB.prepare('SELECT estado, lugar FROM solicitudes WHERE id = ?').bind(p.solicitud).first();
  if (s?.estado !== 'espera' && !(await pasa(env, p.solicitud, ['autorizada'], 'espera', 'quien solicita', { lugar: s?.lugar || iso() }, referencia === 'DEMO' ? 'Pago de demostración' : `Pagó, ${referencia}`))) { await env.DB.prepare("UPDATE pagos SET estado = 'devolver' WHERE id = ?").bind(id).run(); return false; }
  await avanza(env); return true;
}

// ── El tablero ──────────────────────────────────────────────────────────────
export async function admin(ruta, post, req, env, url, yo) {
  if (ruta === 'solicitudes' && !post) {
    await avanza(env);
    const [s, a, p, v, o, f, pub, e] = (await env.DB.batch(['SELECT id, folio, creada, desde, correo, cuenta, nombre, telefono, ciudad, personas, mudanza, mensaje, estado, nota, origen, anuncio, zona, zona_clave, prec, expediente, pide, motivo, lugar, avisada FROM solicitudes ORDER BY creada DESC LIMIT 2000', 'SELECT id, solicitud, persona, tipo FROM archivos ORDER BY subido', "SELECT id, solicitud, folio, proveedor, centavos, estado, pagado FROM pagos WHERE estado <> 'pendiente' ORDER BY pagado", `SELECT v.id, v.zona, v.zona_clave, v.depto, v.creada, v.edificio, ${NOMBRE} AS nombre FROM vacantes v JOIN edificios e ON e.clave = v.edificio WHERE v.estado = 'abierta' ORDER BY v.creada, v.rowid`, `SELECT o.id, o.vacante, o.solicitud, o.vence, o.estado, v.depto, ${NOMBRE} AS nombre FROM ofertas o JOIN vacantes v ON v.id = o.vacante JOIN edificios e ON e.clave = v.edificio WHERE v.estado = 'abierta' ORDER BY o.creada`, 'SELECT correo, MAX(version) AS version, MAX(cuando) AS cuando FROM firmas GROUP BY correo', 'SELECT id, renta FROM renta_publicadas ORDER BY id DESC LIMIT 1', 'SELECT clave, nombre, zona, ciudad FROM edificios ORDER BY clave'].map((q) => env.DB.prepare(q)))).map((x) => x.results);
    // La liga personal de firma de cada persona autorizada: el administrador la copia o la manda por WhatsApp
    const ligas = await firma.ligas(env, s.filter((x) => firma.ACEPTADOS.includes(x.estado)).map((x) => x.id));
    return json({ yo, solicitudes: s.map((x) => ({ ...x, prec: lee(x.prec), expediente: lee(x.expediente), liga: ligas[x.id] || '' })), archivos: a, pagos: p, edificios: e, vacantes: v, ofertas: o, firmas: f, contrato: pub[0]?.id ?? null, cuota: pub[0] ? firma.cuota(pub[0].renta) : null, motivos: MOTIVOS, avisar: AVISAR, proveedor: PROVEEDOR });
  }
  if (ruta === 'historial' && !post) return json({ historial: (await env.DB.prepare('SELECT cuando, quien, estado, detalle FROM historial WHERE solicitud = ? ORDER BY id').bind(url.searchParams.get('id') || '').all()).results });
  if (ruta === 'comercial' && !post) {
    const [p, { results }] = await Promise.all([env.ACCESO.get('inversion', 'json'), env.DB.prepare('SELECT estado, COUNT(*) AS n FROM solicitudes GROUP BY estado').all()]);
    return json({ embudo: Object.fromEntries(results.map((x) => [x.estado, x.n])), motivos: MOTIVOS, d: p && { fecha: p.fecha, renta: p.renta, deptos: p.deptos, ocupacion: p.ocupacion, garantia: p.garantia, obra: p.obra, iva: p.iva.tasa, arranque: [...p.arranque.map((x) => Math.min(x, p.ocupacion)), p.ocupacion], promocion: p.gastos.find((g) => /promoci/i.test(g.nombre))?.monto || 0 } });
  }
  if (!post || !['etapa', 'nota', 'zona', 'avisada', 'vacante', 'entrega', 'devuelto', 'borrar'].includes(ruta)) return null;
  const c = await req.json(), id = String(c.id ?? '');
  if (ruta === 'devuelto') { const r = await env.DB.prepare("UPDATE pagos SET estado = 'devuelto' WHERE id = ? AND estado = 'devolver'").bind(id).run(); return r.meta.changes ? json({ ok: true }) : mal('Ese pago ya no está por devolver.', 404); }
  if (ruta === 'vacante') {
    if (id) {
      const v = await env.DB.prepare("SELECT o.solicitud FROM vacantes v LEFT JOIN ofertas o ON o.vacante = v.id AND o.estado IN ('abierta','aceptada') WHERE v.id = ? AND v.estado = 'abierta'").bind(id).first(); if (!v) return mal('Ese departamento ya no se está ofreciendo.', 404);
      await env.DB.batch([env.DB.prepare("UPDATE vacantes SET estado = 'cerrada' WHERE id = ?").bind(id), env.DB.prepare("UPDATE ofertas SET estado = 'retirada' WHERE vacante = ? AND estado IN ('abierta','aceptada')").bind(id)]);
      if (v.solicitud) await pasa(env, v.solicitud, ['invitada', 'acepta'], 'espera', yo.correo, {}, 'Se retiró la oferta. Conserva su lugar'); return json({ ok: true });
    }
    // Uno, varios separados con comas, o «todos»: al abrir un edificio se abren los 44 de una vez
    const ed = await cual(env, c.edificio), pide = texto(c.depto, 400).toUpperCase(), todos = pide === 'TODOS'; if (!ed) return mal('Elige el edificio.');
    const L = todos ? LUGARES : [...new Set(pide.split(/[\s,;]+/).filter(Boolean))];
    if (!L.length || L.some((d) => !LUGARES.includes(d))) return mal('Los departamentos van del 1A al 11D. Separa varios con comas, o escribe «todos».');
    const [viven, ya] = (await env.DB.batch([env.DB.prepare('SELECT d.depto FROM residentes r JOIN departamentos d ON d.clave = r.depto LEFT JOIN contratos c ON c.depto = r.depto WHERE d.edificio = ? AND c.hasta IS NULL').bind(ed.clave), env.DB.prepare("SELECT depto FROM vacantes WHERE edificio = ? AND estado = 'abierta'").bind(ed.clave)])).map((x) => new Set(x.results.map((y) => y.depto)));
    const si = L.filter((d) => !viven.has(d) && !ya.has(d)), no = L.filter((d) => !si.includes(d)).map((d) => (viven.has(d) ? `en el ${d} vive alguien sin fecha de salida` : `el ${d} ya está abierto`));
    if (!si.length) return mal(todos ? 'Ya están abiertos todos los que se pueden abrir.' : `No se abrió ninguno: ${no.join('; ')}.`, 409);
    const hoy = iso(); await env.DB.batch(si.map((d) => env.DB.prepare('INSERT OR IGNORE INTO vacantes (id, zona, zona_clave, edificio, depto, creada) VALUES (?,?,?,?,?,?)').bind(crypto.randomUUID(), ed.zona, ed.zona_clave, ed.clave, d, hoy)));
    await avanza(env); return json({ ok: true, abiertos: si, saltados: todos ? [] : no });
  }
  const s = await env.DB.prepare('SELECT * FROM solicitudes WHERE id = ?').bind(id).first(); if (!s) return mal('Esa solicitud ya no existe.', 404);
  const si = async (r) => (r ? json({ ok: true }) : mal(YA, 409));
  if (ruta === 'borrar') { await borra(env, id); return json({ ok: true }); }
  if (ruta === 'nota') { await env.DB.prepare('UPDATE solicitudes SET nota = ? WHERE id = ?').bind(String(c.nota ?? '').trim().slice(0, 2000), id).run(); return json({ ok: true }); }
  if (ruta === 'zona') { const zona = texto(c.zona, 60); if (!claveZona(zona)) return mal('Escribe la zona.'); if (['invitada', 'acepta', 'vive'].includes(s.estado)) return mal('Ya tiene un departamento ofrecido. Primero retira la oferta.', 409); await env.DB.prepare('UPDATE solicitudes SET zona = ?2, zona_clave = ?3 WHERE id = ?1').bind(id, zona, claveZona(zona)).run(); await anota(env, id, yo.correo, s.estado, `Zona: ${zona}`); await avanza(env); return json({ ok: true }); }
  if (ruta === 'avisada') {
    if (s.estado !== c.estado) return mal(YA, 409); if (s.avisada) return json({ ok: true });
    // Las 72 horas corren desde que se le avisa, no desde que le tocó
    await env.DB.batch([env.DB.prepare('UPDATE solicitudes SET avisada = ?2 WHERE id = ?1 AND avisada IS NULL').bind(id, iso()), env.DB.prepare("UPDATE ofertas SET vence = ?2 WHERE solicitud = ?1 AND estado = 'abierta' AND vence IS NULL").bind(id, iso(Date.now() + HORAS * 36e5))]);
    await anota(env, id, yo.correo, s.estado, 'Se le avisó'); return json({ ok: true });
  }
  if (ruta === 'entrega') {
    const o = await oferta(env, id); if (s.estado !== 'acepta' || o?.estado !== 'aceptada') return mal(YA, 409);
    const correo = cuenta(s); if (!esDia(c.inicio)) return mal('Elige el día en que entra.'); if (await firma.falta(env, correo)) return mal('Todavía no firma el contrato de renta. Mándale su liga de firma.', 409); if ((await env.DB.prepare('SELECT 1 AS si FROM residentes WHERE depto = ? AND correo <> ?').bind(o.clave, correo).first())) return mal(`En el ${o.nombre} todavía aparece quien vivía ahí. Quítalo primero en Residentes.`, 409);
    const r = await residente.admin('residente', true, new Request(url, { method: 'POST', body: JSON.stringify({ correo, depto: o.clave, inicio: c.inicio }) }), env); if (!r.ok) return r;
    await env.DB.batch([env.DB.prepare("UPDATE ofertas SET estado = 'entregada' WHERE id = ?").bind(o.id), env.DB.prepare("UPDATE vacantes SET estado = 'entregada' WHERE id = ?").bind(o.vacante)]);
    return si(await pasa(env, id, ['acepta'], 'vive', yo.correo, {}, `Entra al ${o.nombre} el ${c.inicio}`));
  }
  // etapa: preaprobar · pedir · autorizar · cerrar · reabrir
  if (s.estado !== c.estado) return mal(YA, 409);
  const nota = texto(c.nota, 400);
  if (c.accion === 'preaprobar') return si(await pasa(env, id, ['revision'], 'preaprobada', yo.correo, { pide: null }));
  if (c.accion === 'autorizar') return si(await pasa(env, id, ['autorizar'], 'autorizada', yo.correo, { pide: null, autorizada: iso() }));
  if (c.accion === 'pedir') { const a = { revision: 'recibida', autorizar: 'preaprobada' }[s.estado]; if (!a) return mal(YA, 409); if (nota.length < 5) return mal('Escribe qué le falta. Lo va a leer.'); return si(await pasa(env, id, [s.estado], a, yo.correo, { pide: nota }, `Se le pidió: ${nota}`)); }
  if (c.accion === 'cerrar') {
    if (!Object.hasOwn(MOTIVOS, String(c.motivo))) return mal('Elige el motivo.'); if (['cerrada', 'vive'].includes(s.estado)) return mal(YA, 409);
    if (!(await pasa(env, id, [s.estado], 'cerrada', yo.correo, { motivo: c.motivo, pide: null }, MOTIVOS[c.motivo] + (nota ? `. ${nota}` : '')))) return mal(YA, 409);
    await env.DB.batch([env.DB.prepare("UPDATE ofertas SET estado = 'retirada' WHERE solicitud = ? AND estado IN ('abierta','aceptada')").bind(id), env.DB.prepare("UPDATE pagos SET estado = 'devolver' WHERE solicitud = ? AND estado = 'pagado'").bind(id)]); await avanza(env); return json({ ok: true });
  }
  if (c.accion === 'reabrir') {
    // Regresa a donde iba. Si ya había pagado y no se le ha devuelto, recupera su lugar
    const p = await env.DB.prepare("SELECT id FROM pagos WHERE solicitud = ? AND estado = 'devolver' AND proveedor = ? LIMIT 1").bind(id, PROVEEDOR).first(), a = p ? 'espera' : s.autorizada ? 'autorizada' : s.expediente && (await env.DB.prepare('SELECT 1 AS si FROM archivos WHERE solicitud = ?').bind(id).first()) ? 'autorizar' : s.prec ? 'revision' : 'recibida';
    if (p) await env.DB.prepare("UPDATE pagos SET estado = 'pagado' WHERE id = ?").bind(p.id).run(); const r = await pasa(env, id, ['cerrada'], a, yo.correo, { motivo: null, ...(p ? {} : { lugar: null }) }, 'Se reabrió'); await avanza(env); return si(r);
  }
  return mal('No existe.', 404);
}

// ── Cada noche: lo que promete el aviso de privacidad ───────────────────────
export async function limpieza(env) {
  await avanza(env); const hace = (dias) => iso(Date.now() - dias * 864e5);
  // Las fotos, los currículums y las redes: 30 días después de cerrar, o 12 meses después de autorizar
  const { results: f } = await env.DB.prepare("SELECT id FROM solicitudes WHERE (expediente IS NOT NULL OR EXISTS (SELECT 1 FROM archivos a WHERE a.solicitud = solicitudes.id)) AND ((estado = 'cerrada' AND desde < ?1) OR autorizada < ?2) LIMIT 200").bind(hace(30), hace(365)).all();
  for (const x of f) { await quitaArchivos(env, x.id); await env.DB.prepare('UPDATE solicitudes SET expediente = NULL WHERE id = ?').bind(x.id).run(); }
  // La solicitud, a los 24 meses; quien pagó su lugar se queda mientras siga formado
  const { results: v } = await env.DB.prepare(`SELECT id FROM solicitudes WHERE creada < ? AND (estado NOT IN ${EN_FILA} OR (estado = 'vive' AND NOT EXISTS (SELECT 1 FROM residentes r WHERE r.correo IN (solicitudes.cuenta, solicitudes.correo)))) LIMIT 200`).bind(hace(730)).all(); for (const x of v) await borra(env, x.id);
}
