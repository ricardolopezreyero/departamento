#!/usr/bin/env python3
"""GALERÍA · saca las fotos de /galeria en dos tamaños (grande y miniatura) a partir de los originales.
   Los originales no están en el repositorio: out/renders, publico/fotos y el video maestro.
   Si hay una toma hecha para la galería (out/renders/g-<id>.jpg) se usa esa.      Uso: python3 herramientas/galeria.py"""
import json, subprocess
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image, ImageOps
R = Path(__file__).resolve().parent.parent
V = Path.home() / 'Code/vuelo-departamento'; ORI = V / 'unreal/originales'
LISTA, G, M = R / 'publico/galeria/fotos.json', R / 'publico/galeria/g', R / 'publico/galeria/m'

def original(x):
    de = x['de']
    if (f := R / f"out/renders/g-{x['id']}.jpg").exists(): return f
    if de[0] == 'v' and de[1:].replace('.', '').isdigit():                 # un cuadro del video, en 4K
        f = ORI / f"{x['id']}.jpg"; f.parent.mkdir(parents=True, exist_ok=True)
        if not f.exists(): subprocess.run(['ffmpeg', '-v', 'error', '-ss', de[1:], '-i', V / 'video/entrega/maestro.mp4', '-frames:v', '1', '-q:v', '2', f], check=True)
        return f
    for f in (R / f'out/renders/f-{de}.jpg', R / f'out/renders/f-{de}.png', R / f'publico/fotos/{de}.webp'):
        if f.exists(): return f
    raise FileNotFoundError(de)

def chica(im, lado):                                                       # nunca se estira: una foto agrandada se ve borrosa
    im = im.copy(); im.thumbnail((lado, lado), Image.LANCZOS); return im

def una(x):
    im = ImageOps.exif_transpose(Image.open(original(x))).convert('RGB'); x.pop('mejorada', None); pano = im.width / im.height > 2
    a = chica(im, 2880 if pano else 2400); a.save(G / f"{x['id']}.webp", quality=84, method=6)
    chica(im, 1200 if pano else 900).save(M / f"{x['id']}.webp", quality=78, method=6)
    x['w'], x['h'] = a.size
    return x

l = json.loads(LISTA.read_text()); G.mkdir(parents=True, exist_ok=True); M.mkdir(parents=True, exist_ok=True)
with ThreadPoolExecutor(8) as e: l = list(e.map(una, l))
ids = {x['id'] for x in l}
for f in [*G.glob('*.webp'), *M.glob('*.webp')]:
    if f.stem not in ids: f.unlink()
LISTA.write_text('[\n' + ',\n'.join('  ' + json.dumps(x, ensure_ascii=False) for x in l) + '\n]\n')
print(len(l), 'fotos ·', min(x['h'] for x in l), 'a', max(max(x['w'], x['h']) for x in l), 'px ·', round(sum(f.stat().st_size for d in (G, M) for f in d.iterdir()) / 1e6, 1), 'MB')
