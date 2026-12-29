// Pasa cada producto del catálogo a un archivo que Blender pueda fotografiar.   node saca.mjs <carpeta> [clave,clave…]
import fs from 'node:fs';
import { PALETA } from '../../publico/src/motor/materiales.js';
import { PALETA_MUESTRA } from '../../publico/src/motor/muestras.js';
import { suelto } from '../../publico/src/motor/suelto.js';
const [, , dir, solo] = process.argv, { PRODUCTOS } = process.env.DATOS ? await import(process.env.DATOS) : await import('../../publico/admin-productos-datos.js');
const quiero = solo && new Set(solo.split(',')), out = {}, b = []; let off = 0;
for (const x of PRODUCTOS) {
  if (!x.f || quiero && !quiero.has(x.c)) continue;
  try {
    const partes = suelto(x.f, x.v).map((p) => { const a = {}; for (const n of ['position', 'normal', 'uv', 'leno', 'hilada']) { const t = p.geometry.attributes[n]; if (!t) continue; const q = Float32Array.from(t.array); a[n] = [off, t.itemSize, t.count]; b.push(Buffer.from(q.buffer)); off += q.byteLength; } return [p.mat, a]; });
    if (!partes.length) throw new Error('no dibujó nada'); if (partes.some(([, a]) => a.position[2] === 0)) throw new Error('malla vacía');
    out[x.c] = { partes, cam: x.cam || null, muro: x.muro ?? null, luz: x.luz || null };
  } catch (e) { console.log('FALLA', x.c, x.n, e.message.slice(0, 160)); process.exitCode = 1; }
}
fs.writeFileSync(dir + '/p.bin', Buffer.concat(b)); fs.writeFileSync(dir + '/p.json', JSON.stringify({ paleta: { ...PALETA, ...PALETA_MUESTRA }, out }));
console.log(Object.keys(out).length, 'productos,', (off / 1e6).toFixed(0), 'MB');
