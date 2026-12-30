// ─────────────────────────────────────────────────────────────────────────────
//  FIRMA · el contrato de renta se publica en la aplicación y cada persona aceptada lo firma una sola vez
//
//    El administrador publica una versión (/fideicomiso#firmas): es el texto de hoy, con lo corregido a mano y sin datos faltantes. Ya no se cambia.
//    Quien ya está autorizado la lee y la firma en «Mi contrato» (/ingreso#contrato), antes de pagar: sus iniciales junto a las reglas
//    y a los diagramas, y su nombre completo. Mientras no haya una versión publicada, nadie firma y el proceso sigue como antes.
//    La firma es de la persona (su cuenta), no de la solicitud: sirve para todas sus estancias. Si después se publica otra versión,
//    ve qué cambió y la acepta antes de contratar otra vez. Nada se borra: cada firma guarda la huella del texto exacto que aceptó.
//
//  Es una firma electrónica simple: nombre escrito, cuenta con la que entró, fecha, hora, dirección de internet y navegador.
//  No lleva sello de tiempo de un tercero (NOM-151). Si se contrata un proveedor de firma, entra en `firma()`.
// ─────────────────────────────────────────────────────────────────────────────
import { renta, pendientesRenta, CUOTA } from '../publico/fideicomiso/renta.js';
import { claves, aplica, paraFirmar, plano } from '../publico/fideicomiso/iteracion.js';

export const ACEPTADOS = ['autorizada', 'espera', 'invitada', 'acepta', 'vive'];        // desde que lo autorizamos puede firmar
const json = (d, estado = 200) => new Response(JSON.stringify(d), { status: estado, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const mal = (error, estado = 400) => json({ error }, estado);
const texto = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max), iso = (t = Date.now()) => new Date(t).toISOString(), lee = (t) => { try { return JSON.parse(t) || null; } catch { return null; } };
const huella = async (t) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, '0')).join('');
const pesos = (x) => '$' + Math.round(x).toLocaleString('en-US'), plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
const ZONA = { timeZone: 'America/Monterrey' }, dia = (t) => new Date(t).toLocaleDateString('es-MX', { ...ZONA, day: 'numeric', month: 'long', year: 'numeric' });
const momento = (t) => `${dia(t)}, a las ${new Date(t).toLocaleTimeString('es-MX', { ...ZONA, hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })} horas del centro de México`;

// El contrato como está hoy en el tablero: los datos, más lo corregido a mano. Es lo que se publicaría
async function arma(env) {
  const [cfg, corrida, p, c] = await Promise.all([env.ACCESO.get('fideicomiso', 'json'), env.ACCESO.get('inversion', 'json'), env.DB.prepare('SELECT lado, nombre FROM partes').all(), env.DB.prepare("SELECT id, ancla, antes, texto FROM fid_cambios WHERE doc = 'renta' ORDER BY id").all()]);
  if (!corrida) return null;
  const d = { cfg: cfg || {}, corrida, partes: p.results }, { bloques: base } = renta(d, iso().slice(0, 10)); claves(base);
  const { bloques, revisar } = aplica(base, c.results), B = paraFirmar(bloques).map(({ cambio, original, nuevo, ...b }) => b), t = plano(B), falta = pendientesRenta(d);
  if (revisar.length) falta.push(`Revisar en el Historial ${plural(revisar.length, 'cambio a mano que ya no encuentra su párrafo', 'cambios a mano que ya no encuentran su párrafo')}`);
  if (!falta.length && t.includes('[FALTA: ')) falta.push('Llenar los datos marcados en amarillo');
  return { B, texto: t, renta: Math.round(corrida.renta), falta };
}
const ultima = (env) => env.DB.prepare('SELECT * FROM renta_publicadas ORDER BY id DESC LIMIT 1').first();
const meta = (p) => ({ id: p.id, nombre: p.nombre, hecha: p.hecha, huella: p.huella });

// Cómo va una persona: si hay contrato publicado, cuál firmó y si es el de hoy. Lo usan la selección y el tablero
export async function estado(env, correo) {
  const [p, f] = await env.DB.batch([env.DB.prepare('SELECT id FROM renta_publicadas ORDER BY id DESC LIMIT 1'), env.DB.prepare('SELECT version, cuando FROM firmas WHERE correo = ? ORDER BY version DESC LIMIT 1').bind(correo)]);
  const pub = p.results[0], mia = f.results[0];
  return { hay: !!pub, version: pub?.id ?? null, firmada: mia ? { version: mia.version, cuando: mia.cuando } : null, vigente: !!pub && mia?.version === pub.id };
}
// Antes de pagar, de aceptar un departamento o de recibirlo: si hay contrato publicado, tiene que estar firmado en su versión de hoy
export const falta = async (env, correo) => { const e = await estado(env, correo); return e.hay && !e.vigente; };

// ── La Carátula ─────────────────────────────────────────────────────────────
// Lo que la aplicación ya sabe de la persona el día que firma. El departamento, el mes y el pago se agregan con cada Estancia
const datosDe = (s, correo, pub, nombre) => { const p = lee(s.prec); return { nombre: nombre || s.nombre, correo, telefono: s.telefono || '', zona: s.zona || s.ciudad || '', personas: p ? `${plural(p.adultos, 'adulto', 'adultos')}${p.menores ? ` y ${plural(p.menores, 'menor', 'menores')}` : ''}, contándote a ti` : '', renta: pub.renta, folio: s.folio }; };
const LUEGO = 'Se anota al contratar tu Estancia';
// En el orden de las filas de la Carátula de publico/fideicomiso/renta.js
const CARATULA = [
  (c) => `${c.nombre}. Tu identificación y, si pides factura, tu RFC se agregan al contratar tu primera Estancia`,
  (c) => [c.correo, c.telefono].filter(Boolean).join(' · '),
  (c) => c.personas || 'Las registras en la aplicación',
  (c) => (c.zona ? `${c.zona}. El departamento se anota al contratar tu Estancia` : LUEGO),
  () => LUEGO,
  (c) => `Hoy, ${pesos(c.renta)} más IVA. Vale la vigente el día que contratas`,
  (c) => `${pesos(c.renta * CUOTA)} más IVA`,
  () => LUEGO,
  () => 'La registras al pagar',
  (c, f, p) => `Versión ${p.id}${p.id ? `, publicada el ${dia(p.hecha)}` : ', todavía sin publicar'}. ${f ? `Firmada el ${momento(f.cuando)}` : 'La fecha y la hora se anotan al firmar'}`,
];
const conCaratula = (B, c, f, p) => B.map((b) => (b.t === 'tabla' && b.sec === 'caratula' ? { ...b, cab: [b.cab[0], 'En tu contrato'], filas: b.filas.map((x, i) => [x[0], CARATULA[i]?.(c, f, p) ?? x[1]]) } : b));

// ── Qué cambió entre dos versiones ──────────────────────────────────────────
const dice = (b) => (b.t === 'tabla' ? [b.cab, ...b.filas, ...(b.pie ? [b.pie] : [])].map((f) => f.join(' | ')).join('\n') : b.titulo || !b.x ? '' : (b.t === 'inciso' ? b.n + ' ' : '') + b.x);
function difiere(A, B) {
  const donde = (L) => new Map(L.filter((b) => b.titulo).map((b) => [b.sec, (b.c || b.x).replace(/\.$/, '')])), a = new Set(A.map(dice)), b = new Set(B.map(dice));
  const lista = (L, otro, n) => L.filter((x) => dice(x) && !otro.has(dice(x))).map((x) => ({ donde: n.get(x.sec) || 'Encabezado', x: dice(x) }));
  return { nuevos: lista(B, a, donde(B)), quitados: lista(A, b, donde(A)) };
}

// ── Lo que ve quien firma ───────────────────────────────────────────────────
const propia = (f) => f && { version: f.version, cuando: f.cuando, nombre: f.nombre, iniciales: f.iniciales, huella: f.huella, sello: f.sello, ip: f.ip || '' };
export async function contrato(env, url, yo, s) {
  const pub = await ultima(env), mias = (await env.DB.prepare('SELECT * FROM firmas WHERE correo = ? ORDER BY version DESC').bind(yo.correo).all()).results, puede = !!s && ACEPTADOS.includes(s.estado), v = Number(url.searchParams.get('v')) || 0;
  // El administrador ve cómo se va a ver, aunque no haya nada publicado o no tenga una solicitud aceptada. No se puede firmar
  if (!pub || (!puede && !mias.length)) {
    if (!yo.admin) return mal(pub ? 'Vas a poder firmar tu contrato cuando autoricemos tu solicitud.' : 'El contrato todavía no está publicado.', 404);
    const a = pub ? { B: lee(pub.bloques), renta: pub.renta, falta: [] } : await arma(env); if (!a) return mal('Primero guarda la corrida del inversionista: de ahí sale la renta.', 404);
    const p = pub ? meta(pub) : { id: 0, nombre: 'Borrador de hoy', hecha: iso(), huella: await huella(a.texto) };
    return json({ muestra: true, version: p, falta: a.falta, bloques: conCaratula(a.B, { nombre: 'Nombre de quien firma', correo: 'su correo', telefono: 'su celular', zona: 'La zona de su solicitud', personas: 'Las de su solicitud', renta: a.renta }, null, p) });
  }
  // Leer el que ya firmó: el de hoy, uno anterior, o el último si ya no tiene una solicitud aceptada
  const f = v ? mias.find((x) => x.version === v) : mias[0]?.version === pub.id || !puede ? mias[0] : null; if (v && !f) return mal('No existe.', 404);
  if (f) {
    const p = f.version === pub.id ? pub : await env.DB.prepare('SELECT * FROM renta_publicadas WHERE id = ?').bind(f.version).first();
    return json({ version: meta(p), firma: propia(f), nueva: puede && f.version !== pub.id, bloques: conCaratula(lee(p.bloques), lee(f.caratula), f, p) });
  }
  // Por firmar. Si ya había firmado una versión anterior, se le dice qué cambió
  const B = lee(pub.bloques), antes = mias[0] && await env.DB.prepare('SELECT bloques FROM renta_publicadas WHERE id = ?').bind(mias[0].version).first();
  return json({ version: meta(pub), firma: null, anterior: propia(mias[0]) || null, cambios: antes ? difiere(lee(antes.bloques), B) : null, bloques: conCaratula(B, datosDe(s, yo.correo, pub), null, pub) });
}

export async function firma(req, env, yo, s) {
  const c = await req.json(), pub = await ultima(env);
  if (!pub) return mal('El contrato todavía no está publicado.', 409);
  if (!s || !ACEPTADOS.includes(s.estado)) return mal('Vas a poder firmar tu contrato cuando autoricemos tu solicitud.', 409);
  // La firma se guarda con la cuenta de la solicitud: es la que revisan el pago, la oferta y la entrega
  if ((s.cuenta || s.correo) !== yo.correo) return mal('Para firmar, entra con la misma cuenta con la que hiciste tu solicitud.', 409);
  if (Number(c.version) !== pub.id) return mal('El contrato cambió mientras lo leías. Vuelve a cargar la página y léelo otra vez.', 409);
  const nombre = texto(c.nombre, 120), ini = (x) => String(x ?? '').replace(/[\s.]/g, '').toUpperCase(), a = ini(c.reglas), b = ini(c.diagramas), LETRAS = /^\p{L}{2,5}$/u;
  if (!LETRAS.test(a)) return mal('Faltan tus iniciales junto a las reglas principales.');
  if (!LETRAS.test(b)) return mal('Faltan tus iniciales junto a los dos diagramas.');
  if (nombre.length < 5 || !/\p{L}{2,}\s+\p{L}{2,}/u.test(nombre)) return mal('Escribe tu nombre completo, con apellidos.');
  if (c.acepto !== true) return mal('Falta marcar que leíste el contrato y que lo aceptas.');
  const id = crypto.randomUUID(), cuando = iso(), iniciales = `${a} / ${b}`, sello = await huella([id, yo.correo, pub.id, pub.huella, nombre, iniciales, cuando].join('|'));
  // Una firma por persona y por versión: si aprieta dos veces, vale la primera
  const r = await env.DB.prepare('INSERT INTO firmas (id, correo, version, huella, nombre, iniciales, folio, caratula, cuando, ip, agente, sello) VALUES (?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT (correo, version) DO NOTHING')
    .bind(id, yo.correo, pub.id, pub.huella, nombre, iniciales, s.folio, JSON.stringify(datosDe(s, yo.correo, pub, nombre)), cuando, req.headers.get('cf-connecting-ip') || null, texto(req.headers.get('user-agent'), 300) || null, sello).run();
  if (r.meta.changes) await env.DB.prepare('INSERT INTO historial (solicitud, cuando, quien, estado, detalle) VALUES (?,?,?,?,?)').bind(s.id, cuando, 'quien solicita', s.estado, `Firmó el contrato de renta, versión ${pub.id}`).run();
  return json({ ok: true });
}

// ── El tablero ──────────────────────────────────────────────────────────────
export async function admin(ruta, post, req, env, yo) {
  if (ruta === 'renta/firmas' && !post) {
    const [p, f] = await env.DB.batch([env.DB.prepare('SELECT id, nombre, huella, renta, autor, hecha, (SELECT COUNT(*) FROM firmas f WHERE f.version = renta_publicadas.id) AS firmas FROM renta_publicadas ORDER BY id DESC'), env.DB.prepare('SELECT id, correo, version, nombre, iniciales, folio, cuando, ip, agente, huella, sello FROM firmas ORDER BY cuando DESC LIMIT 2000')]);
    return json({ publicadas: p.results, firmas: f.results });
  }
  if (ruta.startsWith('renta/publicada/') && !post) { const p = await env.DB.prepare('SELECT nombre, texto, hecha FROM renta_publicadas WHERE id = ?').bind(Number(ruta.slice(16)) || 0).first(); return p ? json(p) : mal('Esa versión no existe.', 404); }
  if (ruta === 'renta/publicar' && post) {
    const c = await req.json(), nombre = texto(c.nombre, 100), a = await arma(env); if (!a) return mal('Primero guarda la corrida del inversionista: de ahí sale la renta.', 409);
    if (a.falta.length) return mal(`Todavía no se puede publicar. Falta: ${a.falta[0].toLowerCase()}${a.falta.length > 1 ? `, y ${a.falta.length - 1} más` : ''}.`, 409);
    // Se publica exactamente lo que el administrador tiene enfrente
    if (String(c.texto ?? '') !== a.texto) return mal('El contrato cambió desde que abriste esta página. Vuelve a cargarla y revísalo antes de publicar.', 409);
    if (nombre.length < 2) return mal('Ponle nombre a la versión.'); if (c.confirmo !== true) return mal('Falta confirmar que ya está revisado.');
    const h = await huella(a.texto), u = await ultima(env); if (u?.huella === h) return mal('Ese texto ya es el que está publicado.', 409);
    await env.DB.prepare('INSERT INTO renta_publicadas (nombre, texto, bloques, huella, renta, autor, hecha) VALUES (?,?,?,?,?,?,?)').bind(nombre, a.texto, JSON.stringify(a.B), h, a.renta, yo?.nombre || yo?.correo || 'Administrador', iso()).run();
    return json({ ok: true });
  }
  return null;
}
