// ─────────────────────────────────────────────────────────────────────────────
//  ESTUDIO · sirve el molde en esta máquina y guarda en out/renders lo que se retrata
//  node herramientas/estudio.mjs   →  http://127.0.0.1:8790/molde
//  En la consola: (await import('/herramientas/estudio.js')).retratar('sala', 2400, 1500)
// ─────────────────────────────────────────────────────────────────────────────
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const RAIZ = new URL('..', import.meta.url).pathname, SALIDA = join(RAIZ, 'out/renders');
const TIPO = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp' };
await mkdir(SALIDA, { recursive: true });

createServer(async (req, res) => {
  const ruta = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (req.method === 'POST') {
    const nombre = ruta.slice(1);
    if (!/^[\w-]+\.(jpg|png)$/.test(nombre)) { res.writeHead(400).end(); return; }
    const partes = []; for await (const p of req) partes.push(p);
    await writeFile(join(SALIDA, nombre), Buffer.concat(partes)); res.end('ok'); return;
  }
  const base = ruta.startsWith('/herramientas/') ? RAIZ : join(RAIZ, 'publico');
  const archivo = join(base, ruta === '/' ? 'inicio.html' : extname(ruta) ? ruta : ruta === '/3d' ? 'tresde.html' : ruta + '.html');
  try { const d = await readFile(archivo); res.writeHead(200, { 'content-type': TIPO[extname(archivo)] || 'application/octet-stream', 'cache-control': 'no-store' }).end(d); }
  catch { res.writeHead(404).end('no existe'); }
}).listen(8790, '127.0.0.1', () => console.log('Estudio en http://127.0.0.1:8790/molde'));
