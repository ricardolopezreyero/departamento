"""El estudio: una pieza a la vez sobre un fondo claro, con luz grande de ventana.   blender -b -P foto.py -- <carpeta con p.json> <salida> <muestras> [i/n | clave,clave…]"""
import bpy, json, sys, os, math, numpy as np
from mathutils import Matrix, Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import materiales as E
a = sys.argv[sys.argv.index('--') + 1:]; car, sal, mu = a[0], a[1], int(a[2]); cual = a[3] if len(a) > 3 else None; os.makedirs(sal, exist_ok=True)
J = json.load(open(car + '/p.json')); B = np.memmap(car + '/p.bin', dtype='<f4', mode='r'); claves = list(J['out'])
if cual and '/' in cual: i, n = map(int, cual.split('/')); claves = claves[i::n]
elif cual: claves = [c for c in claves if c in cual.split(',')]
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; D = bpy.data; M = E.materiales(J['paleta'], 5.); W, H = (1200, 900) if mu > 40 else (480, 360)
E.motor(W, H, mu); sc.render.resolution_x, sc.render.resolution_y = W, H; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = .25; sc.render.image_settings.file_format = 'PNG'
sc.cycles.transparent_max_bounces = 24
def nn(t, k, e={}, **p):
    x = t.nodes.new(k); [setattr(x, q, v) for q, v in p.items()]
    for q, v in e.items():
        if isinstance(v, bpy.types.NodeSocket): t.links.new(v, x.inputs[q])
        else: x.inputs[q].default_value = v
    return x
for k in [k for k in M if k.startswith(('tela', 'lanaT', 'lanaG'))]:                                   # telas con trama de verdad
    m = M[k]; t = m.node_tree; pb = next((n for n in t.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    if not pb or k == 'tele': continue
    bc = tuple(pb.inputs['Base Color'].default_value); g = nn(t, 'ShaderNodeNewGeometry').outputs['Position']; lana = k.startswith('lana'); e = 300 if not lana else 95
    gg = nn(t, 'ShaderNodeMapping', {'Vector': g, 'Rotation': (.1, .08, .05)}).outputs[0]
    p, q = (nn(t, 'ShaderNodeTexWave', {'Vector': gg, 'Scale': e / 2, 'Distortion': 1.2, 'Detail': 1.}, bands_direction=d).outputs[1] for d in 'XY'); tr = nn(t, 'ShaderNodeMath', {0: p, 1: q}, operation='MULTIPLY').outputs[0]
    w = nn(t, 'ShaderNodeTexNoise', {'Vector': gg, 'Scale': 4.2, 'Detail': 3., 'Roughness': .45}).outputs[0]; fi = nn(t, 'ShaderNodeTexNoise', {'Vector': gg, 'Scale': 420., 'Detail': 2.}).outputs[0]
    c = nn(t, 'ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY'); c.inputs[0].default_value = .6; c.inputs[6].default_value = bc; r = nn(t, 'ShaderNodeMapRange', {'Value': fi, 'From Min': .3, 'From Max': .7, 'To Min': .66, 'To Max': 1.28}).outputs[0]; t.links.new(r, c.inputs[7]); t.links.new(c.outputs[2], pb.inputs['Base Color'])
    b1 = nn(t, 'ShaderNodeBump', {'Height': w, 'Distance': .018 if not lana else 0., 'Strength': .4}); b2 = nn(t, 'ShaderNodeBump', {'Height': tr, 'Distance': .0010 if not lana else .006, 'Strength': .6, 'Normal': b1.outputs[0]}); t.links.new(b2.outputs[0], pb.inputs['Normal'])
for k in ('nogal', 'roble', 'pintado', 'cuarzo', 'blanco', 'ceramica', 'papel', 'plastico', 'melamina', 'equipo', 'inox', 'negro'):                    # cantos suaves
    t = M[k].node_tree; bv = nn(t, 'ShaderNodeBevel', {'Radius': .0022}, samples=4); bu = [n for n in t.nodes if n.type == 'BUMP' and not n.inputs['Normal'].links]
    for n in bu or [n for n in t.nodes if n.type == 'BSDF_PRINCIPLED']: t.links.new(bv.outputs[0], n.inputs['Normal'])
for k, sa, va in (('madera', .74, .92), ('nogal', .80, .95), ('roble', .80, 1.), ('duelaCeramica', .75, .95), ('deck', .8, .95)):
    t = M[k].node_tree; i = next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Base Color']; h = nn(t, 'ShaderNodeHueSaturation', {'Saturation': sa, 'Value': va, 'Color': i.links[0].from_socket}); t.links.new(h.outputs[0], i)
if 'cuarzo' in M:                                                                                     # cuarzo: grano fino y una veta apenas visible
    t = M['cuarzo'].node_tree; pb = next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED'); g = nn(t, 'ShaderNodeNewGeometry').outputs['Position']; v = nn(t, 'ShaderNodeTexNoise', {'Vector': g, 'Scale': 1.6, 'Detail': 9., 'Roughness': .62, 'Distortion': 1.9}).outputs[0]; r = nn(t, 'ShaderNodeValToRGB', {'Fac': v}); el = r.color_ramp.elements
    el[0].position = .47; el[0].color = (.74, .72, .685, 1); el[1].position = .515; el[1].color = (.47, .44, .40, 1); x = el.new(.56); x.color = (.74, .72, .685, 1); s = nn(t, 'ShaderNodeMix', data_type='RGBA'); s.inputs[0].default_value = .40; s.inputs[6].default_value = (.74, .72, .685, 1); t.links.new(r.outputs[0], s.inputs[7]); t.links.new(s.outputs[2], pb.inputs['Base Color'])
fo = D.materials.new('fondo'); fo.use_nodes = True; pf = fo.node_tree.nodes['Principled BSDF']; pf.inputs['Base Color'].default_value = (.60, .575, .54, 1); pf.inputs['Roughness'].default_value = .85
wo = D.worlds.new('w'); sc.world = wo; wo.use_nodes = True; bg = next(n for n in wo.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (.86, .90, 1., 1); bg.inputs[1].default_value = .33
# cada ramo del molde es un cuadro con la rama pintada; aquí se cambia por un tallo con hojas dobladas
def hojas(p, uv, sem):
    r = np.random.default_rng(sem); q = p.reshape(-1, 6, 3); u = uv.reshape(-1, 6, 2); a, b, c = q[:, 0], q[:, 1], q[:, 5]; dib = (u[:, :, 0].mean(1) > .5).astype(int) + 2 * (u[:, :, 1].mean(1) < .5); L = np.linalg.norm(c - a, axis=1); X = (b - a) / np.linalg.norm(b - a, axis=1)[:, None]; Y = (c - a) / L[:, None]; Z = np.cross(X, Y); O = (a + b) / 2; T = []
    for i in range(len(q)):
        d = dib[i]; n, la, an, ab = {0: (15, .27, .46, .95), 1: (5, .62, .42, .62), 2: (17, .23, .52, .9), 3: (9, .95, .07, .25)}[d]
        for k in range(n):
            s = (k + .6) / n * (.92 if d != 3 else .06); lado = -1 if k % 2 else 1; g = lado * ab * r.uniform(.6, 1.2) * (1 - .55 * s if d != 3 else 1); l = L[i] * la * r.uniform(.75, 1.15) * (1.08 - .45 * s); w = l * an / 2; sal = r.uniform(-.55, .55)
            D = X[i] * math.sin(g) + Y[i] * math.cos(g) + Z[i] * sal; D /= np.linalg.norm(D); S = np.cross(D, Z[i] + X[i] * r.uniform(-.6, .6)); S /= np.linalg.norm(S); N = np.cross(S, D); o = O[i] + Y[i] * L[i] * s; F = [(0, 0), (.22, .72), (.48, 1.), (.76, .66), (1., 0.)]; cae = -.22 * l
            eje = [o + D * l * t + N * cae * t * t for t, _ in F]; iz = [e + S * w * z + N * w * .30 * z for e, (_, z) in zip(eje, F)]; de = [e - S * w * z + N * w * .30 * z for e, (_, z) in zip(eje, F)]
            for j in range(4):
                T += [eje[j], iz[j + 1], eje[j + 1], eje[j], eje[j + 1], de[j + 1]]
                if j: T += [eje[j], iz[j], iz[j + 1], eje[j], de[j + 1], de[j]]
    P = np.array(T, 'f4'); t = P.reshape(-1, 3, 3); n = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); n /= np.linalg.norm(n, axis=1)[:, None] + 1e-9; return P, np.repeat(n, 3, 0)
def pieza(c):
    x = J['out'][c]; obs = []; mn = np.full(3, 1e9); mx = -mn
    for i, (mat, at) in enumerate(x['partes']):
        g = {k: np.array(B[o // 4:o // 4 + s * n]).reshape(n, s) for k, (o, s, n) in at.items()}; p = g['position'][:, [0, 2, 1]] * [1, -1, 1]; nor = g['normal'][:, [0, 2, 1]] * [1, -1, 1]; ex = {}
        if 'hilada' in g: h = g['hilada']; ex['hil'] = ('FLOAT_VECTOR', np.c_[h[:, 0] + np.floor(h[:, 2] * 91) * .137, h[:, 1], 0 * h[:, 0]]); ex['hilw'] = ('FLOAT_VECTOR', np.c_[h[:, 2:], 0 * h[:, 0]])
        if 'leno' in g: h = g['leno']; ex['len'] = ('FLOAT_VECTOR', h[:, :3]); ex['lenw'] = ('FLOAT', h[:, 3])
        if mat.startswith('fronda') and 'uv' in g: p, nor = hojas(p, g['uv'], i + 1); g = {'position': p}
        if mat not in M: print('SIN MATERIAL', c, mat); mat = 'blanco'
        me = E.malla(f'{c}{i}', p, nor, g.get('uv'), ex); me.materials.append(M[mat]); o = D.objects.new(me.name, me); sc.collection.objects.link(o); obs.append(o); mn = np.minimum(mn, p.min(0)); mx = np.maximum(mx, p.max(0))
    return x, obs, mn, mx
def foto(c):
    x, obs, mn, mx = pieza(c); extra = []; ce = Vector((mn + mx) / 2); t = mx - mn; R = float(np.linalg.norm(t)) / 2; muro = x['muro'] if x['muro'] is not None else mn[2] > .22; az, el = (x['cam'] or [26, 13 if t[2] > .55 * max(t[0], t[1]) else 24])[:2]; ap = (x['cam'] or [0, 0, 1])[2] if x['cam'] and len(x['cam']) > 2 else 1.
    # el ciclorama: piso y fondo en una sola curva
    zp = float(mn[2]) if not muro else float(mn[2]) - 3 * R; yb = float(mx[1]) + (.004 if muro else max(1.3 * R, .5)); r = .02 if muro else 1.1 * R; pts = [(-30 * R, zp)] + [(yb - r + r * math.sin(q), zp + r - r * math.cos(q)) for q in np.linspace(0, math.pi / 2, 16)] + [(yb, zp + 40 * R)]; an = 40 * R
    me = D.meshes.new('ciclo'); V = [(sx * an + ce.x, y, z) for y, z in pts for sx in (-1, 1)]; me.from_pydata(V, [], [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(pts) - 1)]); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.materials.append(fo); o = D.objects.new('ciclo', me); sc.collection.objects.link(o); extra.append(o)
    A, L = math.radians(az), math.radians(el); d = Vector((math.sin(A) * math.cos(L), -math.cos(A) * math.cos(L), math.sin(L))); mm = 70; ca = D.cameras.new('c'); co = D.objects.new('c', ca); sc.collection.objects.link(co); sc.camera = co; extra.append(co); ca.lens = mm; ca.sensor_width = 36; ca.clip_start = .01; ca.clip_end = 500
    q = (-d).to_track_quat('-Z', 'Y'); co.rotation_mode = 'QUATERNION'; co.rotation_quaternion = q; qi = q.inverted(); esq = [qi @ (Vector((X, Y, Z)) - ce) for X in (mn[0], mx[0]) for Y in (mn[1], mx[1]) for Z in (mn[2], mx[2])]; tx = 18 / mm * .90 * ap; ty = tx * H / W * .97
    # distancia y centro exactos: que las ocho esquinas quepan con aire
    dist = 0; u = v = 0.
    for _ in range(30):
        dist = max(max(abs(e.x - u) / tx, abs(e.y - v) / ty) + e.z for e in esq); xs = [(e.x - u) / (dist - e.z) for e in esq]; ys = [(e.y - v) / (dist - e.z) for e in esq]; u += (max(xs) + min(xs)) / 2 * dist; v += (max(ys) + min(ys)) / 2 * dist
    co.location = ce + q @ Vector((u, v, dist)); ca.dof.use_dof = R < 1.2; ca.dof.focus_distance = dist - .35 * min(R, float(t[1]) / 2 + .01); ca.dof.aperture_fstop = 11 if R > .5 else 16
    def luz(pos, tam, pot, col, forma=(1, 1)):
        l = D.lights.new('l', 'AREA'); l.shape = 'RECTANGLE'; l.size = tam * forma[0]; l.size_y = tam * forma[1]; l.energy = pot * R * R; l.color = col; o = D.objects.new('l', l); sc.collection.objects.link(o); o.location = ce + Vector(pos) * R; o.rotation_euler = (ce - o.location).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = False; extra.append(o)
    k = x['luz'] or 1.
    luz((-3.2, -2.2, 2.6), 2.6, 205 * k, (1., .95, .88), (1, 1.3)); luz((3.6, -2.6, 1.2), 3.2, 24 * k, (.88, .93, 1.)); luz((.4, .2 if not muro else -1.6, 4.0), 3., 62 * k, (1., .985, .96))
    sc.render.filepath = f'{sal}/{c}.png'; bpy.ops.render.render(write_still=True)
    for o in obs + extra:
        da = o.data; D.objects.remove(o)
        {'Mesh': D.meshes, 'Camera': D.cameras}.get(type(da).__name__, D.lights).remove(da)
import time
for c in claves: t0 = time.time(); foto(c); print('FOTO', c, round(time.time() - t0, 1), 's', flush=True)
