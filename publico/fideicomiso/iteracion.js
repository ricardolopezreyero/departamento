// ─────────────────────────────────────────────────────────────────────────────
//  ITERACIÓN · el contrato se corrige a mano sin perder el texto que sale de los datos
//  Cada párrafo tiene una clave: la sección donde está y su lugar en ella. Un cambio guarda el texto de origen y el nuevo.
//  Si el texto de origen ya no es el que se corrigió (cambió un dato o el párrafo), el cambio no se aplica solo: se manda a revisar.
//  Nada se borra: cada cambio es un renglón más, y vale el último de cada párrafo.
// ─────────────────────────────────────────────────────────────────────────────
const EDITA = new Set(['aviso', 'p', 'inciso', 'notorio', 'formula', 'cierre']);
export const slug = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);

// Le pone a cada bloque su sección y, si es texto, su clave. Devuelve las secciones en orden
export function claves(B) {
  const secciones = [{ k: 'inicio', nombre: 'Encabezado' }]; let sec = secciones[0], n = 0;
  for (const b of B) {
    if (b.t === 'parte' || b.t === 'h') { const nombre = b.c || b.x.replace(/\.$/, ''); let k = slug(nombre); while (secciones.some((s) => s.k === k)) k += '-2'; sec = { k, nombre, clausula: b.t === 'h' }; n = 0; secciones.push(sec); b.sec = k; b.titulo = true; continue; }
    b.sec = sec.k; if (EDITA.has(b.t)) b.k = `${sec.k}/${++n}`;
  }
  return secciones;
}

// Aplica sobre los bloques el último cambio de cada párrafo. texto '' = se quitó; texto null = se regresó al original
export function aplica(B, cambios) {
  const ult = new Map(); for (const c of cambios) ult.set(c.ancla, c);
  const por = new Map(B.filter((b) => b.k).map((b) => [b.k, b])), revisar = [], nuevos = new Map(), sal = [];
  for (const c of ult.values()) {
    if (c.texto === null) continue;
    const [base, extra] = c.ancla.split('+');
    if (extra) { if (c.texto) nuevos.set(base, [...(nuevos.get(base) || []), c]); continue; }
    let b = por.get(base); if (!b || b.cambio || (b.original ?? b.x) !== c.antes) b = B.find((x) => x.k && !x.cambio && x.sec === base.split('/')[0] && x.x === c.antes);       // el párrafo se recorrió dentro de su sección
    if (!b) { revisar.push(c); continue; }
    b.cambio = c; b.original = b.x; if (c.texto) b.x = c.texto; else b.quitado = true;
  }
  for (const b of B) { sal.push(b); for (const c of nuevos.get(b.k) || []) sal.push({ t: 'p', x: c.texto, k: c.ancla, sec: b.sec, cambio: c, nuevo: true }); nuevos.delete(b.k); }
  for (const l of nuevos.values()) revisar.push(...l);
  return { bloques: sal, revisar };
}

export const limpios = (B) => B.filter((b) => !b.quitado);
// Lo que se publica en la aplicación para firmar: el contrato sin el aviso de que es un proyecto
export const paraFirmar = (B) => limpios(B).filter((b) => b.t !== 'aviso');
// El contrato en texto corrido: es lo que se guarda en cada versión
export const plano = (B) => limpios(B).filter((b) => b.t !== 'salto').map((b) => (b.t === 'diagrama' ? `[Diagrama] ${b.alt}` : b.t === 'tabla' ? [b.cab, ...b.filas, ...(b.pie ? [b.pie] : [])].map((f) => f.join(' | ')).join('\n') : b.t === 'firmas' ? b.l.map((f) => `${f.n} — ${f.papel}`).join('\n') : (b.t === 'inciso' ? b.n + ' ' : '') + b.x)).join('\n\n').replace(/\*\*/g, '').replace(/\[\[(.+?)\]\]/g, '[FALTA: $1]');
