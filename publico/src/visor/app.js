// ─────────────────────────────────────────────────────────────────────────────
//  VISOR · escena, cámara, cortes, niveles y panel
// ─────────────────────────────────────────────────────────────────────────────
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { E } from '../datos/edificio.js';
import { crearMateriales } from '../motor/materiales.js';
import { construir, cuartosDe } from '../motor/construir.js';
import { construirEntorno } from '../motor/entorno.js';

const $ = (s, r = document) => r.querySelector(s);
const P = E.planta;
const lienzo = $('#lienzo');

// ── Estado ───────────────────────────────────────────────────────────────────
const estado = {
  nivel: null,            // id del nivel activo (se ocultan los de arriba)
  solo: false,            // mostrar solo ese nivel
  separar: 0,             // metros de separación entre pisos
  cortes: { alto: { on: false, v: 30 }, x: { on: false, v: 0 }, z: { on: false, v: 0 } },
  capas: { fachada: true, muebles: true, vegetacion: true, entorno: true, etiquetas: true, cotas: false },
  hora: 10.5,
};

// ── Render ───────────────────────────────────────────────────────────────────
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setClearColor(0x000000, 0);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.localClippingEnabled = true;
lienzo.prepend(renderer.domElement);

const escena = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
escena.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
escena.environmentIntensity = 0.42;

const camara = new THREE.PerspectiveCamera(32, 1, 0.3, 900);
const control = new OrbitControls(camara, renderer.domElement);
control.enableDamping = true; control.dampingFactor = 0.08;
control.minDistance = 2.5; control.maxDistance = 260;
control.maxPolarAngle = Math.PI * 0.497;
control.screenSpacePanning = true;

// Luces: cielo + sol (el sol va de AMANECER, −Z, a ATARDECER, +Z)
const cielo = new THREE.HemisphereLight('#FFFFFF', '#B9AE9E', 0.75);
const sol = new THREE.DirectionalLight('#FFF4E2', 3.0);
sol.castShadow = true;
sol.shadow.mapSize.setScalar(matchMedia('(max-width: 800px)').matches ? 2048 : 4096);   // en teléfono, sombras más ligeras
Object.assign(sol.shadow.camera, { left: -46, right: 46, top: 52, bottom: -52, near: 10, far: 320 });
sol.shadow.bias = -0.0005; sol.shadow.normalBias = 0.06;
escena.add(cielo, sol, sol.target);

// Planos de corte (siempre tres; los apagados se mandan lejos)
const LEJOS = 1e5;
const planos = [new THREE.Plane(new THREE.Vector3(0, -1, 0), LEJOS), new THREE.Plane(new THREE.Vector3(-1, 0, 0), LEJOS), new THREE.Plane(new THREE.Vector3(0, 0, -1), LEJOS)];
const mats = crearMateriales(planos);

// Terreno: una base de maqueta con el hueco del edificio (los cortes dejan ver los sótanos)
const BASE = { x: 30, z: 36, radio: 5 };
const terreno = new THREE.Group();
function ponerTerreno(fondo) {
  const { x: X, z: Z, radio: R } = BASE;
  const f = new THREE.Shape();
  f.moveTo(-X + R, -Z); f.lineTo(X - R, -Z); f.absarc(X - R, -Z + R, R, -Math.PI / 2, 0);
  f.lineTo(X, Z - R); f.absarc(X - R, Z - R, R, 0, Math.PI / 2);
  f.lineTo(-X + R, Z); f.absarc(-X + R, Z - R, R, Math.PI / 2, Math.PI);
  f.lineTo(-X, -Z + R); f.absarc(-X + R, -Z + R, R, Math.PI, Math.PI * 1.5);
  const h = new THREE.Path(); const x1 = 0.5 - P.cx, x2 = 16.35 - P.cx, z1 = 0.09 - P.cy, z2 = 24.6 - P.cy;
  h.moveTo(x1, -z1); h.lineTo(x1, -z2); h.lineTo(x2, -z2); h.lineTo(x2, -z1); h.closePath();
  f.holes.push(h);
  const g = new THREE.ExtrudeGeometry(f, { depth: E.terreno - fondo, bevelEnabled: false, curveSegments: 10 });
  g.rotateX(-Math.PI / 2); g.translate(0, fondo, 0);
  const suelo = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#E6E1D8', roughness: 1, clippingPlanes: planos }));
  suelo.receiveShadow = true;
  const tapa = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#B9AE9C', side: THREE.BackSide, clippingPlanes: planos }));
  terreno.add(suelo, tapa); escena.add(terreno);
}

// ── Edificio ─────────────────────────────────────────────────────────────────
const { raiz, niveles } = construir(mats);
escena.add(raiz);
const porId = Object.fromEntries(niveles.map(n => [n.id, n]));
const iLobby = niveles.findIndex(n => n.id === 'L');
const ALTO = niveles.at(-1).y0, FONDO = niveles[0].y0;
ponerTerreno(FONDO - 0.6);
const entorno = construirEntorno(mats);
terreno.add(entorno);

// Resaltado del cuarto elegido
const marca = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({ color: '#B8973A', transparent: true, opacity: 0.38, depthWrite: false }));
marca.visible = false; marca.renderOrder = 3; escena.add(marca);

// ── Aplicar estado ───────────────────────────────────────────────────────────
let sucio = true, sombras = true;
const pedir = (conSombra = false) => { sucio = true; if (conSombra) sombras = true; };

function yNivel(n) { return n.y0 + (n.indice - iLobby) * estado.separar; }

function aplicar() {
  const act = estado.nivel ? porId[estado.nivel] : null;
  const hayCorte = Object.values(estado.cortes).some(c => c.on);
  for (const n of niveles) {
    const g = n.grupo;
    g.visible = !act || (n.indice <= act.indice && (!estado.solo || n.indice === act.indice));
    g.position.y = yNivel(n);
    for (const o of g.children) {
      const capa = o.userData.capa;
      if (o.userData.tapa) o.visible = hayCorte;
      else o.visible = capa in estado.capas ? estado.capas[capa] : true;
    }
  }
  const c = estado.cortes;
  planos[0].constant = c.alto.on ? c.alto.v : LEJOS;
  planos[1].constant = c.x.on ? c.x.v : LEJOS;
  planos[2].constant = c.z.on ? c.z.v : LEJOS;
  terreno.visible = !(estado.separar > 0 || (act && act.y0 < 0));
  for (const o of entorno.children) o.visible = estado.capas.entorno && (o.userData.capa !== 'vegetacion' || estado.capas.vegetacion);
  marca.visible = false;
  armarEtiquetas();
  pintarPanel();
  pedir(true);
}

// Al caer el sol se encienden las luminarias y los interiores toman un tono cálido.
// No hay una sola lámpara de verdad: es brillo propio de los materiales, así que no cuesta nada.
const BRILLO = { luz: ['#FFC878', 5.2], vidrio: ['#FFB66A', 1.0], muroInt: ['#FFD3A0', 0.40], plafon: ['#FFD9B0', 0.46], muro: ['#FFD3A0', 0.14], madera: ['#D89A5E', 0.14], piedra: ['#F3D2A8', 0.12], plafonMadera: ['#E0A060', 0.26] };
for (const [k, [c]] of Object.entries(BRILLO)) mats[k].emissive.set(c);
const CIELO = [['#FBFAF7', '#F8DDBE'], ['#EFEBE4', '#DDB9A6'], ['#DDD7CC', '#8C8799']].map(([dia, tarde]) => [new THREE.Color(dia), new THREE.Color(tarde)]);
const tinta = new THREE.Color();

function ponerSol() {
  const a = THREE.MathUtils.clamp((estado.hora - 6) / 13.5, 0.02, 0.985) * Math.PI;
  const dir = new THREE.Vector3(0.42, Math.sin(a) * 1.0 + 0.06, -Math.cos(a)).normalize();
  sol.position.copy(dir).multiplyScalar(170).add(new THREE.Vector3(0, 20, 0));
  sol.target.position.set(0, 20, 0);
  const k = Math.sin(a), tarde = 1 - THREE.MathUtils.smoothstep(k, 0.10, 0.58);
  sol.intensity = 0.35 + 3.0 * k;
  sol.color.set('#FF9A55').lerp(tinta.set('#FFF6EA'), Math.min(1, k * 1.25));
  cielo.intensity = 0.30 + 0.52 * k;
  cielo.color.set('#9AA6CC').lerp(tinta.set('#FFFFFF'), 1 - tarde);
  escena.environmentIntensity = 0.27 + 0.17 * k;
  for (const [k2, [, v]] of Object.entries(BRILLO)) mats[k2].emissiveIntensity = v * tarde + (k2 === 'luz' ? 0.18 : 0);
  mats.vidrio.opacity = 0.30 + 0.22 * tarde;
  CIELO.forEach(([dia, noche], i) => lienzo.style.setProperty('--cielo-' + (i + 1), '#' + tinta.copy(dia).lerp(noche, tarde).getHexString()));
  pedir(true);
}

// ── Cámara: vistas con transición suave ──────────────────────────────────────
let vuelo = null;
function volar(pos, obj, ms = 900) {
  vuelo = { p0: camara.position.clone(), o0: control.target.clone(), p1: new THREE.Vector3(...pos), o1: new THREE.Vector3(...obj), t0: performance.now(), ms };
  pedir();
}
const ARRIBA = new THREE.Vector3(0, 1, 0);
const cimaY = () => yNivel(niveles.at(-1)) + 1.4;
const cajaEdificio = (sotanos = estado.separar > 0) => new THREE.Box3(new THREE.Vector3(-P.cx, sotanos ? yNivel(niveles[0]) : E.terreno, -P.cy), new THREE.Vector3(P.cx, cimaY(), P.cy));
const cajaNivel = (n, r = [0, 0, P.ancho, P.largo]) => { const y = yNivel(n);
  return new THREE.Box3(new THREE.Vector3(r[0] - P.cx, y, r[1] - P.cy), new THREE.Vector3(r[2] - P.cx, y + Math.min(n.h, 3), r[3] - P.cy)); };

// Coloca la cámara en la dirección `dir` a la distancia justa para que la caja quepa en pantalla.
function encuadrar(dir, caja, margen = 1.07, ms) {
  const obj = caja.getCenter(new THREE.Vector3());
  const f = new THREE.Vector3(...dir).normalize().negate();
  const der = new THREE.Vector3().crossVectors(f, ARRIBA).normalize(), arr = new THREE.Vector3().crossVectors(der, f);
  const tv = Math.tan(THREE.MathUtils.degToRad(camara.fov / 2)), th = tv * camara.aspect;
  let d = 0; const c = new THREE.Vector3();
  for (let i = 0; i < 8; i++) {
    c.set(i & 1 ? caja.max.x : caja.min.x, i & 2 ? caja.max.y : caja.min.y, i & 4 ? caja.max.z : caja.min.z).sub(obj);
    const z = c.dot(f);
    d = Math.max(d, Math.abs(c.dot(der)) / th * margen - z, Math.abs(c.dot(arr)) / tv * margen - z);
  }
  volar(obj.clone().addScaledVector(f, -d).toArray(), obj.toArray(), ms);
}
const DIR = { edificio: [0.62, 0.2, -0.76], amanecer: [0, 0.03, -1], atardecer: [0, 0.03, 1], lateral: [1, 0.03, 0], planta: [0, 1, 0.0012] };   // planta: AMANECER arriba, como en los planos
const VISTAS = {
  edificio: () => encuadrar(DIR.edificio, cajaEdificio()),
  amanecer: () => encuadrar(DIR.amanecer, cajaEdificio()),
  atardecer: () => encuadrar(DIR.atardecer, cajaEdificio()),
  lateral: () => encuadrar(DIR.lateral, cajaEdificio()),
  planta: () => encuadrar(DIR.planta, estado.nivel ? cajaNivel(porId[estado.nivel]) : cajaNivel(niveles.at(-2)), 1.16),
  depto: () => {
    estado.nivel = 'P6'; estado.solo = false; aplicar();
    encuadrar([-0.10, 1, -0.62], cajaNivel(porId.P6, [0, 0, 8.5, 11.2]), 1.12);
  },
  corte: () => {
    estado.nivel = null; estado.cortes.x.on = true; estado.cortes.x.v = 0.6; aplicar();
    encuadrar([1, 0.05, 0.12], cajaEdificio(true));
  },
  // Acércate al entrepiso: el corte deja ver las cinco capas que separan a un vecino de otro
  acustica: () => {
    estado.nivel = null; estado.solo = false; estado.separar = 0;
    estado.cortes.alto.on = estado.cortes.z.on = false; estado.cortes.x.on = true; estado.cortes.x.v = -2.0; aplicar();
    const y = porId.P7.y0, z = -7.5;
    const baja = lienzo.clientWidth < 700 ? 0.75 : 0;          // en teléfono la ficha tapa media pantalla: sube el corte
    volar([1.6, y + 0.25 - baja * 0.4, z], [-2.0, y - 0.25 - baja, z]);
    fichaAcustica();
  },
};

function fichaAcustica() {
  const p = E.piso, cm = v => Math.round(v * 100) + ' cm', total = p.firme + p.manta + p.losa + p.camara + p.plafon;
  const filas = [
    ['firme', 'Firme flotante', p.firme, 'No toca los muros: ahí mueren los tacones y el arrastre de muebles'],
    ['manta', 'Manta acústica', p.manta, 'Separa el firme de la losa'],
    ['losa', 'Losa maciza', p.losa, 'Masa contra voces y música'],
    ['lana', 'Cámara con lana mineral', p.camara, 'Amortigua lo que alcance a pasar'],
    ['plafon', 'Plafón colgado', p.plafon, 'Con soportes elásticos, separado de los muros'],
  ];
  const el = $('#ficha');
  el.innerHTML = `<span class="sobre">Entrepiso acústico · ${cm(total)}</span><h3>Arriba hay reunión. Abajo no se oye.</h3><ul class="acustica">`
    + filas.map(([k, n, v, t]) => `<li><i style="background:#${mats[k].userData.tapa.color.getHexString()}"></i><span><b>${n}</b>${t}</span><em>${cm(v)}</em></li>`).join('')
    + `</ul><p class="nota">Piso a piso ${E.entrepiso.toFixed(2)} m · quedan <b>${(E.entrepiso - total).toFixed(2)} m</b> libres de piso a plafón.</p>`;
  el.hidden = false; fichaNivel = null;
}

function verNivel(id) {
  estado.nivel = estado.nivel === id ? null : id;
  aplicar();
  if (!estado.nivel) return VISTAS.edificio();
  const d = camara.position.clone().sub(control.target); d.y = 0;
  if (d.lengthSq() < 1) d.set(0.6, 0, -1);
  d.normalize();
  encuadrar([d.x, 1.15, d.z], cajaNivel(porId[id]), 1.04);
}

// ── Etiquetas (HTML proyectado sobre el modelo) ──────────────────────────────
const capaEtq = $('#etiquetas');
let etiquetas = [];
function etiqueta(texto, clase, pos, datos) {
  const el = document.createElement('div');
  el.className = 'etq ' + clase; el.innerHTML = texto;
  if (datos.nivel) el.addEventListener('click', () => verNivel(datos.nivel));
  capaEtq.append(el);
  etiquetas.push({ el, pos, ...datos });
}
function armarEtiquetas() {
  capaEtq.replaceChildren(); etiquetas = [];
  if (!estado.capas.etiquetas && !estado.capas.cotas) return;
  const act = estado.nivel ? porId[estado.nivel] : null;
  if (estado.capas.etiquetas) {
    if (act) {
      const y = yNivel(act) + 0.1;
      for (const c of cuartosDe(act)) {
        const [x1, y1, x2, y2] = c.r;
        if ((x2 - x1) * (y2 - y1) < 1.6) continue;
        etiqueta(c.nombre, 'cuarto', new THREE.Vector3((x1 + x2) / 2 - P.cx, y, (y1 + y2) / 2 - P.cy), { tam: Math.max(x2 - x1, y2 - y1) });
      }
      if (act.tipo === 'depto' || act.tipo === 'rooftop') for (const [u, x, z] of [['A', -4.2, -13.6], ['B', 4.2, -13.6], ['C', -4.2, 13.6], ['D', 4.2, 13.6]])
        etiqueta((act.tipo === 'depto' ? 'Depto ' : 'Terraza ') + u, 'unidad', new THREE.Vector3(x, y, z), {});
    } else {
      const bajoTierra = estado.separar > 0 || estado.cortes.x.on || estado.cortes.z.on;
      for (const n of niveles) {
        if (!n.etiqueta || (n.y0 < 0 && !bajoTierra)) continue;
        etiqueta(`<b>${n.etiqueta}</b>${n.nombre}`, 'nivel', new THREE.Vector3(0, yNivel(n) + n.h / 2, 0), { nivel: n.id });
      }
    }
    const yr = act ? yNivel(act) : E.terreno + 0.2, dr = act ? 3.2 : 15;
    etiqueta('☀ AMANECER', 'rumbo', new THREE.Vector3(0, yr, -P.cy - dr), {});
    etiqueta('ATARDECER ☾', 'rumbo', new THREE.Vector3(0, yr, P.cy + dr), {});
  }
  if (estado.capas.cotas) {
    const t = E.terreno;
    etiqueta(P.ancho.toFixed(2) + ' m', 'cota', new THREE.Vector3(0, t, -P.cy - 3.2), {});
    etiqueta(P.largo.toFixed(2) + ' m', 'cota', new THREE.Vector3(P.cx + 3.2, t, 0), {});
    etiqueta((ALTO - 0).toFixed(2) + ' m', 'cota', new THREE.Vector3(P.cx + 1.2, ALTO / 2, -P.cy - 1.2), {});
    etiqueta(FONDO.toFixed(2) + ' m', 'cota', new THREE.Vector3(P.cx + 1.2, FONDO / 2, -P.cy - 1.2), {});
  }
  cotas.visible = estado.capas.cotas;
}
const v3 = new THREE.Vector3();
function moverEtiquetas() {
  const w = lienzo.clientWidth, h = lienzo.clientHeight;
  // Las etiquetas de nivel se pegan a la esquina que queda más a la izquierda en pantalla
  const pxm = h / (2 * Math.tan(THREE.MathUtils.degToRad(camara.fov / 2)));
  let ex = 0, ez = 0, min = Infinity;
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    v3.set(sx * P.cx, control.target.y, sz * P.cy).project(camara);
    if (v3.x < min) { min = v3.x; ex = sx * (P.cx + 0.4); ez = sz * (P.cy + 0.4); }
  }
  for (const e of etiquetas) {
    if (e.nivel) { e.pos.x = ex; e.pos.z = ez; }
    v3.copy(e.pos).project(camara);
    // un cuarto solo lleva nombre si en pantalla mide lo suficiente para que quepa
    const chico = e.tam && e.tam * pxm / camara.position.distanceTo(e.pos) < 54;
    const fuera = v3.z > 1 || Math.abs(v3.x) > 1.1 || Math.abs(v3.y) > 1.1 || chico;
    e.el.style.display = fuera ? 'none' : '';
    if (!fuera) e.el.style.transform = `translate(${e.nivel ? '-100%' : '-50%'},-50%) translate(${((v3.x + 1) / 2 * w).toFixed(1)}px,${((1 - v3.y) / 2 * h).toFixed(1)}px)`;
  }
}

// Líneas de cota generales
const cotas = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: '#B8973A' }));
{
  const t = E.terreno + 0.05, a = P.cx, b = P.cy, p = [];
  const seg = (x1, y1, z1, x2, y2, z2) => p.push(x1, y1, z1, x2, y2, z2);
  seg(-a, t, -b - 2.4, a, t, -b - 2.4); seg(-a, t, -b - 2.0, -a, t, -b - 2.8); seg(a, t, -b - 2.0, a, t, -b - 2.8);
  seg(a + 2.4, t, -b, a + 2.4, t, b); seg(a + 2.0, t, -b, a + 2.8, t, -b); seg(a + 2.0, t, b, a + 2.8, t, b);
  seg(a + 1.2, FONDO, -b - 1.2, a + 1.2, ALTO, -b - 1.2); seg(a + 0.8, 0, -b - 1.2, a + 1.6, 0, -b - 1.2);
  seg(a + 0.8, ALTO, -b - 1.2, a + 1.6, ALTO, -b - 1.2); seg(a + 0.8, FONDO, -b - 1.2, a + 1.6, FONDO, -b - 1.2);
  cotas.geometry.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  cotas.visible = false; escena.add(cotas);
}

// ── Clic: ficha del cuarto ───────────────────────────────────────────────────
const rayo = new THREE.Raycaster(), raton = new THREE.Vector2();
let abajo = null;
renderer.domElement.addEventListener('pointerdown', e => { abajo = [e.clientX, e.clientY]; });
renderer.domElement.addEventListener('pointerup', e => {
  if (!abajo || Math.hypot(e.clientX - abajo[0], e.clientY - abajo[1]) > 5) return;
  const r = renderer.domElement.getBoundingClientRect();
  raton.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  rayo.setFromCamera(raton, camara);
  const visibles = [];
  for (const n of niveles) if (n.grupo.visible) for (const o of n.grupo.children) if (o.visible && !o.userData.tapa && !o.material.transparent) visibles.push(o);
  const toque = rayo.intersectObjects(visibles, false).find(t => planos.every(pl => pl.distanceToPoint(t.point) >= 0));
  if (!toque) { marca.visible = false; ficha(null); pedir(); return; }
  const nv = toque.object.parent.userData.nivel;
  const x = toque.point.x + P.cx, y = toque.point.z + P.cy;
  const cuarto = cuartosDe(nv).filter(c => x >= c.r[0] && x <= c.r[2] && y >= c.r[1] && y <= c.r[3])
    .sort((a, b) => (a.r[2] - a.r[0]) * (a.r[3] - a.r[1]) - (b.r[2] - b.r[0]) * (b.r[3] - b.r[1]))[0];
  if (cuarto) {
    const [x1, y1, x2, y2] = cuarto.r;
    marca.scale.set(x2 - x1, 1, y2 - y1);
    marca.position.set((x1 + x2) / 2 - P.cx, yNivel(nv) + 0.035, (y1 + y2) / 2 - P.cy);
    marca.visible = true;
  } else marca.visible = false;
  ficha(nv, cuarto);
  pedir();
});
renderer.domElement.addEventListener('dblclick', () => { if (fichaNivel && fichaNivel !== estado.nivel) verNivel(fichaNivel); });

let fichaNivel = null;
function ficha(nv, cuarto) {
  const el = $('#ficha');
  if (!nv) { el.hidden = true; fichaNivel = null; return; }
  fichaNivel = nv.id;
  const cota = (nv.y0 >= 0 ? '+' : '') + nv.y0.toFixed(2) + ' m';
  let h = `<span class="sobre">${nv.etiqueta ? 'Nivel ' + nv.etiqueta + ' · ' : ''}${cota}</span><h3>${nv.nombre}${cuarto?.unidad ? ' · ' + (nv.tipo === 'rooftop' ? 'Terraza ' : 'Depto ') + cuarto.unidad : ''}</h3>`;
  if (cuarto) {
    const a = cuarto.r[2] - cuarto.r[0], b = cuarto.r[3] - cuarto.r[1];
    h += `<p class="cuarto">${cuarto.nombre}</p><p class="med">${a.toFixed(2)} × ${b.toFixed(2)} m · <b>${(a * b).toFixed(1)} m²</b></p>`;
    if (cuarto.nota) h += `<p class="nota">${cuarto.nota}</p>`;
  } else if (nv.nota) h += `<p class="nota">${nv.nota}</p>`;
  if (nv.etiqueta && estado.nivel !== nv.id) h += `<button data-ver="${nv.id}">Ver este nivel</button>`;
  el.innerHTML = h; el.hidden = false;
}
$('#ficha').addEventListener('click', e => { const id = e.target.dataset?.ver; if (id) { verNivel(id); $('#ficha').hidden = true; } });

// ── Panel ────────────────────────────────────────────────────────────────────
const lista = $('#niveles');
for (const n of [...niveles].reverse()) {
  if (!n.etiqueta) continue;
  const b = document.createElement('button');
  b.dataset.nivel = n.id; b.className = 'fila ' + n.tipo;
  b.innerHTML = `<span class="num">${n.etiqueta}</span><span class="txt"><b>${n.nombre}</b><i>${n.nota || ''}</i></span>`;
  b.addEventListener('click', () => verNivel(n.id));
  lista.append(b);
}
document.querySelectorAll('[data-vista]').forEach(b => b.addEventListener('click', () => {
  if (b.dataset.vista === 'edificio') { estado.nivel = null; estado.solo = false; for (const c of Object.values(estado.cortes)) c.on = false; estado.separar = 0; aplicar(); }
  if (b.dataset.vista !== 'acustica') ficha(null);
  VISTAS[b.dataset.vista]();
}));
document.querySelectorAll('[data-capa]').forEach(c => c.addEventListener('change', () => { estado.capas[c.dataset.capa] = c.checked; aplicar(); }));
document.querySelectorAll('[data-corte]').forEach(c => {
  const k = c.dataset.corte, r = $(`[data-corte-v="${k}"]`);
  c.addEventListener('change', () => { estado.cortes[k].on = c.checked; aplicar(); });
  r.addEventListener('input', () => { estado.cortes[k].v = +r.value; estado.cortes[k].on = true; aplicar(); });
});
$('#solo').addEventListener('change', e => { estado.solo = e.target.checked; aplicar(); });
$('#separar').addEventListener('input', e => { estado.separar = +e.target.value; aplicar(); });
$('#separar').addEventListener('change', () => { if (!estado.nivel) { const d = camara.position.clone().sub(control.target).normalize(); if (estado.separar > 0) d.y = Math.max(d.y, 0.42); encuadrar(d.toArray(), cajaEdificio()); } });
$('#hora').addEventListener('input', e => { estado.hora = +e.target.value; ponerSol(); pintarPanel(); });
$('#abrir').addEventListener('click', () => document.body.classList.toggle('panel-abierto'));
// En teléfono el panel es un cajón: se cierra al elegir vista o nivel, o al tocar el modelo
const cerrarCajon = () => document.body.classList.remove('panel-abierto');
renderer.domElement.addEventListener('pointerdown', cerrarCajon);
document.querySelectorAll('[data-vista], #niveles .fila').forEach(b => b.addEventListener('click', cerrarCajon));

function pintarPanel() {
  lista.querySelectorAll('.fila').forEach(b => {
    const n = porId[b.dataset.nivel], act = estado.nivel ? porId[estado.nivel] : null;
    b.classList.toggle('activo', estado.nivel === n.id);
    b.classList.toggle('oculto', !!act && (n.indice > act.indice || (estado.solo && n.indice !== act.indice)));
  });
  for (const k of ['alto', 'x', 'z']) {
    $(`[data-corte="${k}"]`).checked = estado.cortes[k].on;
    $(`[data-corte-v="${k}"]`).value = estado.cortes[k].v;
    $(`[data-corte-t="${k}"]`).textContent = estado.cortes[k].on ? estado.cortes[k].v.toFixed(1) + ' m' : '—';
  }
  $('#solo').checked = estado.solo;
  $('#separar').value = estado.separar; $('#separar-t').textContent = estado.separar ? estado.separar.toFixed(1) + ' m' : '—';
  const hh = Math.floor(estado.hora), mm = Math.round((estado.hora - hh) * 60);
  $('#hora-t').textContent = hh + ':' + String(mm).padStart(2, '0');
}
$('[data-corte-v="alto"]').min = FONDO - 0.5; $('[data-corte-v="alto"]').max = ALTO + 1;

// ── Ciclo ────────────────────────────────────────────────────────────────────
function medir() {
  const w = lienzo.clientWidth, h = lienzo.clientHeight;
  renderer.setSize(w, h, false);
  renderer.domElement.style.width = w + 'px'; renderer.domElement.style.height = h + 'px';
  camara.aspect = w / h; camara.updateProjectionMatrix();
  pedir();
}
new ResizeObserver(medir).observe(lienzo);
control.addEventListener('change', () => pedir());
control.addEventListener('start', () => { vuelo = null; document.body.classList.add('usado'); });

function ciclo(t) {
  requestAnimationFrame(ciclo);
  if (vuelo) {
    const k = Math.min(1, (t - vuelo.t0) / vuelo.ms), s = k * k * (3 - 2 * k);
    camara.position.lerpVectors(vuelo.p0, vuelo.p1, s); control.target.lerpVectors(vuelo.o0, vuelo.o1, s);
    if (k >= 1) vuelo = null;
    sucio = true;
  }
  control.update();
  if (!sucio) return;
  sucio = false;
  if (sombras) { renderer.shadowMap.needsUpdate = true; sombras = false; }
  renderer.render(escena, camara);
  moverEtiquetas();
}

medir(); ponerSol(); aplicar();
VISTAS.edificio(); camara.position.copy(vuelo.p1); control.target.copy(vuelo.o1); vuelo = null;
requestAnimationFrame(ciclo);
document.body.classList.add('listo');

// Para inspeccionar y modificar en vivo desde la consola
window.SL01 = { E, estado, niveles, aplicar, ponerSol, VISTAS, verNivel, escena, camara, control, renderer, mats, entorno };
