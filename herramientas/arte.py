# Junta las portadas de los escritos en una sola imagen (8 × 6 cuadros de 256 × 168).
# El modelo la usa como "galería": cada cuadro digital toma una casilla distinta.
#   python3 herramientas/arte.py <carpeta con las portadas 600x400> publico/arte/portadas.jpg
import sys, glob
from PIL import Image

origen, salida = sys.argv[1], sys.argv[2]
COLS, FILAS, W, H = 8, 6, 256, 168
portadas = [f for f in sorted(glob.glob(origen + '/*600x400.png')) if 'escritos-ing' not in f]   # la que trae texto no entra
hoja = Image.new('RGB', (COLS * W, FILAS * H), 'white')
for i in range(COLS * FILAS):
    im = Image.open(portadas[i % len(portadas)]).convert('RGB').resize((W, H), Image.LANCZOS)
    if i >= len(portadas): im = im.rotate(180)
    hoja.paste(im, ((i % COLS) * W, (i // COLS) * H))
hoja.save(salida, quality=90, optimize=True)
print(len(portadas), 'portadas →', salida, hoja.size)
