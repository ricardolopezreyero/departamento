// ─────────────────────────────────────────────────────────────────────────────
//  LEER · saca los datos de una constancia de situación fiscal, en el navegador de quien la sube. El PDF no sale de su equipo.
//  `lee` trabaja con texto puro: por eso se puede probar sin navegador, y el servidor usa de aquí la revisión del RFC.
// ─────────────────────────────────────────────────────────────────────────────
const PDF = '/constancia/pdf.min.mjs', OBRERO = '/constancia/pdf.worker.min.mjs';

const esFecha = (aa, mm, dd) => { const d = new Date(Date.UTC(2000 + +aa, +mm - 1, +dd)); return d.getUTCMonth() === +mm - 1 && d.getUTCDate() === +dd; };
export const esRFC = (r) => { const m = /^([A-ZÑ&]{3,4})(\d\d)(\d\d)(\d\d)[A-Z\d]{2}[A\d]$/.exec(r || ''); return !!m && !/^X[AE]XX010101000$/.test(r) && esFecha(m[2], m[3], m[4]); };
export const esMoral = (r) => (r || '').length === 12;

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
// Los rótulos de la constancia. El valor de uno termina donde empieza el siguiente
const ROTULOS = { rfc: 'RFC', curp: 'CURP', nombres: 'Nombre \\(s\\)', ap1: 'Primer Apellido', ap2: 'Segundo Apellido', razon: 'Denominación\\/Razón Social', capital: 'Régimen Capital', comercial: 'Nombre Comercial', inicio: 'Fecha inicio de operaciones', estatus: 'Estatus en el padrón', cambio: 'Fecha de último cambio de estado',
  cp: 'Código Postal', tipo: 'Tipo de Vialidad', calle: 'Nombre de Vialidad', ext: 'Número Exterior', int: 'Número Interior', colonia: 'Nombre de la Colonia', localidad: 'Nombre de la Localidad', municipio: 'Nombre del Municipio o Demarcación Territorial', estado: 'Nombre de la Entidad Federativa', entre: 'Entre Calle', y: 'Y Calle', correo: 'Correo Electrónico', tel: 'Tel\\. ?(?:Fijo|Móvil)[^:]{0,20}', dom: 'Estado del domicilio[^:]{0,40}', act: 'Actividades Económicas', reg: 'Regímenes', obl: 'Obligaciones' };
const patron = new RegExp(Object.entries(ROTULOS).map(([k, r]) => `(?<${k}>${r.replaceAll(' (', ' ?(').replaceAll(' ', '\\s+')}\\s*:)`).join('|') + '|(?<corte>Datos\\s+del\\s+domicilio\\s+registrado|Datos\\s+de\\s+Identificación|Sus\\s+datos\\s+personales|Cadena\\s+Original|Contacto\\b|Av\\.\\s+Hidalgo|¶)', 'gi');
const ESTADOS = ['Aguascalientes', 'Baja California Sur', 'Baja California', 'Campeche', 'Coahuila de Zaragoza', 'Colima', 'Chiapas', 'Chihuahua', 'Ciudad de México', 'Durango', 'Guanajuato', 'Guerrero', 'Hidalgo', 'Jalisco', 'Michoacán de Ocampo', 'Morelos', 'Nayarit', 'Nuevo León', 'Oaxaca', 'Puebla', 'Querétaro', 'Quintana Roo', 'San Luis Potosí', 'Sinaloa', 'Sonora', 'Tabasco', 'Tamaulipas', 'Tlaxcala', 'Veracruz de Ignacio de la Llave', 'Yucatán', 'Zacatecas', 'México'];
const liso = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim(), entidad = (t) => ESTADOS.find((e) => liso(t).startsWith(liso(e))) || titulo(t);
const titulo = (t) => t.toLowerCase().replace(/(^|[\s.(-])(\p{L})/gu, (_, a, b) => a + b.toUpperCase()).replace(/ (De|Del|La|Las|Los|El|Y) /g, (x) => x.toLowerCase()).replace(/ (De|Del|La|Las|Los|El|Y) /g, (x) => x.toLowerCase());

export function lee(crudo) {
  const t = crudo.normalize('NFC').replace(/P[áa]gina\s*\[?\s*\d+\s*\]?\s*de\s*\[?\s*\d+\s*\]?/gi, ' ¶ ').replace(/[ \t\u00a0]+/g, ' ');
  if (t.replace(/\s/g, '').length < 60) return { mal: 'Este PDF es una foto y no trae texto. Descárgala otra vez del SAT, o escribe tus datos.' };
  const v = {}, marcas = [...t.matchAll(patron)];
  marcas.forEach((m, i) => { const [k] = Object.entries(m.groups).find((x) => x[1]); if (k === 'corte' || k in v) return; const x = t.slice(m.index + m[0].length, marcas[i + 1]?.index ?? t.length); v[k] = k === 'reg' ? x : x.replace(/\s+/g, ' ').trim(); });
  const rfc = (v.rfc || '').replace(/\s/g, '').toUpperCase().slice(0, 13).match(/^[A-ZÑ&]{3,4}\d{6}[A-Z\d]{3}/)?.[0] || '';
  if (!/situaci[óo]n\s+fiscal/i.test(t) || !esRFC(rfc)) return { mal: 'Este PDF no parece una constancia de situación fiscal. Revisa que sea la del SAT.' };
  const limpio = (x) => (x || '').replace(/\s+/g, ' ').trim(), moral = esMoral(rfc);
  const nombre = moral ? limpio(`${v.razon || ''} ${v.capital || ''}`) : limpio([v.nombres, v.ap1, v.ap2].filter(Boolean).join(' '));
  const cp = (v.cp || '').match(/\d{5}/)?.[0] || '';
  const domicilio = [limpio(`${titulo(v.tipo || '')} ${titulo(v.calle || '')} ${v.ext || ''}`), v.int && `interior ${v.int}`, v.colonia && `colonia ${titulo(v.colonia)}`, cp && `C.P. ${cp}`, titulo(v.municipio || ''), entidad(v.estado || '')].map(limpio).filter(Boolean).join(', ').replace(/ (De|Del|La|Las|Los|El|Y)(?= )/g, (x) => x.toLowerCase());
  // Solo los regímenes vivos: los que ya terminaron traen segunda fecha
  const regimen = [...limpio((v.reg || '').replace(/R[ée]gimen\s+Fecha\s+(?:de\s+)?Inicio\s+Fecha\s+(?:de\s+)?Fin/i, ' ')).matchAll(/([^\d]{6,}?)\s*(\d\d\/\d\d\/\d{4})(?:\s+(\d\d\/\d\d\/\d{4}))?/g)].filter((m) => !m[3]).map((m) => m[1].trim()).join('; ');
  const f = t.match(/\bA\s+(\d{1,2})\s+DE\s+([A-ZÁÉÍÓÚ]+)\s+DE\s+(\d{4})/i), mes = f ? MESES.indexOf(f[2].toLowerCase()) + 1 : 0;
  return { datos: { rfc, curp: moral ? '' : (v.curp || '').replace(/\s/g, '').slice(0, 18), nombre, regimen, domicilio, cp, emitida: mes ? `${f[3]}-${String(mes).padStart(2, '0')}-${f[1].padStart(2, '0')}` : '' }, estatus: (v.estatus || '').toUpperCase().split(' ')[0] };
}

// El texto del PDF, renglón por renglón: el lector lo entrega en pedazos con su posición.
// El domicilio viene en dos columnas y sus renglones se parten: ahí se lee completa la izquierda y luego la derecha
export async function textoDe(doc) {
  const hojas = []; let dom = false;
  for (let n = 1; n <= Math.min(doc.numPages, 6); n++) {
    const hoja = await doc.getPage(n), medio = hoja.getViewport({ scale: 1 }).width * 0.47, { items } = await hoja.getTextContent(), filas = [];
    for (const x of items) { if (!x.str.trim()) continue; const y = x.transform[5], f = filas.find((q) => Math.abs(q.y - y) < 3); (f || filas[filas.push({ y, l: [] }) - 1]).l.push(x); }
    const sale = []; let izq = [], der = []; const vacia = () => { sale.push(...izq, ...der); izq = []; der = []; };
    for (const f of filas.sort((a, b) => b.y - a.y)) {
      const l = f.l.sort((a, b) => a.transform[4] - b.transform[4]), t = (q) => q.map((x) => x.str).join(' '), todo = t(l);
      if (/Actividades\s+Econ[óo]micas|P[áa]gina\s*\[|^\s*Contacto\b/i.test(todo)) { vacia(); if (/Actividades/i.test(todo)) dom = false; }
      if (dom && !/P[áa]gina\s*\[/.test(todo)) { izq.push(t(l.filter((x) => x.transform[4] < medio))); der.push(t(l.filter((x) => x.transform[4] >= medio))); } else sale.push(todo);
      if (/Datos\s+del\s+domicilio\s+registrado/i.test(todo)) dom = true;
    }
    vacia(); hojas.push(sale.join('\n'));
  }
  return hojas.join('\n¶\n');
}
export async function abre(archivo) {
  if (archivo.size > 8e6) return { mal: 'El archivo pesa demasiado. La constancia del SAT pesa menos de 1 MB.' };
  try {
    const lector = await import(PDF); lector.GlobalWorkerOptions.workerSrc = OBRERO;
    return lee(await textoDe(await lector.getDocument({ data: new Uint8Array(await archivo.arrayBuffer()), isEvalSupported: false }).promise));
  } catch (e) { console.error(e); return { mal: e.name === 'PasswordException' ? 'Este PDF tiene contraseña. Sube uno sin contraseña.' : 'No pudimos abrir ese archivo. Tiene que ser el PDF de la constancia.' }; }
}
