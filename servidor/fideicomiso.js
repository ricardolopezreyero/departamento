// ─────────────────────────────────────────────────────────────────────────────
//  FIDEICOMISO · quién participa, cuánto pone cada quien y los datos de su constancia
//  Cada parte entra con una liga propia. La liga sirve una vez: al confirmar, se cierra. Aquí nunca llega el PDF, solo los datos.
// ─────────────────────────────────────────────────────────────────────────────
import { esRFC } from '../publico/constancia/leer.js';

const LADOS = ['inversion', 'terreno', 'operador'], TOPE = 60, SOCIOS = 4, DIAS = 30;        // 100 personas es el límite de una oferta privada; aquí nos quedamos lejos
const json = (d, estado = 200) => new Response(JSON.stringify(d), { status: estado, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const mal = (error, estado = 400) => json({ error }, estado);
const texto = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
const iso = (t = Date.now()) => new Date(t).toISOString();
const huella = async (t) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, '0')).join('');
const CAMPOS = ['rfc', 'curp', 'nombre', 'regimen', 'domicilio', 'cp', 'emitida', 'representante', 'correo'];

function datos(c) {
  const d = { rfc: texto(c.rfc, 13).toUpperCase(), curp: texto(c.curp, 18).toUpperCase(), nombre: texto(c.nombre, 160).toUpperCase(), regimen: texto(c.regimen, 300), domicilio: texto(c.domicilio, 300), cp: texto(c.cp, 5), emitida: texto(c.emitida, 10), representante: texto(c.representante, 120), correo: texto(c.correo, 120).toLowerCase() };
  if (!esRFC(d.rfc)) return { mal: 'Revisa el RFC: no tiene la forma correcta.' };
  if (d.nombre.length < 3) return { mal: 'Falta el nombre o la razón social.' };
  if (d.domicilio.length < 8) return { mal: 'Falta el domicilio fiscal.' };
  if (!/^\d{5}$/.test(d.cp)) return { mal: 'El código postal lleva 5 números.' };
  if (d.rfc.length === 13 && d.curp && !/^[A-Z]{4}\d{6}[A-Z]{6}[A-Z\d]\d$/.test(d.curp)) return { mal: 'Revisa la CURP: lleva 18 letras y números.' };
  if (d.rfc.length === 12 && d.representante.length < 3) return { mal: 'Falta el nombre del representante legal.' };
  if (d.correo && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.correo)) return { mal: 'Revisa el correo.' };
  if (d.emitida && !/^\d{4}-\d\d-\d\d$/.test(d.emitida)) d.emitida = '';
  return { d };
}
// `dejar`: qué condición tiene que seguir siendo cierta al guardar. Dos personas con la misma liga no se pisan
async function guarda(env, id, d, clave = null) {
  try {
    const r = await env.DB.prepare(`UPDATE partes SET ${CAMPOS.map((k, i) => `${k} = ?${i + 3}`).join(', ')}, recibida = ?2, clave = NULL, vence = NULL WHERE id = ?1${clave ? ` AND clave = ?${CAMPOS.length + 3}` : ''}`).bind(id, iso(), ...CAMPOS.map((k) => d[k] || null), ...(clave ? [clave] : [])).run();
    return r.meta.changes ? json({ ok: true }) : mal('Esta liga ya se usó.', 409);
  } catch (e) { if (/UNIQUE/i.test(e.message)) return mal('Ese RFC ya está registrado en este grupo.', 409); throw e; }
}

// Lo que contesta la liga. No dice nombres ni montos: solo si sirve y de qué lado es
export async function constancia(req, env) {
  const c = await req.json(), clave = /^[\w-]{40,}$/.test(c.clave || '') ? await huella(c.clave) : null;
  const p = clave && await env.DB.prepare('SELECT id, lado, vence FROM partes WHERE clave = ?').bind(clave).first();
  if (!p || p.vence < iso()) return mal('Esta liga ya se usó o ya venció. Pide una nueva a quien te la mandó.', 404);
  if (!c.datos) return json({ lado: p.lado });
  if (c.acepto !== true) return mal('Falta aceptar el aviso de privacidad.');
  const { d, mal: falta } = datos(c.datos); return falta ? mal(falta) : guarda(env, p.id, d, clave);
}

// Lo que se decide una vez: banco, notaría y terreno
const CFG = { empresa: 160, domicilioEmpresa: 240, topeLuz: 60, topeAgua: 60, ocupantes: 40, banco: 160, domicilioBanco: 240, delegado: 160, cuota: 200, notario: 160, notaria: 200, domicilioNotaria: 200, plaza: 80, operador: 200, plataforma: 80, terreno: 400, folio: 160 };
const limpiaCfg = (c) => { const r = Object.fromEntries(Object.entries(CFG).map(([k, n]) => [k, texto(c[k], n)])), n = (v, a, b) => { const x = Number(v ?? 0); if (!Number.isFinite(x) || x < a || x > b) throw new RangeError('numero'); return x; }; r.superficie = n(c.superficie, 0, 1e7); r.valorTerreno = Math.round(n(c.valorTerreno, 0, 1e10)); r.modo = c.modo === 'comprar' ? 'comprar' : 'aportar'; return r; };

// ── Los contratos se iteran: cambios al texto, observaciones y versiones. Nada se borra, todo queda con quién y cuándo ──
// Son dos documentos: el fideicomiso y el contrato de renta. Cada renglón dice de cuál es (`doc`)
const DOCS = ['fideicomiso', 'renta'], cual = (c) => (DOCS.includes(c?.doc) ? c.doc : 'fideicomiso');
const ESTADOS = ['abierta', 'aplicada', 'descartada'], ANCLA = /^[a-z0-9-]{1,62}\/\d{1,3}(\+[a-z0-9]{6,12})?$/, largo = (v, max) => String(v ?? '').replace(/\s*\n\s*/g, ' ').trim().slice(0, max);
async function itera(ruta, post, req, env, yo) {
  const quien = yo?.nombre || yo?.correo || 'Administrador';
  if (ruta === 'contrato' && !post) {
    const [c, o, v] = await env.DB.batch([env.DB.prepare('SELECT id, doc, ancla, antes, texto, nota, autor, hecho FROM fid_cambios ORDER BY id'), env.DB.prepare('SELECT * FROM fid_observaciones ORDER BY orden, creada'), env.DB.prepare('SELECT id, doc, nombre, cambios, autor, hecha FROM fid_versiones ORDER BY id DESC')]);
    return json({ cambios: c.results, observaciones: o.results, versiones: v.results });
  }
  if (ruta === 'contrato/cambio' && post) {
    const c = await req.json(), ancla = String(c.ancla || ''); if (!ANCLA.test(ancla)) return mal('No encontramos ese párrafo.');
    const nuevo = c.texto === null ? null : largo(c.texto, 6000); if (ancla.includes('+') && c.texto !== null && c.texto !== '' && nuevo.length < 2) return mal('Escribe el párrafo.');
    await env.DB.prepare('INSERT INTO fid_cambios (doc, ancla, antes, texto, nota, autor, hecho) VALUES (?,?,?,?,?,?,?)').bind(cual(c), ancla, c.antes == null ? null : String(c.antes).slice(0, 8000), nuevo, texto(c.nota, 300) || null, quien, iso()).run();
    return json({ ok: true });
  }
  if (ruta === 'contrato/observacion' && post) {
    const c = await req.json();
    if (c.id) {
      const o = await env.DB.prepare('SELECT estado, respuesta, toca FROM fid_observaciones WHERE id = ?').bind(String(c.id)).first(); if (!o) return mal('Esa observación ya no está.', 404);
      await env.DB.prepare('UPDATE fid_observaciones SET estado = ?2, respuesta = ?3, toca = ?4, movio = ?5, movida = ?6 WHERE id = ?1').bind(String(c.id), ESTADOS.includes(c.estado) ? c.estado : o.estado, c.respuesta === undefined ? o.respuesta : String(c.respuesta ?? '').trim().slice(0, 2000) || null, c.toca === undefined ? o.toca : texto(c.toca, 40) || null, quien, iso()).run();
      return json({ ok: true });
    }
    const titulo = texto(c.titulo, 140), cuerpo = String(c.texto ?? '').trim().slice(0, 3000); if (titulo.length < 3 || cuerpo.length < 3) return mal('Escribe el título y la observación.');
    await env.DB.prepare('INSERT INTO fid_observaciones (id, doc, ancla, titulo, texto, toca, autor, creada, orden) VALUES (?,?,?,?,?,?,?,?,?)').bind(crypto.randomUUID(), cual(c), /^[a-z0-9-]{1,62}$/.test(c.ancla || '') ? c.ancla : null, titulo, cuerpo, texto(c.toca, 40) || null, quien, iso(), Math.floor(Date.now() / 1000)).run();
    return json({ ok: true });
  }
  if (ruta === 'contrato/version' && post) {
    const c = await req.json(), nombre = texto(c.nombre, 100), t = String(c.texto ?? '').slice(0, 400000); if (nombre.length < 2) return mal('Ponle nombre a la versión.'); if (t.length < 500) return mal('El contrato llegó vacío.');
    const { n } = await env.DB.prepare('SELECT COUNT(*) AS n FROM fid_cambios WHERE doc = ?').bind(cual(c)).first(); await env.DB.prepare('INSERT INTO fid_versiones (doc, nombre, texto, cambios, autor, hecha) VALUES (?,?,?,?,?,?)').bind(cual(c), nombre, t, n, quien, iso()).run();
    return json({ ok: true });
  }
  if (ruta.startsWith('contrato/version/') && !post) { const v = await env.DB.prepare('SELECT nombre, texto, hecha FROM fid_versiones WHERE id = ?').bind(Number(ruta.slice(17)) || 0).first(); return v ? json(v) : mal('Esa versión ya no está.', 404); }
  return null;
}

export async function admin(ruta, post, req, env, yo) {
  if (ruta.startsWith('contrato')) return itera(ruta, post, req, env, yo);
  if (ruta === 'fideicomiso' && !post) {
    const [cfg, corrida, { results }] = await Promise.all([env.ACCESO.get('fideicomiso', 'json'), env.ACCESO.get('inversion', 'json'), env.DB.prepare(`SELECT id, lado, alias, aporta, orden, vence, (clave IS NOT NULL) AS liga, recibida, ${CAMPOS.join(', ')} FROM partes ORDER BY CASE lado WHEN 'inversion' THEN 1 WHEN 'terreno' THEN 2 ELSE 3 END, orden`).all()]);
    return json({ cfg: cfg || limpiaCfg({}), corrida, partes: results });
  }
  if (ruta === 'fideicomiso' && post) { let c; try { c = limpiaCfg(await req.json()); } catch { return mal('Hay un número fuera de rango.'); } await env.ACCESO.put('fideicomiso', JSON.stringify(c)); return json({ ok: true, cfg: c }); }
  if (ruta === 'parte' && post) {
    const c = await req.json(), id = c.id ? String(c.id) : null;
    if (id && c.borrar === true) { const r = await env.DB.prepare('DELETE FROM partes WHERE id = ?').bind(id).run(); return r.meta.changes ? json({ ok: true }) : mal('Esa persona ya no está.', 404); }
    if (id && c.liga === true) {
      const clave = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, ''), vence = iso(Date.now() + DIAS * 864e5);
      const r = await env.DB.prepare('UPDATE partes SET clave = ?2, vence = ?3 WHERE id = ?1').bind(id, await huella(clave), vence).run();
      return r.meta.changes ? json({ clave, vence }) : mal('Esa persona ya no está.', 404);
    }
    if (id && c.datos) { const { d, mal: falta } = datos(c.datos); if (falta) return mal(falta); return (await env.DB.prepare('SELECT 1 FROM partes WHERE id = ?').bind(id).first()) ? guarda(env, id, d) : mal('Esa persona ya no está.', 404); }
    const alias = texto(c.alias, 60), aporta = Number(c.aporta ?? 0); if (!Number.isInteger(aporta) || aporta < 0 || aporta > 1e10) return mal('Revisa el monto.');
    if (id) { if (!alias) return mal('Falta cómo le decimos.'); const r = await env.DB.prepare('UPDATE partes SET alias = ?2, aporta = ?3 WHERE id = ?1').bind(id, alias, aporta).run(); return r.meta.changes ? json({ ok: true }) : mal('Esa persona ya no está.', 404); }
    const cuantos = Number(c.cuantos ?? 1); if (!LADOS.includes(c.lado) || !Number.isInteger(cuantos) || cuantos < 1 || cuantos > 12) return mal('Elige de qué lado participa y cuántas personas son.');
    const { n } = await env.DB.prepare('SELECT COUNT(*) AS n FROM partes').first(); if (n + cuantos > TOPE) return mal(`Caben ${TOPE} personas.`, 409);
    if (c.lado === 'inversion' && (await env.DB.prepare("SELECT COUNT(*) AS n FROM partes WHERE lado = 'inversion'").first()).n + cuantos > SOCIOS) return mal(`El dinero lo ponen como máximo ${SOCIOS} socios.`, 409);
    const { u } = await env.DB.prepare('SELECT COALESCE(MAX(orden), 0) AS u FROM partes WHERE lado = ?').bind(c.lado).first(), base = { inversion: 'Inversionista', terreno: 'Dueño del terreno', operador: 'Capital Torreón' }[c.lado];
    await env.DB.batch(Array.from({ length: cuantos }, (_, i) => env.DB.prepare('INSERT INTO partes (id, lado, alias, aporta, orden) VALUES (?,?,?,?,?)').bind(crypto.randomUUID(), c.lado, alias || (c.lado === 'operador' && !u && !i ? base : `${base} ${u + i + 1}`), aporta, u + i + 1)));
    return json({ ok: true });
  }
  // Los montos de todos en una sola orden: se cambian juntos o no se cambian
  if (ruta === 'aportes' && post) {
    const l = (await req.json()).aportes; if (!Array.isArray(l) || !l.length || l.length > TOPE || l.some((x) => !Number.isInteger(x.aporta) || x.aporta < 0 || x.aporta > 1e10)) return mal('Revisa los montos.');
    await env.DB.batch(l.map((x) => env.DB.prepare("UPDATE partes SET aporta = ?2 WHERE id = ?1").bind(String(x.id), x.aporta))); return json({ ok: true });
  }
  return null;
}
export const limpieza = (env) => env.DB.prepare('UPDATE partes SET clave = NULL, vence = NULL WHERE vence < ?').bind(iso()).run();
