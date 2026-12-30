// ─────────────────────────────────────────────────────────────────────────────
//  CAPTURAS · fotos de la app con datos de ejemplo, para enseñarla a quien está en lista de espera
//  node herramientas/capturas.mjs            → publico/capturas/*.webp
//  node herramientas/capturas.mjs revisa     → out/app/*.png, todas las pantallas en celular y en computadora
//  No usa el servidor ni la base: las respuestas están aquí, así nunca sale el dato de nadie.
// ─────────────────────────────────────────────────────────────────────────────
import { spawn, execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdtempSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, extname } from 'node:path';
import { excede, mueveMes } from '../publico/app/gasto.js';
const RAIZ = new URL('..', import.meta.url).pathname, HOST = 'http://muestra.test', revisa = process.argv[2] === 'revisa';
const HOY = '2027-09-14', yo = { nombre: 'Ana', correo: 'ana@ejemplo.mx', foto: '', admin: false }, viaje = { id: 'v', carro: 1, viene: 'A', de: 'P6', a: 'L', faltan: 14, total: 22, sale: 22, destino: 38, estado: 'viene' };
const gente = [0, 0, 0, 0, 0, 2, 5, 7, 6, 3, 2, 1, 1, 2, 1, 2, 4, 6, 9, 10, 7, 4, 2, 1], turno = (dia, terraza, alberca = true, mas = {}) => ({ dia, de: 'SL01-6A', t: ['Terraza A', 'Terraza B', 'Terraza C', 'Terraza d'].indexOf(terraza.slice(0, 9)), terraza, alberca, estado: 'tuyo', cedido: false, grados: 30, ...mas });
const SUYOS = [0, 1, 2, 3, 6, 7, 8];
const APARTO = { id: 'a', lugar: 'gimnasio', nombre: 'Gimnasio', dia: HOY, hora: 7, personas: 1, creado: '2027-09-14T02:12:00Z' };
// Un año de ejemplo, con dos meses de calor en los que se pasó de luz
const CONSUMOS = (() => {
  const luz = [402, 428, 390, 418, 476, 588, 684, 742, 758, 640, 512, 431, 190], agua = [11.6, 11.8, 11.2, 12, 12.9, 14, 15.1, 15.8, 15.5, 14.2, 13, 12.2, 5.1], baja = [280, 310, 290, 335, 320, 350, 372, 410, 395, 340, 360, 350, 162], t = { luz: 700, agua: 20, precio_luz: 3, precio_agua: 30 };
  return { hoy: HOY, ejemplo: false, dias: 14, actualizado: '2027-09-14T10:30:00Z', corte: { mes: { luz: 221, agua: 5.9, baja: 158, sube: 16 }, anio: { luz: 236, agua: 6.4, baja: 140, sube: 13 } }, meses: luz.map((l, i) => ({ mes: mueveMes(HOY.slice(0, 7), i - 12), luz: l, agua: agua[i], baja: baja[i], sube: Math.round(baja[i] / 10), incluye: { luz: 700, agua: 20 }, precio: { luz: 3, agua: 30 }, excede: { luz: excede(l, t, 'luz'), agua: excede(agua[i], t, 'agua') }, promedio: { luz: Math.round(l * 1.08), agua: Math.round(agua[i] * 10.6) / 10 } })) };
})();
const API = (r, conViaje, lugar = 'gimnasio', juntos = ['gimnasio', 'workspace'].includes(lugar)) => ({
  mia: { yo, solicitud: null }, 'cabina/estado': { viaje: null, fuera: false, bloqueado: 0 }, 'cabina/codigo': { ok: true, tipo: 'entrega', segundos: 20, otro: 0 },
  'app/mia': { yo, depto: '6A', demo: false, real: true, lugares: { casa: 'P6', auto: 'E4' }, carro: 1, hoy: { dia: HOY, hora: 5 }, rooftop: false, apartados: [APARTO], grados: { min: 26, max: 32, base: 29 }, turno: { abre: 10, horas: 18 }, proximo: turno('2027-09-18', 'Terraza A, con alberca'), ultima: { nombre: 'La cena', tipo: 'entrega', cuando: '2027-09-14T02:40:00Z' }, fuera: [], viaje: null },
  'app/contrato': { hoy: HOY, contrato: { inicio: '2027-05-01', renta: 55000, hasta: '2028-02-01', aviso: null, siguiente: '2027-10-01' } },
  'app/elevador': { viaje: conViaje ? viaje : null, rooftop: false },
  'app/codigos': { maxPersonas: 3, casa: { id: 'c', tipo: 'casa', nombre: 'El de siempre', codigo: '7304', usos: 41, ultimo: '2027-09-14T01:20:00Z' }, personas: [{ id: 'p', tipo: 'persona', nombre: 'Sofía', codigo: '5816', usos: 9, ultimo: '2027-09-13T22:05:00Z' }], otros: [{ id: '1', tipo: 'familiar', nombre: 'Mamá', codigo: '418605', usos: 6, ultimo: '2027-09-12T18:00:00Z' }, { id: '3', tipo: 'visita', nombre: 'Luis', codigo: '730926', usos: 0, desde: '2027-09-15T06:00:00Z', hasta: '2027-09-16T06:00:00Z' }, { id: '2', tipo: 'entrega', nombre: 'El súper', codigo: '905271', usos: 0, desde: '2027-09-15T00:10:00Z', hasta: '2027-09-15T01:10:00Z' }] },
  'app/visitas': { visitas: [['La cena', 'entrega', '14T02:40'], ['El de siempre', 'casa', '14T01:20'], ['Sofía', 'persona', '13T22:05'], ['Mamá', 'familiar', '12T18:00'], ['Limpieza', 'visita', '10T15:02']].map(([nombre, tipo, c], i) => ({ id: i, nombre, tipo, carro: 1, foto: i === 4 ? 0 : 1, cuando: `2027-09-${c}:00Z` })) },
  'app/apartar': { lugar, hoy: HOY, ahora: 5, dias: Array.from({ length: 15 }, (_, i) => { const mia = (h) => +(lugar === 'gimnasio' ? h === 7 && SUYOS.includes(i) : lugar === 'sala1' && h === 12 && i === 1); return { dia: `2027-09-${14 + i}`, mias: Array.from({ length: 24 }, (_, h) => mia(h)), van: Array.from({ length: 24 }, (_, h) => mia(h) + (juntos ? Math.min(11, Math.max(0, Math.round((lugar === 'gimnasio' ? gente[h] : gente[23 - h] / 2) * (0.6 + (i * 7 % 5) / 5)))) : +((h * 5 + i * 3) % 7 === 0 && h > 7 && !mia(h)))) }; }), mios: [...SUYOS.map((i) => ({ ...APARTO, id: 'a' + i, dia: `2027-09-${14 + i}` })), { ...APARTO, id: 'b', lugar: 'sala1', nombre: 'Sala de juntas 1', dia: '2027-09-15', hora: 12 }] },
  'app/avisos': { llave: '' }, 'app/consumos': CONSUMOS,
  'app/rooftop': { turnos: [turno('2027-09-18', 'Terraza A, con alberca'), turno('2027-09-29', 'Terraza B, con alberca'), turno('2027-10-10', 'Terraza C, con alberca', true, { estado: 'libre' }), turno('2027-10-21', 'Terraza del atardecer, sin alberca', false)], libres: [turno('2027-09-16', 'Terraza B, con alberca', true, { de: '4D' })] },
}[r]);
// Las fotos de la bitácora de muestra son siluetas: aquí no sale la cara de nadie
const cara = (i) => { const [f, p, r] = [['#6b5a48', '#d9b38c', '#c2562d'], ['#4d5a55', '#c99a72', '#e8e2d6'], ['#5a4a3c', '#e3bd98', '#2f6f5e'], ['#58503f', '#b98560', '#7a4a86']][i % 4]; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect width="96" height="96" fill="${f}"/><path d="M10 100c2-24 17-34 38-34s36 10 38 34z" fill="${r}"/><path d="M40 56h16v14q-8 7-16 0z" fill="${p}"/><circle cx="48" cy="42" r="18" fill="${p}"/><path d="M29 42c-2-18 8-25 19-25s21 7 19 25c-4-9-9-12-19-12s-15 3-19 12z" fill="#2a211b"/></svg>`; };
const TIPO = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.webmanifest': 'application/json' };

const dir = mkdtempSync(join(tmpdir(), 'capturas-')), chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + dir, '--no-first-run', '--hide-scrollbars', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
try {
  const puerto = await new Promise((si, no) => { let t = ''; chrome.stderr.on('data', (d) => { t += d; const m = /DevTools listening on ws:\/\/[^:]+:(\d+)/.exec(t); if (m) si(m[1]); }); setTimeout(() => no(new Error('Chrome no abrió')), 20000).unref(); });
  async function toma(vista, archivo, w, h, { viaja = false, alto = false, antes = '', escala = 2, pagina = '/app' } = {}) {
    const t = await (await fetch(`http://127.0.0.1:${puerto}/json/new?about:blank`, { method: 'PUT' })).json(), ws = new WebSocket(t.webSocketDebuggerUrl), esp = new Map(); let n = 0; const fallas = [];
    await new Promise((r) => { ws.onopen = r; }); const cdp = (method, params = {}) => new Promise((si) => { esp.set(++n, si); ws.send(JSON.stringify({ id: n, method, params })); });
    ws.onmessage = ({ data }) => {
      const m = JSON.parse(data); if (m.id) { esp.get(m.id)?.(m.result); esp.delete(m.id); return; }
      if (m.method === 'Runtime.exceptionThrown') fallas.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
      if (m.method !== 'Fetch.requestPaused') return;
      const u = new URL(m.params.request.url), da = (code, tipo, cuerpo) => cdp('Fetch.fulfillRequest', { requestId: m.params.requestId, responseCode: code, responseHeaders: [{ name: 'content-type', value: tipo }], body: Buffer.from(cuerpo).toString('base64') });
      if (u.pathname.startsWith('/api/app/foto/')) return da(200, 'image/svg+xml', cara(+u.pathname.slice(-1)));
      if (u.pathname.startsWith('/api/')) { const d = API(u.pathname.slice(5), viaja, u.searchParams.get('lugar') || undefined); return da(d ? 200 : 404, 'application/json', JSON.stringify(d || { error: 'sin ejemplo: ' + u.pathname })); }
      const f = join(RAIZ, 'publico', u.pathname === pagina ? pagina + '.html' : u.pathname); existsSync(f) ? da(200, TIPO[extname(f)] || 'application/octet-stream', readFileSync(f)) : da(404, 'text/plain', '');
    };
    await cdp('Page.enable'); await cdp('Runtime.enable'); await cdp('Fetch.enable', { patterns: [{ urlPattern: HOST + '/*' }] }); await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: escala, mobile: w < 700 });
    await cdp('Page.navigate', { url: `${HOST}${pagina}#${vista}` }); const js = async (e) => (await cdp('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true })).result?.value;
    for (let i = 0; i < 60 && !(await js("!!document.querySelector('#vista h1, .pantalla b') && !document.querySelector('[aria-busy]')")); i++) await new Promise((r) => setTimeout(r, 100));
    await js("document.fonts.ready.then(() => Promise.all([...document.images].map((i) => { i.loading = 'eager'; return i.decode().catch(() => 0); }))).then(() => 1)"); if (antes) await js(antes); await new Promise((r) => setTimeout(r, 350));
    const ancho = await js('document.documentElement.scrollWidth'); if (ancho > w) fallas.push(`se sale de la pantalla: ${ancho} de ${w}`);
    const chico = await js("[...document.querySelectorAll('main button, main a')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.height < 44) && getComputedStyle(e).display !== 'inline'; }).map((e) => e.textContent.trim().slice(0, 20) + ' ' + Math.round(e.getBoundingClientRect().height)).join(', ')"); if (chico) fallas.push('botón chico: ' + chico);
    const { data } = await cdp('Page.captureScreenshot', { format: 'png', captureBeyondViewport: alto, ...(alto ? { clip: { x: 0, y: 0, width: w, height: Math.min(await js('document.documentElement.scrollHeight'), 4000), scale: 1 } } : {}) });
    writeFileSync(archivo, Buffer.from(data, 'base64')); await Promise.race([cdp('Page.close'), new Promise((r) => { ws.onclose = r; setTimeout(r, 2000); })]); ws.close(); fallas.forEach((f) => console.log('✗', vista, w, f)); console.log('·', archivo.replace(RAIZ, ''));
  }
  const todo = ['inicio', 'elevador', 'visitas', 'rooftop', 'gimnasio', 'oficina', 'cine', 'consumos', 'contrato'];
  if (revisa) await Promise.all([...todo.flatMap((v) => [toma(v, `${RAIZ}out/app/${v}-cel.png`, 390, 844, { alto: true, escala: 1.5 }), toma(v, `${RAIZ}out/app/${v}-pc.png`, 1280, 800, { escala: 1 }), toma(v, `${RAIZ}out/app/${v}-320.png`, 320, 640, { escala: 1 })]), toma('elevador', `${RAIZ}out/app/viaje-cel.png`, 390, 844, { viaja: true, escala: 1.5 }), toma('gimnasio', `${RAIZ}out/app/aparta-cel.png`, 390, 844, { escala: 1.5, antes: "document.querySelector('[data-h=\"18\"]').click(); document.querySelector('.dias15').scrollIntoView()" })]);
  if (revisa) { const p = { pagina: '/ingreso', escala: 1 }, k = { pagina: '/cabina', escala: 1 }; await Promise.all([...['elevador', 'visitas', 'rooftop', 'gimnasio', 'oficina', 'consumos'].flatMap((v) => [toma(v, `${RAIZ}out/app/venta-${v}-pc.png`, 1280, 900, { ...p, alto: true }), toma(v, `${RAIZ}out/app/venta-${v}-cel.png`, 390, 844, { ...p, alto: true })]), toma('', `${RAIZ}out/app/cabina.png`, 420, 860, k), toma('', `${RAIZ}out/app/cabina-320.png`, 320, 640, k), toma('', `${RAIZ}out/app/cabina-2.png`, 420, 860, { ...k, antes: "document.querySelector('[data-d=\"7\"]').click(); document.querySelector('[data-d=\"3\"]').click()" }), toma('', `${RAIZ}out/app/cabina-3.png`, 420, 860, { ...k, antes: "[7,3,0,4].forEach((d) => document.querySelector('[data-d=\"' + d + '\"]').click())" })]); }
  if (!revisa) for (const [v, o] of [['elevador', { viaja: true }], ['visitas', { antes: "document.querySelectorAll('h2')[1].scrollIntoView(); scrollBy(0, -90)" }], ['gimnasio', { antes: 'scrollTo(0, 330)' }], ['oficina', { antes: "document.querySelector('[data-l=\"sala1\"]').click(); setTimeout(() => scrollTo(0, 420), 250)" }], ['rooftop', {}], ['consumos', {}]]) { const p = join(dir, v + '.png'); await toma(v, p, 390, 780, o); execFileSync('cwebp', ['-quiet', '-q', '86', p, '-o', `${RAIZ}publico/capturas/${v}.webp`]); }
} finally { const sale = new Promise((r) => chrome.once('exit', r)), fuerza = setTimeout(() => chrome.kill('SIGKILL'), 3000); chrome.kill(); await sale; clearTimeout(fuerza); rmSync(dir, { recursive: true, force: true, maxRetries: 5 }); }
