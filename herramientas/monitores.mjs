// ─────────────────────────────────────────────────────────────────────────────
//  MONITORES · toma los tres tableros con números de ejemplo y los junta en publico/arte/monitores.webp,
//  la imagen que se ve en los monitores de la oficina del 3D. Se corre otra vez cuando cambie su diseño.
//  Uso: PASE=<pase de administrador en local> node herramientas/monitores.mjs   (con el servidor en localhost:8788)
// ─────────────────────────────────────────────────────────────────────────────
import { execFileSync } from 'node:child_process'; import { mkdtempSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright'), D = mkdtempSync(join(tmpdir(), 'monitores-')), B = 'http://localhost:8788';
const b = await chromium.launch({ channel: 'chrome' }), c = await b.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 0.6667 }); await c.addCookies([{ name: 'di_pase', value: process.env.PASE, url: B }]);
const p = await c.newPage(), fotos = [];
for (const t of ['tickets', 'edificio', 'negocio']) { await p.goto(`${B}/monitores?muestra#${t}`); await p.waitForSelector(`#m.${t}`); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(400); fotos.push(join(D, t + '.png')); await p.screenshot({ path: fotos.at(-1) }); }
await b.close();
execFileSync('python3', ['-c', "import sys\nfrom PIL import Image\nW=Image.new('RGB',(1280,2160))\nfor i,f in enumerate(sys.argv[2:]): W.paste(Image.open(f).convert('RGB').resize((1280,720),Image.LANCZOS),(0,720*i))\nW.save(sys.argv[1],quality=88,method=6)", 'publico/arte/monitores.webp', ...fotos]);
console.log('publico/arte/monitores.webp');
