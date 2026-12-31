#!/usr/bin/env python3
"""GALERÍA · saca las fotos de /galeria en dos tamaños (grande y miniatura) a partir de los originales.
   Los originales no están en el repositorio: out/renders, publico/fotos y el video maestro.
   Una foto mejorada se deja en ~/Code/vuelo-departamento/unreal/mejoradas/<id>.(png|jpg) y se vuelve a correr esto:
   sustituye a la anterior y queda marcada como mejorada.      Uso: python3 herramientas/galeria.py"""
import json, subprocess
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image, ImageOps
R = Path(__file__).resolve().parent.parent
V = Path.home() / 'Code/vuelo-departamento'; MEJ, ORI = V / 'unreal/mejoradas', V / 'unreal/originales'
LISTA, G, M = R / 'publico/galeria/fotos.json', R / 'publico/galeria/g', R / 'publico/galeria/m'

def original(x):
    de = x['de']
    if de[0] == 'v' and de[1:].replace('.', '').isdigit():                 # un cuadro del video, en 4K
        f = ORI / f"{x['id']}.jpg"; f.parent.mkdir(parents=True, exist_ok=True)
        if not f.exists(): subprocess.run(['ffmpeg', '-v', 'error', '-ss', de[1:], '-i', V / 'video/entrega/maestro.mp4', '-frames:v', '1', '-q:v', '2', f], check=True)
        return f
    for f in (R / f'out/renders/f-{de}.jpg', R / f'out/renders/f-{de}.png', R / f'publico/fotos/{de}.webp'):
        if f.exists(): return f
    raise FileNotFoundError(de)

def una(x):
    buena = next((f for e in ('png', 'jpg', 'jpeg', 'webp') if (f := MEJ / f"{x['id']}.{e}").exists()), None)
    im = ImageOps.exif_transpose(Image.open(buena or original(x))).convert('RGB')
    x['mejorada'] = bool(buena)
    pano = im.width / im.height > 2
    a = ImageOps.contain(im, (2400, 2400) if pano else (1800, 1800), Image.LANCZOS); a.save(G / f"{x['id']}.webp", quality=82, method=6)
    ImageOps.contain(im, (1200, 1200) if pano else (720, 720), Image.LANCZOS).save(M / f"{x['id']}.webp", quality=76, method=6)
    x['w'], x['h'] = a.size
    return x

l = json.loads(LISTA.read_text()); G.mkdir(parents=True, exist_ok=True); M.mkdir(parents=True, exist_ok=True)
with ThreadPoolExecutor(8) as e: l = list(e.map(una, l))
ids = {x['id'] for x in l}
for f in [*G.glob('*.webp'), *M.glob('*.webp')]:
    if f.stem not in ids: f.unlink()
LISTA.write_text('[\n' + ',\n'.join('  ' + json.dumps(x, ensure_ascii=False) for x in l) + '\n]\n')
print(len(l), 'fotos ·', sum(x['mejorada'] for x in l), 'mejoradas ·', round(sum(f.stat().st_size for d in (G, M) for f in d.iterdir()) / 1e6, 1), 'MB')
