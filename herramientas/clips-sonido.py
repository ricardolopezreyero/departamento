"""El sonido de los 6 clips, hecho para cada uno: lo que se ve es lo que se oye, en su cuadro exacto.
    python3 herramientas/clips-sonido.py <carpeta de sonidos> <camara.json> <salida> '<CLIPS en json>'
Lo llama clips.mjs. Deja <id>-con.wav (con música), <id>-sin.wav (solo ambiente) y <id>-marcas.json (qué suena y cuándo).
Todos los tiempos son segundos del recorrido completo. La velocidad y la altura salen de la cámara, no se calculan a ojo.
Los sonidos sueltos no van al repositorio: su licencia sólo permite usarlos ya mezclados."""
import sys, json, subprocess, numpy as np
from concurrent.futures import ThreadPoolExecutor
SON, CAM, SAL, CLIPS = sys.argv[1], json.load(open(sys.argv[2]))['cuadros'], sys.argv[3], json.loads(sys.argv[4])
R, PULSO = 48000, .795                       # la pieza va a 75.5 pulsos por minuto
FINAL = 111.665                              # donde empieza el último acorde de la pieza, en re mayor
db = lambda x: 10 ** (np.asarray(x, 'f8') / 20)
_l = {}
def lee(f):
    if f not in _l: _l[f] = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{SON}/{f}.mp3', '-ac', '2', '-ar', str(R), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, 'f4').reshape(-1, 2).astype('f8')
    return _l[f]
def filtra(x, bajo=None, alto=None):         # corta agudos (bajo) o graves (alto), sin mover el tiempo
    n = 1 << int(np.ceil(np.log2(len(x) + R))); f = np.fft.rfftfreq(n, 1 / R); g = np.ones(len(f))
    if bajo: g /= np.sqrt(1 + (f / bajo) ** 4)
    if alto: g *= (f / alto) ** 2 / np.sqrt(1 + (f / alto) ** 4)
    return np.fft.irfft(np.fft.rfft(x, n, axis=0) * g[:, None], n, axis=0)[:len(x)]
def nivel(x): e = (x ** 2).mean(1); e = e[e > e.max() * 1e-5]; return 10 * np.log10(e.mean())
def sala(x, seg, semilla=7):                 # cola de reverberación
    n = int(seg * R); a = np.random.default_rng(semilla).normal(size=(n, 2)) * np.exp(-6.9 * np.arange(n) / n)[:, None]; a = filtra(a, 3200, 140); a /= np.sqrt((a ** 2).sum(0)); m = 1 << int(np.ceil(np.log2(len(x) + n)))
    return np.fft.irfft(np.fft.rfft(x, m, axis=0) * np.fft.rfft(a, m, axis=0), m, axis=0)[:len(x) + n]

T = np.array([c['t'] for c in CAM]); P = np.array([c['pos'] for c in CAM])
VEL = np.convolve(np.r_[np.linalg.norm(np.diff(P, axis=0), axis=1) * 30, 0], np.ones(9) / 9, 'same'); ALT = P[:, 2]
PA = np.array([c['pa'] for c in CAM])        # qué tan abierta va la puerta del elevador en el gimnasio

class Mezcla:
    def __init__(s, c): s.c, s.de, s.n = c, c['de'], int(round((c['a'] - c['de']) * R)); s.t = s.de + np.arange(s.n) / R; s.amb = np.zeros((s.n, 2)); s.marcas = []
    def curva(s, p): return np.interp(s.t, [q[0] for q in p], [q[1] for q in p])
    def cama(s, f, g, p, lado=0., bajo=None, alto=None, desde=.5, forma=None):   # ambiente continuo; p = [(segundo, dB)…] o un arreglo de dB
        x = lee(f); x = filtra(x, bajo, alto) if bajo or alto else x; x = forma(x) if forma else x; x = x * db(g - nivel(x)); u = db(g + 13); x = np.where(np.abs(x) > u, np.sign(x) * (u + u * np.tanh((np.abs(x) - u) / u)), x); c = int(1.2 * R)   # sin picos que salten
        x = x[int(.2 * R):-int(.2 * R)]
        r = np.sin(np.linspace(0, np.pi / 2, c))[:, None]; y = x.copy(); y[:c] *= r; y[-c:] *= r[::-1]; i0 = int(desde * R) + c; M = np.zeros((s.n + i0 + len(y), 2)); i = 0
        while i < s.n + i0: M[i:i + len(y)] += y; i += len(y) - c
        v = s.curva(p) if isinstance(p, list) else p; L = s.curva(lado) if isinstance(lado, list) else np.full(s.n, float(lado))
        s.amb += M[i0:i0 + s.n] * db(v)[:, None] * np.stack([np.cos((L + 1) * np.pi / 4), np.sin((L + 1) * np.pi / 4)], 1) * np.sqrt(2)
    def evento(s, nombre, x, t, g, lado=0., ancla=0.):                # el punto «ancla» (segundos dentro del sonido) cae en t
        x = x * db(g - 20 * np.log10(np.abs(x).max())); i = int(round((t - ancla - s.de) * R)); a, b = max(0, -i), min(len(x), s.n - i)
        s.amb[i + a:i + b] += x[a:b] * np.array([np.cos((lado + 1) * np.pi / 4), np.sin((lado + 1) * np.pi / 4)]) * np.sqrt(2); s.marcas.append([nombre, round(t, 3)])
    def viento(s, g, vmax, **k): v = np.interp(s.t, T, VEL); s.cama('viento', g, 15 * np.log10(np.maximum(v, .4) / vmax), **k)

def canto(x):   # el canto del grillo va por pulsos, no como un pitido parejo
    a = np.random.default_rng(3); e = np.zeros(len(x)); t = .1
    while t < len(x) / R - .3:
        for q in range(3): i = int((t + q * .045) * R); w = np.hanning(int(.05 * R)); e[i:i + len(w)] = np.maximum(e[i:i + len(w)], w)
        t += .52 + a.uniform(-.05, .09)
    return x * (.16 + .84 * e)[:, None]
def ritmo(x, k): i = np.arange(0, len(x) - 1, k); j = i.astype(int); return x[j] + (x[j + 1] - x[j]) * (i - j)[:, None]
def cima(x): e = np.convolve((x ** 2).mean(1), np.ones(960) / 960, 'same'); return e.argmax() / R
def paso(m, nombre, t, g, lado=0.): x = lee('paso'); m.evento(nombre, x, t, g, lado, cima(x))
def hojas(m, t, g, lado): x = filtra(lee('hojas'), alto=500); m.evento('hojas', x, t, g, lado, cima(x))

# ── Qué se oye en cada clip ──
def c1(m):   # se baja del cielo a la avenida: el viento sigue la velocidad y la ciudad crece al acercarse
    m.viento(-25, 245, desde=1); z = np.interp(m.t, T, ALT); m.cama('avenida', -30, -17 * np.clip((z - 80) / 560, 0, 1) ** .6, [(9.5, 0), (14, .1), (17, .35), (21.5, .4)]); m.cama('aves', -40, [(16, -40), (18.5, 0), (22, 0)], -.3, alto=900)
def c2(m):   # vuelta al atardecer: brisa, pájaros y la avenida; pasa sobre la azotea vecina con sus equipos de aire
    m.viento(-34, 28, alto=120); m.cama('avenida', -34, [(25, 0), (36, 0)], [(26, .3), (31, -.3), (34.6, -.3)], desde=5); m.cama('aves', -37, [(25, 0), (36, -2)], [(26, -.3), (34, .2)], alto=900, desde=6.2); m.cama('aire', -36, [(31.9, -40), (33.2, 0), (34.6, 0)], [(32.3, .8), (33.4, .3), (34.5, -.5)])
def c3(m):   # llega al rooftop: el agua aparece cuando la cámara está sobre la alberca y se queda atrás con ella
    m.viento(-35, 9, alto=120, desde=3); m.cama('avenida', -36, [(46, 0), (51, -2), (54, -4), (56.3, 0), (58, 0)], [(51, 0), (53, .5), (58, .3)], desde=9)
    m.cama('agua', -31, [(50.3, -45), (51.5, -9), (52.5, 0), (54.3, 0), (55.2, -9), (56.2, -30), (57, -60)], [(51, .1), (52.5, -.2), (53.5, -.1), (55, -.2)], alto=250, desde=1.6); paso(m, 'pérgola', 55.95, -27, -.3); hojas(m, 56.45, -31, -.2)
def c4(m):   # afuera se oye la ciudad; al cruzar la ventana se apaga y queda la calma de adentro
    X = 62.77; m.viento(-38, 4.4, alto=120); fuera = [(57, 0), (X - .12, 0), (X + .12, -18), (X + .4, -60)]
    m.cama('avenida', -31, fuera, desde=3); m.cama('avenida', -31, [(X - .3, -60), (X + .1, -9), (66, -13), (68, -17), (71, -14), (74, -15)], bajo=420, desde=3)
    m.cama('aves', -37, fuera, [(58, .3), (62, 0)], alto=900, desde=1); m.cama('aire', -36, [(X - .15, -60), (X + .35, 0), (74, 0)]); m.cama('refri', -45, [(66.8, -50), (69.2, 0), (71, 0), (73.5, -6)], [(67, -.6), (71, -.2)])
    paso(m, 'ventana', X, -20); paso(m, 'muro de la recámara', 67.3, -29, .5)
def c5(m):   # dentro del elevador; la campana suena al marcar el piso, las puertas corren y se abre el gimnasio
    ab, ce = 82.133, 83.3; q = lee('puerta'); v = 1.30 / (ce - ab)
    m.cama('refri', -34, [(81, 0), (ab, 0), (83, -30), (83.6, -60)], bajo=300); m.cama('aire', -33, [(81, -8), (ab, -8), (83.3, 0), (93, 0)]);   # el gimnasio está solo: se oye su aire, no pesas
    b = ritmo(lee('campana'), 587.33 / 642.5); m.evento('campana del elevador', b + .5 * sala(b, .5)[:len(b)], 81.70, -13, .15)
    q = ritmo(q[:int(1.62 * R)], v); f = int(.18 * R); q[-f:] *= np.linspace(1, 0, f)[:, None]; m.evento('puertas del elevador', filtra(q, alto=90), ab, -14, .1); paso(m, 'muro del gimnasio', 86.45, -24, -.5)
def c6(m):   # del lobby a la calle: al cruzar la puerta entran los grillos del jardín y al final queda la calle
    X = 106.46; m.cama('aire', -35, [(103, 0), (X - .15, 0), (X + .35, -30), (110, -60)]);
    m.cama('calle', -33, [(X - .25, -50), (X, -9), (X + .25, -2), (110, 0), (119, 0)], desde=2); m.cama('grillos', -39, [(X - .25, -55), (X, -11), (X + .3, -3), (110, 0), (113, 0), (116, -8), (119, -10)], [(106, .3), (110, -.2), (114, -.4)], alto=2500, forma=canto); m.cama('avenida', -34, [(X - .3, -50), (X + .4, -8), (111, -5), (115.5, 0), (119, 0)], desde=2); m.viento(-42, 9, alto=120, desde=4)
    hojas(m, 106.3, -23, -.5); paso(m, 'puerta del lobby', X, -21)
GUION = {'c1': c1, 'c2': c2, 'c3': c3, 'c4': c4, 'c5': c5, 'c6': c6}

# ── Música: el compás de la pieza que cae en la segunda frase; al entrar el cierre, el último acorde ──
ENTRA = {'c1': 19.46, 'c2': 35.36, 'c3': 86.23, 'c4': 44.90, 'c5': 98.955, 'c6': 105.31}
def musica(m):
    c, k = m.c, m.c['id'][:2]; x = lee('elegante'); i0 = int(round((ENTRA[k] - (c['cambio'] - c['de'])) * R)); K = int(round((c['cierra'] - c['de']) * R)); y = np.zeros((m.n, 2)); fin = int(FINAL * R)
    if abs(i0 + K - fin) < .03 * R: y = x[i0:i0 + m.n].copy()        # c6 lleva el final de la pieza tal cual
    else:
        h = int(.012 * R); s = x[i0:i0 + K + h].copy(); s[-2 * h:] *= np.cos(np.linspace(0, np.pi / 2, 2 * h))[:, None]; y[:K + h] = s
        cola = sala(s[-int(.8 * R):], 2.2) * .5; j = K + h - int(.8 * R); z = np.zeros((m.n, 2)); z[j:j + len(cola)] = cola[:m.n - j]; z[:K] = 0; z[K:K + 2 * h] *= np.linspace(0, 1, 2 * h)[:, None]; y += z
        u = x[fin - h:fin - h + m.n - K + h]; r = nivel(s[-int(1.6 * R):]) - nivel(u[:int(1.6 * R)]); u = u * db(np.clip(r - 4, 0, 12)); u[:h] *= np.linspace(0, 1, h)[:, None]; y[K - h:K - h + len(u)] += u[:m.n - K + h]
    g = lee('cierre'); g = g[int(.02 * R):]; q = min(len(g), m.n - K); y[K:K + q] += g[:q] * db(nivel(y[max(0, K - R):K]) - nivel(g[:R]) - 9)
    if k == 'c5':   # con las puertas cerradas la música llega apagada; se abre con ellas
        a = np.interp(m.t, T, PA)[:, None]; a = np.where(m.t[:, None] > 84, 1, a) ** .7; y = y * a + filtra(y, 380) * (1 - a) * .8
    if k in ('c1', 'c3'): q = {'c1': 1, 'c3': 5}[k]; y *= db(m.curva([(c['de'], q), (c['de'] + 1.5, q + 2), (c['cambio'] - .5, q + 2), (c['cambio'] - .02, 0), (c['a'], 0)]))[:, None]   # la entrada suave se oye también en un teléfono
    y[:int(.03 * R)] *= np.linspace(0, 1, int(.03 * R))[:, None]; return y

def mide(x): e = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-f', 'f32le', '-ar', str(R), '-ac', '2', '-i', '-', '-af', 'ebur128=framelog=quiet', '-f', 'null', '-'], input=x.astype('f4').tobytes(), capture_output=True).stderr.decode(); return float(e[e.rindex('I:') + 2:].split()[0])
def guarda(x, meta, p):
    s = meta - mide(x); f = f'volume={s:.2f}dB,aresample=192000,alimiter=limit=0.8:attack=4:release=60:level=false,aresample={R}'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(R), '-ac', '2', '-i', '-', '-af', f, '-c:a', 'pcm_s24le', p], input=x.astype('f4').tobytes(), check=True)
def uno(c):
    m = Mezcla(c); GUION[c['id'][:2]](m); y = musica(m); n = int(.45 * R); s = np.ones(m.n); s[:int(.12 * R)] = np.linspace(0, 1, int(.12 * R)); s[-n:] = np.cos(np.linspace(0, np.pi / 2, n)); s = s[:, None]
    g = lee('cierre')[int(.02 * R):]; K = int(round((c['cierra'] - c['de']) * R)); q = min(len(g), m.n - K); a = m.amb.copy(); a[K:K + q] += g[:q] * db(-24 - 20 * np.log10(np.abs(g).max()))   # solo ambiente: el cierre también se marca
    y *= db(-16 - mide(y)); guarda((y + m.amb * db(3)) * s, -14, f'{SAL}/{c["id"]}-con.wav'); guarda(a * s, -19, f'{SAL}/{c["id"]}-sin.wav')
    m.marcas += [['segunda frase = compás', c['cambio']], ['cierre = último acorde', c['cierra']]]; json.dump({'de': c['de'], 'marcas': sorted(m.marcas, key=lambda q: q[1])}, open(f'{SAL}/{c["id"]}-marcas.json', 'w'), ensure_ascii=False); return c['id'], f"música {mide(y):.1f}", f"ambiente {mide(m.amb * db(3)):.1f} LUFS"
with ThreadPoolExecutor(3) as e: [print(*r) for r in e.map(uno, CLIPS)]
