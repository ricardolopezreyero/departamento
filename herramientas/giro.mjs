// ─────────────────────────────────────────────────────────────────────────────
//  GIRO · el video del inicio, donde el edificio se arma piso por piso
//  node herramientas/giro.mjs prueba   → tres cuadros en out/renders, para revisar el encuadre
//  node herramientas/giro.mjs          → publico/giro/ancho.mp4, alto.mp4 y sus portadas
//  Necesita Google Chrome, ffmpeg y cwebp en la máquina.
// ─────────────────────────────────────────────────────────────────────────────
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os'; import { join } from 'node:path';
const RAIZ = new URL('..', import.meta.url).pathname, R = join(RAIZ, 'out/renders'), prueba = process.argv[2] === 'prueba', FPS = 25, N = FPS * 12, BASE = 'http://127.0.0.1:8790';
const FORMAS = { ancho: { w: 2400, h: 1350, sale: '1600:900', crf: 29, o: { corre: 0.17, sube: 0 }, v: { radio: 128 } }, alto: { w: 1440, h: 1620, sale: '800:900', crf: 30, o: {}, v: { radio: 128 } } };
const estudio = await fetch(BASE + '/molde').catch(() => 0) ? null : spawn(process.execPath, [join(RAIZ, 'herramientas/estudio.mjs')], { stdio: 'ignore' }); if (estudio) await new Promise((r) => setTimeout(r, 900));
const dir = mkdtempSync(join(tmpdir(), 'giro-')), ch = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + dir, '--no-first-run', '--use-angle=metal', '--enable-gpu', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
try {
  const puerto = await new Promise((si) => { let t = ''; ch.stderr.on('data', (d) => { t += d; const m = /DevTools listening on ws:\/\/[^:]+:(\d+)/.exec(t); if (m) si(m[1]); }); });
  for (const [k, f] of Object.entries(FORMAS)) {
    const t = await (await fetch(`http://127.0.0.1:${puerto}/json/new?${encodeURIComponent(BASE + '/molde')}`, { method: 'PUT' })).json(), ws = new WebSocket(t.webSocketDebuggerUrl), esp = new Map(); let n = 0; await new Promise((r) => { ws.onopen = r; });
    ws.onmessage = ({ data }) => { const m = JSON.parse(data); if (m.id) { esp.get(m.id)?.(m.result); esp.delete(m.id); } };
    const js = async (x) => { const r = await new Promise((si) => { esp.set(++n, si); ws.send(JSON.stringify({ id: n, method: 'Runtime.evaluate', params: { expression: x, awaitPromise: true, returnByValue: true } })); }); if (r?.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r?.result?.value; };
    while (!(await js("!!window.SL01 && document.body.classList.contains('listo')"))) await new Promise((r) => setTimeout(r, 200));
    await new Promise((r) => setTimeout(r, 1500)); await js(`import('/herramientas/giro.js').then((m) => { window.cuadro = m.preparar(${f.w}, ${f.h}, ${JSON.stringify(f.o)}); })`);
    const lista = prueba ? [0.16, 0.42, 0.68] : Array.from({ length: N }, (_, i) => i / N), t0 = Date.now();
    for (let i = 0; i < lista.length; i++) await js(`cuadro(${lista[i]}, 'giro-${k}-${String(i).padStart(3, '0')}', ${JSON.stringify(f.v)})`);
    await fetch(`http://127.0.0.1:${puerto}/json/close/${t.id}`); console.log(k, lista.length, 'cuadros', Math.round((Date.now() - t0) / 1000), 's'); if (prueba) continue;
    mkdirSync(join(RAIZ, 'publico/giro'), { recursive: true }); const sale = join(RAIZ, 'publico/giro', k), ent = join(R, `giro-${k}-%03d.jpg`);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', FPS, '-i', ent, '-vf', `scale=${f.sale}:flags=lanczos,format=yuv420p`, '-c:v', 'libx264', '-preset', 'veryslow', '-crf', f.crf, '-profile:v', 'high', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-movflags', '+faststart', '-an', sale + '.mp4']);
    const [w, h] = f.sale.split(':'); execFileSync('cwebp', ['-quiet', '-q', '76', '-resize', w, h, join(R, `giro-${k}-126.jpg`), '-o', sale + '.webp']);
    for (const x of readdirSync(R)) if (x.startsWith(`giro-${k}-`)) rmSync(join(R, x)); console.log(sale + '.mp4', Math.round(statSync(sale + '.mp4').size / 1024), 'KB');
  }
} finally { ch.kill(); await new Promise((r) => ch.once('exit', r)); estudio?.kill(); rmSync(dir, { recursive: true, force: true, maxRetries: 5 }); }
