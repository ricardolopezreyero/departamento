"""Los clips cortos de Instagram: edita la imagen (cortes, idas y vueltas, cámara rápida, reversa, tríos y arcos) y arma su sonido a compás.
    python3 herramientas/clips-ig.py <video 4K> <carpeta de sonidos> <camara.json> <salida> <edición.json> [prueba]
Lo llama clips-ig.mjs. Cada clip es una lista de tomas; cada toma dura un número entero de pulsos, así los cortes caen en la música.
Una toma: {de, a, p: pulsos, x: centro del encuadre (número o [[segundo, %]…]), y, z: [acercamiento al inicio, al final], ida: 1 = va y regresa, luz}
  Si a < de, la toma va en reversa. Si avanza más rápido que el original, se promedian los cuadros intermedios, como en una cámara de verdad."""
import sys, json, subprocess, importlib.util, os, numpy as np, cv2
from concurrent.futures import ThreadPoolExecutor
VIDEO, SON, CAMARA, SAL, EDICION = sys.argv[1:6]; PRUEBA = len(sys.argv) > 6
FPS, PULSO, R = 30, .795, 48000
W0, H0 = map(int, subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', VIDEO], capture_output=True, text=True).stdout.strip().split(','))
K = .5 if PRUEBA else 1
MEDIDAS = {'3x4': (int(1080 * K), int(1440 * K)), '9x16': (int(1080 * K), int(1920 * K))}
# El encuadre vertical que sigue a la cámara en todo el recorrido (segundo, centro en %)
X = [[0, 50], [9.5, 44], [11, 48], [12, 51], [13, 54], [14, 55], [15, 54], [16, 52], [17, 49], [18, 47], [20, 49], [21.5, 50], [24, 49], [26, 48], [27, 46], [28.5, 46], [30, 52], [31.5, 55], [32.5, 54], [34.6, 51], [38, 52], [40, 50], [43, 52], [46, 50], [48.75, 48], [50.25, 48], [51, 44], [51.75, 44], [52.5, 45], [53.25, 42], [54, 42], [54.75, 45], [55.5, 40], [56.25, 32], [57, 32], [58, 32], [59, 38], [60, 47], [61, 48], [62, 50], [63, 60], [64, 54], [64.6, 56], [65.1, 38], [65.8, 16], [66.4, 18], [67, 28], [68, 43], [69, 34], [70, 34], [71, 36], [72.4, 48], [76, 52], [81.5, 44], [82.2, 45], [82.7, 43], [83.5, 34], [84.25, 28], [85, 50], [85.75, 72], [86.5, 64], [87.25, 52], [88, 48], [88.75, 51], [89.5, 57], [90.25, 65], [91.3, 73], [102, 60], [104, 56], [105, 52], [106, 55], [107, 52], [108, 52], [109, 49], [110, 47], [111, 50], [112, 51], [114, 49], [118.5, 50], [120, 50]]

class Cuadros:   # lee el video por tramos cortos y guarda los últimos
    T = 24 if W0 < 3000 else 12
    def __init__(s): s.c = {}; s.p = None; s.sigue = -1
    def abre(s, k): s.cierra(); s.p = subprocess.Popen(['ffmpeg', '-v', 'error', '-ss', f'{max(0, k * s.T / FPS - .01):.4f}', '-i', VIDEO, '-vf', 'scale=in_color_matrix=bt709:in_range=tv,format=bgr24', '-f', 'rawvideo', '-'], stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
    def cierra(s):
        if s.p: s.p.stdout.close(); s.p.kill(); s.p.wait(); s.p = None
    def __call__(s, n):
        n = int(np.clip(n, 0, 3600)); k = n // s.T
        if k not in s.c:
            while len(s.c) > 1: s.c.pop(next(iter(s.c)))
            if k != s.sigue: s.abre(k)   # hacia adelante sigue leyendo; si brinca o va en reversa, vuelve a abrir
            s.c[k] = np.frombuffer(s.p.stdout.read(s.T * W0 * H0 * 3), 'u1').reshape(-1, H0, W0, 3); s.sigue = k + 1
        q = s.c[k]; return q[min(n - k * s.T, len(q) - 1)]

def camino(p):   # recorrido suave del encuadre
    if not isinstance(p, list): return lambda t: float(p)
    a, b = zip(*p); d = np.arange(-.6, .601, .05); w = np.exp(-d * d / .08); w /= w.sum()
    return lambda t: float((np.interp(np.clip(t + d, a[0], a[-1]), a, b) * w).sum())
def encuadra(f, w, h, x, y, z):   # recorta alrededor de (x, y) en % con acercamiento z; dibuja al doble y reduce, para que no salgan dientes
    e = max(w / W0, h / H0) * z; an, al = w / e, h / e; cx = np.clip(W0 * x / 100, an / 2, W0 - an / 2); cy = np.clip(H0 * y / 100, al / 2, H0 - al / 2); q = 2 if e < .9 else 1
    M = np.array([[e * q, 0, w * q / 2 - cx * e * q + (q - 1) / 2], [0, e * q, h * q / 2 - cy * e * q + (q - 1) / 2]]); g = cv2.warpAffine(f, M, (w * q, h * q), flags=cv2.INTER_CUBIC if q == 1 else cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    return cv2.resize(g, (w, h), interpolation=cv2.INTER_AREA) if q > 1 else g
def entre(a, b, u):   # cuadro intermedio: mueve los dos cuadros hasta el punto u y los funde
    if u < .04: return a
    if u > .96: return b
    DIS = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)   # uno por llamada: no aguanta varios hilos
    ga, gb = (cv2.cvtColor(cv2.resize(q, None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY) for q in (a, b)); h, w = a.shape[:2]; yy, xx = np.mgrid[0:h, 0:w].astype('f4')
    F, G = (cv2.resize(DIS.calc(p, q, None), (w, h)) * 2 for p, q in ((ga, gb), (gb, ga)))
    A = cv2.remap(a, *((xx, yy)[j] - F[..., j] * np.float32(u) for j in (0, 1)), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE); B = cv2.remap(b, *((xx, yy)[j] - G[..., j] * np.float32(1 - u) for j in (0, 1)), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    return cv2.addWeighted(A, 1 - u, B, u, 0)
suave = lambda u: u * u * (3 - 2 * u)

def cuadro(lee, m, i, n, w, h, y0=50):   # el cuadro i de los n que dura la toma m
    u = i / n; de, a = m['de'] * FPS, m['a'] * FPS
    if m.get('ida'): v = .5 - .5 * np.cos(2 * np.pi * u); s, paso = de + (a - de) * v, 0
    else: s, paso = de + (a - de) * u, (a - de) / n
    x, z = camino(m.get('x', X)), m.get('z', [1, 1]); y = m.get('y', y0); y = y[0] + (y[1] - y[0]) * suave(u) if isinstance(y, list) else y; zz = z[0] + (z[1] - z[0]) * u
    ve = lambda q: encuadra(lee(q), w, h, x(q / FPS), y, zz)
    if abs(paso) > 1.4:   # más rápido que el original: obturador abierto
        k = max(2, int(round(abs(paso) * .8))); f = np.mean([ve(int(round(s + paso * .8 * j / k))).astype('f4') for j in range(k)], 0).astype('u1')
    elif abs(abs(paso) - 1) < .02: f = ve(int(round(s)))
    else: q = int(np.floor(s)); f = entre(ve(q), ve(q + 1), s - q)
    return f
def color(f, luz): t = np.arange(256) / 255; t = np.clip((t ** (1 / luz) - .5) * 1.04 + .515, 0, 1); f = cv2.LUT(f, (t * 255).astype('u1')); g = cv2.cvtColor(cv2.cvtColor(f, cv2.COLOR_BGR2GRAY), cv2.COLOR_GRAY2BGR); return cv2.addWeighted(f, 1.05, g, -.05, 0)

def cortes(c): p = np.cumsum([0] + [m['p'] for m in c['tomas']]); return [int(round(q * PULSO * FPS)) for q in p]
def imagen(c):
    lee = Cuadros(); N = cortes(c); total = N[-1]; sal = {}; capa = {}
    if c.get('forma') == 'trio': total = int(round(c['p'] * PULSO * FPS))
    for k, (w, h) in MEDIDAS.items():
        sal[k] = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{w}x{h}', '-r', str(FPS), '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'veryfast' if PRUEBA else 'slow', '-crf', '24' if PRUEBA else '17', '-maxrate', '20M', '-bufsize', '30M', '-profile:v', 'high', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-color_range', 'tv', '-threads', '4', f'{SAL}/{c["id"]}-{k}-mudo.mp4'], stdin=subprocess.PIPE)
        g = f'{SAL}/{c["id"]}-{k}.png'
        if os.path.exists(g): q = cv2.imread(g, cv2.IMREAD_UNCHANGED); q = cv2.resize(q, (w, h), interpolation=cv2.INTER_AREA).astype('f4'); capa[k] = (q[..., :3], q[..., 3:] / 255)
    varios = [Cuadros() for _ in c['tomas']] if c.get('forma') == 'trio' else None
    for i in range(total):
        for k, (w, h) in MEDIDAS.items():
            if c.get('forma') == 'trio':
                r = max(2, round(8 * K)); y0 = int(c.get('arriba', {}).get(k, 0) * K); al = (h - y0 - r * (len(varios) - 1)) // len(varios); f = np.full((h, w, 3), (226, 237, 244), 'u1')
                for j, m in enumerate(c['tomas']): y = y0 + j * (al + r); f[y:y + al] = color(cuadro(varios[j], m, i, total, w, al), m.get('luz', 1))[:min(al, h - y)]
            else:
                j = max(q for q in range(len(c['tomas'])) if N[q] <= i); m = c['tomas'][j]; arco = c.get('arco', {}).get(k); w1, h1 = (int(arco[2] * K), int(arco[3] * K)) if arco else (w, h)
                f = color(cuadro(lee, m, i - N[j], N[j + 1] - N[j], w1, h1), m.get('luz', 1)); fu = int(m.get('funde', 0) * FPS)
                if fu and i - N[j] < fu: p = c['tomas'][j - 1]; q = color(cuadro(lee, p, N[j] - N[j - 1] + i - N[j], N[j] - N[j - 1], w1, h1), p.get('luz', 1)); u = suave((i - N[j] + 1) / (fu + 1)); f = cv2.addWeighted(q, 1 - u, f, u, 0)
                if arco: g = np.zeros((h, w, 3), 'u1'); x, y = int(arco[0] * K), int(arco[1] * K); g[y:y + h1, x:x + w1] = f; f = g
            if k in capa: q, a = capa[k]; a = a if c.get('arco') or c.get('arriba') else a * min(1, max(0, (i - 2) / 9)); f = (f * (1 - a) + q * a).astype('u1')
            if i == int(c.get('portada', .5) * total): cv2.imwrite(f'{SAL}/{c["id"]}-{k}.jpg', f, [cv2.IMWRITE_JPEG_QUALITY, 90])
            sal[k].stdin.write(f.tobytes())
    for p in sal.values(): p.stdin.close(); assert p.wait() == 0
    for p in [lee, *(varios or [])]: p.cierra()
    return total

# ── Sonido: un ambiente de los 120 segundos, hecho con las mismas reglas de clips-sonido.py; cada toma lleva el pedazo que se ve ──
def taller():
    a = sys.argv; sys.argv = ['', SON, CAMARA, SAL, '[]']; e = importlib.util.spec_from_file_location('sonido', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'clips-sonido.py')); q = importlib.util.module_from_spec(e); e.loader.exec_module(q); sys.argv = a; return q
def ambiente(q):
    m = q.Mezcla({'id': 'todo', 'de': 0, 'a': 120}); X1, X2, ab, ce = 62.77, 106.46, 82.133, 83.3; z = np.interp(m.t, q.T, q.ALT); v = np.interp(m.t, q.T, q.VEL); N = -70
    m.cama('viento', -30, np.where(m.t < X1, np.clip(15 * np.log10(np.maximum(v, .4) / 120), -30, 4), N))
    m.cama('avenida', -32, np.where(m.t < X1, -17 * np.clip((z - 80) / 560, 0, 1) ** .6, N)); m.cama('avenida', -34, [(X2 - .3, N), (X2 + .4, -8), (111, -5), (115.5, 0), (120, 0)], desde=2)
    m.cama('aves', -37, [(17, N), (20, 0), (50, -3), (56, 0), (X1 - .12, 0), (X1 + .12, -18), (X1 + .4, N)], alto=900)
    m.cama('agua', -30, [(49.6, N), (50.9, -9), (52, 0), (54.3, 0), (55.2, -9), (56.6, N)], alto=250, desde=1.6)
    m.cama('avenida', -31, [(X1 - .3, N), (X1 + .1, -9), (66, -13), (76, -15), (78, N)], bajo=420, desde=3); m.cama('aire', -34, [(X1 - .15, N), (X1 + .35, 0), (X2 - .15, 0), (X2 + .35, -30), (110, N)]); m.cama('refri', -42, [(66.8, N), (69.2, 0), (73.5, -4), (77, N)])
    m.cama('grillos', -37, [(X2 - .25, N), (X2, -11), (X2 + .3, -3), (110, 0), (120, -4)], alto=2500, forma=q.canto); m.cama('calle', -33, [(X2 - .25, N), (X2, -9), (X2 + .25, -2), (120, 0)], desde=2)
    b = q.ritmo(q.lee('campana'), 587.33 / 642.5); m.evento('campana', b + .5 * q.sala(b, .5)[:len(b)], 81.70, -13, .15)
    p = q.ritmo(q.lee('puerta')[:int(1.62 * R)], 1.30 / (ce - ab)); f = int(.18 * R); p[-f:] *= np.linspace(1, 0, f)[:, None]; m.evento('puertas', q.filtra(p, alto=90), ab, -14, .1)
    for t, g, l in ((X1, -20, 0), (67.3, -29, .5), (86.45, -24, -.5), (X2, -21, 0)): q.paso(m, 'paso', t, g, l)
    return m.amb
def sonido(q, amb, mus, c):
    n = cortes(c)[-1] if c.get('forma') != 'trio' else int(round(c['p'] * PULSO * FPS)); n = int(n / FPS * R); y = np.zeros((n, 2)); b = int(.03 * R)
    def pedazo(m, largo):
        d = largo / R; de, a = min(m['de'], m['a']), max(m['de'], m['a']); real = abs((a - de) - d) < .1 and not m.get('ida') and m['a'] > m['de']
        i = int((de if real else np.clip((de + a) / 2 - d / 2, 0, 119 - d)) * R); s = amb[max(0, i):i + largo].copy(); return np.pad(s, ((0, largo - len(s)), (0, 0)))
    if c.get('forma') == 'trio': y = sum(pedazo(m, n) for m in c['tomas']) * .6
    else:
        N = [min(n, int(j / FPS * R)) for j in cortes(c)]
        for j, m in enumerate(c['tomas']):
            e = int(m.get('funde', 0) * R) or b; i0 = max(0, N[j] - (b if j else 0)); i1 = min(n, N[j + 1] + (int(c['tomas'][j + 1].get('funde', 0) * R) if j + 1 < len(c['tomas']) else 0)); s = pedazo(m, i1 - i0); e = min(e, len(s) // 2); r = np.sin(np.linspace(0, np.pi / 2, e))[:, None]
            if j: s[:e] *= r
            if j + 1 < len(c['tomas']): s[-e:] *= r[::-1]
            y[i0:i1] += s
    i = int(c['musica'] * R); u = mus[i:i + n].copy(); s = np.ones(n); s[:int(.012 * R)] = np.linspace(0, 1, int(.012 * R)); f = int(c.get('sale', .12) * R); s[-f:] = np.cos(np.linspace(0, np.pi / 2, f)); s = s[:, None]
    u *= q.db(-16 - q.mide(u)); g = min(12, -29 - q.mide(y)); y1 = y * q.db(g)
    q.guarda((u + y1) * s, -14, f'{SAL}/{c["id"]}-con.wav'); q.guarda(y * s, -20, f'{SAL}/{c["id"]}-sin.wav'); return g
def une(c):
    for k in MEDIDAS:
        for s, v in (('', 'con'), ('-sin-musica', 'sin')): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{SAL}/{c["id"]}-{k}-mudo.mp4', '-i', f'{SAL}/{c["id"]}-{v}.wav', '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-movflags', '+faststart', '-shortest', f'{SAL}/{c["id"]}-{k}{s}.mp4'], check=True)

if __name__ == '__main__':
    lista = json.load(open(EDICION)); q = taller(); amb = ambiente(q); mus = q.lee('elegante'); np.seterr(all='ignore')
    def uno(c): n = imagen(c); g = sonido(q, amb, mus, c); une(c); print(c['id'], f'{n / FPS:.2f} s · ambiente {g:+.1f} dB', flush=True)
    with ThreadPoolExecutor(4 if PRUEBA else 3) as e: list(e.map(uno, lista))
