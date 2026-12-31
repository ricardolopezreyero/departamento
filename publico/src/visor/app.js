// ─────────────────────────────────────────────────────────────────────────────
//  VISOR · escena, cámara, cortes, niveles y panel
// ─────────────────────────────────────────────────────────────────────────────
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { E } from '../datos/edificio.js';
import { CALOR, agua as aguaAlberca } from '../datos/alberca.js';
import { AGUA, CELDAS, calculo, riego } from '../datos/instalaciones.js';
import { calculo as calculoLuz, MARCAS, BATERIAS, INTERNET, CIRCUITOS, DATOS_DEPTO, internet, autonomia } from '../datos/electricidad.js';
import { guardado, HERRAJE, ACABADOS } from '../datos/guardado.js';
import { MIRADAS } from '../datos/miradas.js';
import { crearMateriales } from '../motor/materiales.js';
import { luzDeSol } from '../motor/materia.js';
import { crearEspejos } from './espejos.js';
import { hayGafas, crearGafas } from './gafas.js';
import { AGUA_U } from '../motor/agua.js';
import { ALBERCA, alturas as alturasAlberca } from '../datos/alberca.js';
import { construir, acercar, cuartosDe, CUADRANTES } from '../motor/construir.js';
import { PISO, despiece } from '../datos/acabados.js';
import { construirEntorno } from '../motor/entorno.js';
import { crearCielo, TONOS } from '../motor/cielo.js';

const $ = (s, r = document) => r.querySelector(s);
const P = E.planta;
const lienzo = $('#lienzo');
// /3d es la versión para todos: el mismo modelo, sin panel, sin planos y sin cuartos de máquinas (ver publico/tresde.js)
const PUBLICO = document.body.dataset.modo === 'publico';
const al = (s, ev, fn) => $(s)?.addEventListener(ev, fn);

// ── Estado ───────────────────────────────────────────────────────────────────
const estado = {
  nivel: null,            // id del nivel activo (se ocultan los de arriba)
  solo: false,            // mostrar solo ese nivel
  adentro: null,          // id del nivel donde estás parado: prende su luz sin quitarle el techo (lo usan las miradas)
  separar: 0,             // metros de separación entre pisos
  cortes: { alto: { on: false, v: 30 }, x: { on: false, v: 0 }, z: { on: false, v: 0 } },
  capas: { fachada: true, muebles: true, instalaciones: false, cables: false, vegetacion: true, entorno: true, etiquetas: true, cotas: false, personas: false },
  rayos: false,           // rayos X: false · 'agua' · 'luz'. El edificio se vuelve cristal y queda a la vista un solo tema: las tuberías o los cables
  hora: 10.5,
  abrir: false,           // muebles abiertos: se ven las bisagras, los cajones y lo que cabe adentro
  luzMueble: true,        // la luz interior prende al abrir; con esto en false se queda apagada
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

const camara = new THREE.PerspectiveCamera(32, 1, 0.4, 2400);
const control = new OrbitControls(camara, renderer.domElement);
control.enableDamping = true; control.dampingFactor = 0.08;
control.minDistance = 0.22; control.zoomToCursor = true; control.maxDistance = 330;
control.maxPolarAngle = Math.PI * 0.497;
control.screenSpacePanning = true;

// Luces: cielo + sol (el sol va de AMANECER, −Z, a ATARDECER, +Z)
const cielo = new THREE.HemisphereLight('#FFFFFF', '#B9AE9E', 0.75);
const sol = new THREE.DirectionalLight('#FFF4E2', 3.0);
sol.castShadow = true;
const telefono = matchMedia('(max-width: 800px)').matches;
sol.shadow.mapSize.setScalar(telefono ? 2048 : 4096);                                   // en teléfono, sombras más ligeras…
const alcance = telefono ? 62 : 96;                                                     // …y solo hasta la calle; en escritorio llegan al parque y a las casas
Object.assign(sol.shadow.camera, { left: -alcance, right: alcance, top: alcance + 4, bottom: -alcance - 4, near: 10, far: 420 });
sol.shadow.bias = -0.0005; sol.shadow.normalBias = 0.06;
escena.add(cielo, sol, sol.target);

// Planos de corte (siempre tres; los apagados se mandan lejos)
const LEJOS = 1e5;
const planos = [new THREE.Plane(new THREE.Vector3(0, -1, 0), LEJOS), new THREE.Plane(new THREE.Vector3(-1, 0, 0), LEJOS), new THREE.Plane(new THREE.Vector3(0, 0, -1), LEJOS)];
const mats = crearMateriales(planos, () => pedir());
mats._fantasma = new THREE.MeshBasicMaterial({ color: '#9DB1C9', transparent: true, opacity: 0.085, depthWrite: false, clippingPlanes: planos });

// Cielo y bruma: el horizonte se funde con el suelo
const boveda = crearCielo();
escena.add(boveda.malla);
escena.fog = new THREE.Fog('#C9D8EA', 150, 1250);

// Terreno: el llano de la ciudad, con el hueco del edificio (los cortes dejan ver los sótanos)
const terreno = new THREE.Group();
function ponerTerreno(fondo) {
  const X = 1400, f = new THREE.Shape();
  f.moveTo(-X, -X); f.lineTo(X, -X); f.lineTo(X, X); f.lineTo(-X, X); f.closePath();
  const h = new THREE.Path(); const x1 = 0.5 - P.cx, x2 = 16.35 - P.cx, z1 = 0.09 - P.cy, z2 = 24.6 - P.cy;
  h.moveTo(x1, -z1); h.lineTo(x1, -z2); h.lineTo(x2, -z2); h.lineTo(x2, -z1); h.closePath();
  f.holes.push(h);
  const g = new THREE.ExtrudeGeometry(f, { depth: E.terreno - fondo, bevelEnabled: false });
  g.rotateX(-Math.PI / 2); g.translate(0, fondo, 0);
  const suelo = new THREE.Mesh(g, mats.llano);
  suelo.receiveShadow = true;
  const tapa = new THREE.Mesh(g, mats.llano.userData.tapa);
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

// Luz de relleno: al abrir un piso de noche, nueve lámparas de verdad (sin sombra) alumbran sus muebles.
// Solo existen en el piso abierto; el resto del edificio sigue encendido con brillo propio y halos.
const RELLENO = 9, focos = Array.from({ length: RELLENO }, () => { const f = new THREE.PointLight('#FFC98F', 0, 12, 1.6); f.visible = false; escena.add(f); return f; });
const reticula = [3.2, 8.425, 13.65].flatMap(x => [4.2, 12.3, 20.4].map(y => [x, y]));
const enCuadrantes = pts => CUADRANTES.flatMap(q => pts.map(([x, y]) => { const r = q.f([x, y, x, y]); return [r[0], r[1]]; }));
const PUNTOS = {
  depto: [...enCuadrantes([[6.4, 4.7], [2.5, 6.1]]), [8.425, 12.3]],
  parque: [...enCuadrantes([[4.3, 3.6], [4.3, 8.6]]), [8.425, 12.3]], rooftop: [...enCuadrantes([[2.9, 4.2], [6.6, 4.2]]), [8.425, 12.3]],
  lobby: reticula, amenidades: reticula, estacionamiento: reticula,
  cisterna: [[3.9, 12.5], [3.9, 15.6], [9.2, 12.3], [12.6, 14.6], [11.6, 16.5], [3.85, 20.9], [9.9, 20.9], [14.45, 20.9], [13.6, 12.3]],
};
let encendido = 0;
function ponerRelleno() {
  const id = estado.nivel || estado.adentro, act = id ? porId[id] : null, pts = act && PUNTOS[act.tipo], on = !!pts && encendido > 0.03;
  focos.forEach((f, i) => {
    f.visible = on; if (!on) return;
    const [x, y] = pts[i];
    f.position.set(x - P.cx, yNivel(act) + Math.min(2.35, act.h - 0.9), y - P.cy);
    f.color.set(act.tipo === 'estacionamiento' || act.tipo === 'cisterna' ? '#E8EEFF' : act.tipo === 'amenidades' ? '#FFE4C4' : '#FFC98F');
    f.intensity = encendido * (act.tipo === 'depto' ? 7 : 11);
  });
}

// ── Aplicar estado ───────────────────────────────────────────────────────────
let sucio = true, sombras = true;
const pedir = (conSombra = false) => { sucio = true; if (conSombra) sombras = true; };

let arma = null;                                             // el edificio se arma piso por piso: cada uno cae sobre el anterior
function yNivel(n) { return n.y0 + (n.indice - iLobby) * estado.separar; }

// Los frentes de los muebles se dibujan dos veces, cerrados y abiertos; la luz interior solo existe con el mueble abierto
// Solo se abren los del nivel activo: los demás pisos no se ven por dentro y no vale la pena dibujarlos abiertos.
const FRENTES = { puertas: ab => !ab, abierto: ab => ab, luzMueble: ab => ab && estado.luzMueble };

function visibles() {
  const act = estado.nivel ? porId[estado.nivel] : null;
  const hayCorte = Object.values(estado.cortes).some(c => c.on);
  for (const n of niveles) {
    const g = n.grupo;
    g.visible = estado.gafas ? n.id === estado.gafas : !act || (n.indice <= act.indice && (!estado.solo || n.indice === act.indice));
    g.position.y = yNivel(n);
    if (arma && n.indice >= iLobby) { const k = Math.min(1, Math.max(0, (arma.t - (n.indice - iLobby) * arma.paso) / arma.cae)); if (!k) g.visible = false; g.position.y += (1 - k) ** 3 * arma.alto; }
    for (const o of g.children) {
      const capa = o.userData.capa, k = capa === 'equipos' ? 'muebles' : capa;         // los equipos se apagan con los muebles
      if (o.userData.tapa) { o.visible = hayCorte && !estado.rayos; continue; }
      if (n.cerca ? o.userData.lejos : o.userData.fino) { o.visible = false; continue; }    // dos versiones de lo mismo: nunca las dos a la vez
      const cuerpo = capa === 'estructura' || capa === 'pisos', fantasma = estado.rayos && cuerpo;
      o.visible = estado.rayos ? cuerpo || capa === 'equipos' || (estado.rayos === 'agua' ? capa === 'instalaciones' || capa === 'agua' : capa === 'cables' || capa === 'luces')
        : capa in FRENTES ? estado.capas.muebles && FRENTES[capa](estado.abrir && n === act) : k in estado.capas ? estado.capas[k] : true;
      o.material = fantasma ? mats._fantasma : o.userData.mat;
      o.castShadow = !fantasma && o.userData.sombra;
    }
  }
}
function aplicar() {
  const act = estado.nivel ? porId[estado.nivel] : null;
  visibles();
  mats._fantasma.opacity = estado.rayos && estado.solo && act ? 0.19 : 0.085;      // un nivel solo: sus muros se marcan más, como en un plano
  const c = estado.cortes;
  planos[0].constant = c.alto.on ? c.alto.v : LEJOS;
  // x y z cortan lo de más allá; con `inv` cortan lo de más acá (lo usan las vistas de guardado, para ver un mueble de frente)
  planos[1].normal.x = c.x.on && c.x.inv ? 1 : -1; planos[1].constant = c.x.on ? (c.x.inv ? -c.x.v : c.x.v) : LEJOS;
  planos[2].normal.z = c.z.on && c.z.inv ? 1 : -1; planos[2].constant = c.z.on ? (c.z.inv ? -c.z.v : c.z.v) : LEJOS;
  terreno.visible = !(estado.rayos || (estado.separar > 0 && !PUBLICO) || (act && act.y0 < 0));
  if (PUBLICO) estado.capas.etiquetas = !!act;
  for (const o of entorno.children) o.visible = estado.capas.entorno && (o.userData.capa !== 'vegetacion' || estado.capas.vegetacion);
  marca.visible = false;
  ponerRelleno();
  armarEtiquetas();
  pintarPanel();
  pedir(true);
}

// ── De cerca ─────────────────────────────────────────────────────────────────
// Los muebles, plantas, aparatos y apagadores existen en dos versiones: una ligera, que es la que se ve en todo el edificio, y una
// fina, que se arma la primera vez que alguien se acerca. Solo hay uno o dos pisos finos a la vez: por eso el celular aguanta.
const CERCA = telefono ? 9 : 14, adentroDe = new THREE.Vector3();
const QUIETO = matchMedia('(prefers-reduced-motion: reduce)').matches; let mueveAgua = false, tAgua = 0;
const ojo = () => camara.getWorldPosition(adentroDe);
const ROOFTOP_VASO = (p) => { const [x1, y1, x2, y2] = ALBERCA.vaso, x = Math.min(p.x + P.cx, P.cx - p.x), y = Math.min(p.z + P.cy, P.cy - p.z); return x > x1 && x < x2 + 0.2 && y > y1 && y < y2; };
function pisosCerca() {
  if (estado.rayos || !estado.capas.muebles) return [];
  const p = ojo(), out = [];
  for (const n of niveles) {
    if (!n.finos?.length || !n.grupo.visible) continue;
    const y = yNivel(n), dx = Math.max(0, Math.abs(p.x) - P.cx), dz = Math.max(0, Math.abs(p.z) - P.cy), dy = Math.max(y - p.y, 0, p.y - y - n.h), d = Math.hypot(dx, dy, dz);
    // con el piso abierto (sin techo) se ve todo desde arriba: ahí cuenta la distancia a lo que se está mirando
    const abierto = estado.nivel === n.id, tope = abierto ? CERCA * 1.7 : dx + dz > 0 && dy > 0.5 ? CERCA * 0.5 : CERCA;
    if (d < tope) out.push([d + (abierto ? -5 : 0), n]);
  }
  return out.sort((a, b) => a[0] - b[0]).slice(0, telefono ? 1 : 2).map(([, n]) => n);
}
// `ya` = de un jalón (miradas y fotos); si no, un mueble por cuadro, para no trabar el paseo
function detallarCerca(ya = false) {
  const van = pisosCerca(); let cambio = false, falta = false;
  for (const n of van) if (!n.cerca) { if (acercar(n, mats, ya ? Infinity : 1)) { n.cerca = true; cambio = true; } else falta = true; }
  for (const n of niveles) if (n.cerca && !van.includes(n)) { n.cerca = false; cambio = true; }
  if (cambio) { visibles(); pedir(true); }
  if (falta) pedir();
  // el agua solo se mueve si hay alguien cerca para verla: lejos no gasta batería
  const p = ojo(), rt = porId.RT, y = p.y - yNivel(rt); AGUA_U.uAguaY.value = yNivel(rt) + alturasAlberca.agua;
  mueveAgua = !QUIETO && !estado.rayos && (van.includes(rt) || (p.y < E.terreno + 9 && Math.hypot(Math.max(0, Math.abs(p.x) - P.cx), Math.max(0, Math.abs(p.z) - P.cy)) < 26));
  AGUA_U.uDentro.value = y < alturasAlberca.agua && y > -1.2 && ROOFTOP_VASO(p) ? 1 : 0;
}

// Al caer el sol se encienden las luminarias. Son de dos clases, y ninguna es una lámpara "de verdad":
//  · brillo propio de los materiales (focos, tiras de LED, pantallas, ventanas)
//  · halos: la luz que cada lámpara deja sobre el piso y los muros (ver datos/iluminacion.js)
// Así el edificio completo, con miles de puntos de luz, se dibuja igual de rápido de noche que de día.
const BRILLO = {
  luz: ['#FFC878', 5.4], luzNeutra: ['#E6EEFF', 4.4], luzVerde: ['#54E08A', 3.2], ventanaLuz: ['#FFC27A', 1.7],
  vidrio: ['#FFB66A', 0.85], muroInt: ['#FFD3A0', 0.22], plafon: ['#FFD9B0', 0.34], muro: ['#FFD3A0', 0.10],
  madera: ['#D89A5E', 0.11], piedra: ['#F3D2A8', 0.10], plafonMadera: ['#E0A060', 0.24], agua: ['#35C9E0', 0.75], espejoAgua: ['#1F8FA6', 0.45],
};
for (const [k, [c]] of Object.entries(BRILLO)) mats[k].emissive.set(c);
mats.haloMueble.opacity = 0.40; mats.haloMueble.visible = true;          // la luz de un mueble abierto no depende de la hora
const HALO = { haloCalido: 0.20, haloNeutro: 0.22, haloAgua: 0.50, haloTele: 0.20, haloFachada: 0.52, haloCalle: 0.46 };
const tinta = new THREE.Color(), tinta2 = new THREE.Color();
const SOL_BAJO = new THREE.Color('#FF8A3D'), SOL_ALTO = new THREE.Color('#FFF6EA'), LUNA = new THREE.Color('#9DB4E8');
const paso = THREE.MathUtils.smoothstep;

function ponerSol() {
  // El sol sale a las 6:00 por AMANECER (−Z) y se mete a las 19:00 por ATARDECER (+Z); después sigue bajo el horizonte
  const a = (estado.hora - 6) / 13 * Math.PI, k = Math.sin(a);
  const dir = new THREE.Vector3(0.42, k + 0.04, -Math.cos(a)).normalize();
  const dia = paso(k, -0.06, 0.22), tarde = 1 - paso(k, 0.10, 0.58), noche = 1 - paso(k, -0.24, 0.05), luces = 1 - paso(k, 0.02, 0.40);
  const luna = boveda.u.uLuna.value;

  // Una sola luz con sombra: de día es el sol; de noche, la luna
  const deNoche = k < -0.10; luzDeSol.value.copy(deNoche ? luna : dir);
  sol.position.copy(deNoche ? luna : dir).multiplyScalar(210).add(new THREE.Vector3(0, 20, 0));
  sol.target.position.set(0, 20, 0);
  sol.intensity = deNoche ? 0.42 * (1 - paso(k, -0.30, -0.10)) : (0.25 + 3.0 * Math.max(k, 0)) * paso(k, -0.10, 0.03);
  if (deNoche) sol.color.copy(LUNA); else sol.color.copy(SOL_BAJO).lerp(SOL_ALTO, Math.min(1, Math.max(k, 0) * 1.25));
  cielo.intensity = 0.15 + 0.24 * dia + 0.46 * Math.max(k, 0);
  cielo.color.set('#3E4E86').lerp(tinta.set('#9AA6CC'), dia).lerp(tinta.set('#FFFFFF'), 1 - tarde);
  cielo.groundColor.set('#24211F').lerp(tinta.set('#B9AE9E'), dia);
  escena.environmentIntensity = 0.09 + 0.22 * dia + 0.14 * Math.max(k, 0);

  // Luminarias, pantallas y halos
  for (const [k2, [, v]] of Object.entries(BRILLO)) mats[k2].emissiveIntensity = v * (k2 === 'vidrio' || k2.startsWith('luz') || k2 === 'ventanaLuz' ? tarde : tarde * (1 - 0.25 * noche)) + (k2 === 'luz' ? 0.18 : 0);
  mats.vidrio.opacity = 0.30 + 0.22 * tarde;
  mats.arte.emissiveIntensity = mats.ayuda.emissiveIntensity = 0.10 + 0.16 * luces; mats.tele.emissiveIntensity = 0.85 + 0.45 * luces;
  for (const [k2, v] of Object.entries(HALO)) { mats[k2].opacity = v * luces; mats[k2].visible = luces > 0.02; }
  encendido = luces; ponerRelleno();
  AGUA_U.uSolI.value = deNoche ? 0 : Math.max(k, 0) * paso(k, 0, 0.1); AGUA_U.uFoco.value = luces;

  // Cielo y bruma
  const u = boveda.u, cen = u.uCenit.value, hor = u.uHorizonte.value;
  const mezcla = (c, i) => c.copy(TONOS.dia[i]).lerp(TONOS.tarde[i], tarde * (1 - noche)).lerp(TONOS.noche[i], noche);
  mezcla(cen, 0); mezcla(hor, 1);
  u.uSuelo.value.copy(hor).lerp(tinta2.set('#B9AF9A').multiplyScalar(0.5 * dia + 0.04), 0.30);
  u.uSol.value.copy(dir); u.uColorSol.value.copy(SOL_BAJO).lerp(SOL_ALTO, Math.min(1, Math.max(k, 0) * 1.6));
  u.uDia.value = dia; u.uTarde.value = tarde; u.uNoche.value = noche; u.uDeriva.value = estado.hora * 0.035;
  AGUA_U.uCieloA.value.copy(cen); AGUA_U.uCieloB.value.copy(hor);
  escena.fog.color.copy(u.uSuelo.value);
  mats.llano.userData.tapa.color.set('#8C8272').multiplyScalar(1 - 0.72 * noche);          // el corte del terreno también anochece
  lienzo.classList.toggle('noche', noche > 0.5);
  lienzo.style.setProperty('--cielo-1', '#' + tinta.copy(hor).getHexString()); lienzo.style.setProperty('--cielo-2', '#' + tinta.copy(hor).getHexString()); lienzo.style.setProperty('--cielo-3', '#' + tinta.copy(cen).getHexString());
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
const cajaEdificio = (sotanos = estado.separar > 0 && !PUBLICO) => new THREE.Box3(new THREE.Vector3(-P.cx, sotanos ? yNivel(niveles[0]) : E.terreno, -P.cy), new THREE.Vector3(P.cx, cimaY(), P.cy));
const cajaNivel = (n, r = [0, 0, P.ancho, P.largo]) => { const y = yNivel(n);
  return new THREE.Box3(new THREE.Vector3(r[0] - P.cx, y, r[1] - P.cy), new THREE.Vector3(r[2] - P.cx, y + Math.min(n.h, 3), r[3] - P.cy)); };

// Coloca la cámara en la dirección `dir` a la distancia justa para que la caja quepa en pantalla.
// En /3d los controles tapan una franja arriba y otra abajo (en pixeles): el modelo se centra en lo que queda libre
const franja = { arriba: 0, abajo: 0 };
function centrarLibre() {
  const w = lienzo.clientWidth, h = lienzo.clientHeight, corre = Math.round((franja.abajo - franja.arriba) / 2);
  if (corre) camara.setViewOffset(w, h, 0, corre, w, h);
}
function encuadrar(dir, caja, margen = 1.07, ms) {
  const obj = caja.getCenter(new THREE.Vector3());
  const f = new THREE.Vector3(...dir).normalize().negate();
  const der = new THREE.Vector3().crossVectors(f, ARRIBA).normalize(), arr = new THREE.Vector3().crossVectors(der, f);
  const h = lienzo.clientHeight, lleno = Math.tan(THREE.MathUtils.degToRad(camara.fov / 2)), th = lleno * camara.aspect, tv = lleno * (h - franja.arriba - franja.abajo) / h;
  let d = 0; const c = new THREE.Vector3();
  for (let i = 0; i < 8; i++) {
    c.set(i & 1 ? caja.max.x : caja.min.x, i & 2 ? caja.max.y : caja.min.y, i & 4 ? caja.max.z : caja.min.z).sub(obj);
    const z = c.dot(f);
    d = Math.max(d, Math.abs(c.dot(der)) / th * margen - z, Math.abs(c.dot(arr)) / tv * margen - z);
  }
  volar(obj.clone().addScaledVector(f, -d).toArray(), obj.toArray(), ms);
}
const DIR = { edificio: [0.62, 0.025, -0.76], amanecer: [0, 0.03, -1], atardecer: [0, 0.03, 1], lateral: [1, 0.03, 0], planta: [0, 1, 0.0012] };   // planta: AMANECER arriba, como en los planos
const VISTAS = {
  edificio: () => encuadrar(DIR.edificio, cajaEdificio(), estado.separar > 0 ? 1.07 : 1.22),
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
  // Guardado: el departamento con todos los muebles abiertos
  guardado: () => verGuardado(),
  // Rayos X: el edificio entero, de la cisterna a la azotea, con un solo tema a la vista
  agua: () => rayosX('agua'),
  luz: () => rayosX('luz'),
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

// ── Guardado ─────────────────────────────────────────────────────────────────
// Cada renglón de la ficha lleva a su mueble en el departamento A, visto de frente. Como los muebles llegan al techo,
// desde arriba solo se les ve la tapa: por eso cada vista corta lo que estorba entre la cámara y el mueble.
//   [zona de la planta, desde dónde se mira, corte en x, corte en y]  ·  corte: [coordenada de planta, true = se conserva lo de más allá]
const ZONAS_GUARDADO = {
  'Clósets de los vestidores': ['60 cm de fondo, con puertas. Doble tubo, cajones, zapatera y maletero', [
    [[0.65, 4.45, 2.29, 6.02], [0.62, 0.50, -0.78], [2.28], [4.46, true]],              // vestidor principal
    [[0.65, 6.12, 2.29, 7.69], [0.62, 0.50, 0.78], [2.28], [7.68]]]],                   // vestidor de la multiusos
  'Muros de tele: sala y recámaras': ['Cajones abajo, gabinetes arriba y torres a los lados', [
    [[4.50, 4.40, 6.60, 7.10], [1, 0.42, 0.10], [6.60]],
    [[2.60, 1.20, 4.39, 4.30], [-1, 0.42, 0.10], [2.60, true]],
    [[2.60, 7.80, 4.39, 10.90], [-1, 0.42, -0.10], [2.60, true]]]],
  'Despensa': ['Horno y microondas empotrados, entrepaños y cajones hondos', [[[4.50, 1.30, 6.10, 4.00], [1, 0.42, -0.12], [6.10]]]],
  'Cocina': ['Se suma el gabinete sobre el refrigerador', [[[5.60, 1.20, 8.30, 2.85], [0.12, 0.45, 1], null, [2.85]]]],
  'Lavandería': ['Gabinete sobre la torre, columna de limpieza y tubo para tender', [[[6.82, 8.14, 8.35, 9.14], [-1, 0.48, 0.22], [6.83, true]]]],
  'Burós, lavabos y gabinetes de baño': ['El espejo es un botiquín; sobre cada WC, un gabinete', [[[2.40, 4.45, 3.62, 5.92], [0.18, 0.48, -1], null, [4.46, true]]]],
  'Cajones bajo las camas': ['La base de la cama ya no es aire: son cinco cajones', [[[0.65, 1.20, 3.48, 4.30], [1, 0.50, 0.38], [3.48]]]],
  'Puentes sobre las camas': ['Gabinetes sobre la cabecera, de 2.25 m al techo', [[[0.65, 1.20, 3.48, 4.30], [1, 0.36, 0.20], [3.48]]]],
  'Clóset de entrada': ['Abrigos, zapatos y maletas; espejo de cuerpo entero en la puerta', [[[5.98, 9.34, 7.37, 10.94], [-1, 0.50, 0.18], [5.98, true]]]],
};
let guardadoEn = [null, 0];
// Al salir de las vistas de guardado se quitan sus cortes y se cierran los muebles
function salirGuardado() {
  if (!guardadoEn[0]) return;
  guardadoEn = [null, 0];
  const c = estado.cortes; c.x.on = c.z.on = c.x.inv = c.z.inv = false; estado.abrir = false;
  aplicar();
}
function verGuardado(zona = 'Clósets de los vestidores', otra = false) {
  salirRayos();
  const vistas = ZONAS_GUARDADO[zona][1], i = otra && guardadoEn[0] === zona ? (guardadoEn[1] + 1) % vistas.length : 0;   // otro clic en el mismo renglón: el siguiente mueble
  const [caja, dir, cx, cy] = vistas[i], c = estado.cortes;
  guardadoEn = [zona, i];
  estado.nivel = 'P6'; estado.solo = false; estado.separar = 0; estado.abrir = true; estado.capas.muebles = true;
  c.alto.on = false;
  c.x.on = !!cx; if (cx) { c.x.v = cx[0] - P.cx; c.x.inv = !!cx[1]; }
  c.z.on = !!cy; if (cy) { c.z.v = cy[0] - P.cy; c.z.inv = !!cy[1]; }
  aplicar();
  const marco = cajaNivel(porId.P6, caja), chico = lienzo.clientWidth < 700;
  if (chico) marco.min.y -= 3.4;                             // en teléfono la ficha tapa media pantalla: el mueble sube a la mitad de arriba
  encuadrar(dir, marco, chico ? 1.04 : 1.0);
  fichaGuardado(zona);
}
function fichaGuardado(zona) {
  const g = guardado('A'), el = $('#ficha'), n = v => v.toFixed(1);
  el.innerHTML = `<span class="sobre">Guardado · de piso a techo</span><h3>${n(g.veces)} veces más lugar para guardar.</h3><ul class="acustica zonas">`
    + g.filas.map(([k, v]) => `<li data-zona="${k}"${k === zona ? ' class="activa"' : ''}><i></i><span><b>${k}</b>${(ZONAS_GUARDADO[k] || [''])[0]}</span><em>${n(v)} m³</em></li>`).join('')
    + `</ul><p class="nota">Antes <b>${n(g.antes.m3)} m³</b>, ahora <b>${n(g.m3)} m³</b>, sin quitarle un metro al departamento: el techo está a ${g.techo.toFixed(2)} m y los muebles se quedaban en 2.00 o 2.40. `
    + `Para colgar hay <b>${n(g.tubo)} m</b> de tubo a 60 cm de fondo (antes ${n(g.antes.tuboUtil)} m sin estorbar las puertas), y <b>${g.cajones} cajones</b>.</p>`
    + `<p class="nota"><b>Herraje triple.</b> Tres bisagras o más por puerta (${HERRAJE.bisagras(2.2)} en las altas), tubos con tres soportes o más y correderas para 45 kg: si fallan dos, el mueble sigue trabajando.</p>`
    + `<div class="pareja"><button data-abrir>${estado.abrir ? 'Cerrar muebles' : 'Abrir muebles'}</button><button data-luz-mueble>${estado.luzMueble ? 'Apagar luz interior' : 'Prender luz interior'}</button></div>`;
  el.querySelectorAll('[data-zona]').forEach(li => li.addEventListener('click', () => verGuardado(li.dataset.zona, true)));
  el.querySelector('[data-abrir]').addEventListener('click', () => { estado.abrir = !estado.abrir; aplicar(); fichaGuardado(zona); });
  el.querySelector('[data-luz-mueble]').addEventListener('click', () => { estado.luzMueble = !estado.luzMueble; if (estado.luzMueble) estado.abrir = true; aplicar(); fichaGuardado(zona); });
  el.hidden = false; fichaNivel = null;
}

// Rayos X: lo que normalmente va escondido en muros, plafones y sótanos. Dos planos: el del agua y el de la electricidad.
function rayosX(modo) {
  salirRayos();
  estado.rayos = modo; estado.nivel = null; estado.solo = false; estado.separar = 0;
  for (const c of Object.values(estado.cortes)) c.on = false;
  aplicar();
  const caja = cajaEdificio(true);
  if (modo === 'luz') caja.min.x = PLANO_PATIO[0] - P.cx;                 // que entre el patio de transformadores
  encuadrar([modo === 'luz' ? -0.72 : 0.72, 0.16, -0.68], caja, lienzo.clientWidth < 700 ? 1.25 : 1.06);
  fichaRayos();
}
const PLANO_PATIO = [-11.6, -4.2, P.ancho + 0.6, P.largo + 0.9];           // planta baja con el patio y la acometida
const SISTEMAS = (modo = estado.rayos || 'agua') => {
  const m3 = v => Math.round(v) + ' m³';
  if (modo === 'luz') {
    const k = calculoLuz(), red = internet();
    return [
      ['eMedia', 'Media tensión', '13.2 kV', 'De la calle a dos transformadores de 500 kVA, por abajo'],
      ['eAlim', 'Alimentadores', '1,200 A', 'Un electroducto sube a los pisos · tablero por piso y por departamento'],
      ['eFza', 'Fuerza', '30 y 50 A', 'Parrilla, horno, secadora, clima, bombas y cargadores · cable 10 y 8'],
      ['eCont', 'Contactos', '20 A', 'Cable 12 · con falla a tierra en baños, cocina y terraza'],
      ['eLuz', 'Alumbrado', '10 A', 'Cable 14 · todo LED'],
      ['eTierra', 'Tierras y pararrayos', '6 puntas', 'Malla bajo el patio · dos bajadas tras la celosía'],
      ['eDatos', 'Internet', red.total.toLocaleString('es-MX') + ' Mb', `${INTERNET.antenas} antenas · fibra a cada departamento · ${red.repetidores} repetidores`],
    ];
  }
  const c = calculo();
  return [
    ['aguaFria', 'Agua fría', m3(c.total), `Cisterna para ${c.dias.toFixed(0)} días · sube directo, nunca pasa por la azotea`],
    ['aguaCaliente', 'Agua caliente', AGUA.entrega + ' °C', `Se guarda a ${AGUA.guarda} °C · el retorno la tiene lista: sale en ${Math.round(c.espera)} segundos`, 'retorno'],
    ['drenaje', 'Drenaje', 'Ø 110', 'Bajantes rectas · sale a la calle por gravedad'],
    ['ventila', 'Ventilación', 'Ø 50', 'Cada bajante respira: sin olores'],
    ['pluvial', 'Lluvia', '× 4', 'Dentro de las pilastras de la fachada'],
    ['incendio', 'Contra incendio', m3(c.reserva), 'Reserva y bomba propias · gabinete por nivel'],
    ['riego', 'Riego', '× ' + riego().cortinas, 'El goteo de los climas y el agua de las albercas riegan las Julietas'],
  ];
};
const botonesPlano = () => {
  const nv = estado.nivel ? porId[estado.nivel] : null;
  return `<div class="pareja"><button data-plano="piso">Descargar plano${nv ? '' : ' · piso 6'}</button>`
    + (!nv || nv.tipo === 'depto' ? `<button data-plano="depto">Plano de un depto</button>` : '') + `</div>`
    + (estado.rayos === 'luz' ? `<a class="boton" href="/cuadros.html" target="_blank" rel="noopener">Tableros, pastillas y calibres</a>` : '');
};
function fichaRayos() {
  const el = $('#ficha'), luz = estado.rayos === 'luz';
  el.innerHTML = `<span class="sobre">${luz ? 'Electricidad e internet' : 'Agua'} · rayos X</span><h3>${luz ? 'Cada cable, por donde va.' : 'Todo baja derecho y se arregla desde afuera.'}</h3><ul class="acustica sistemas">`
    + SISTEMAS().map(([k, n, v, t, k2]) => `<li data-sis="${k}${k2 ? ' ' + k2 : ''}" class="${mats[k].visible ? '' : 'apagado'}"><i style="background:#${mats[k].color.getHexString()}"></i><span><b>${n}</b>${t}</span><em>${v}</em></li>`).join('')
    + `</ul><p class="nota">Toca un sistema para apagarlo. Elige un nivel para verlo en planta.</p>${botonesPlano()}<button data-salir class="suave">Volver al edificio</button>`;
  el.hidden = false; fichaNivel = null;
}
function salirRayos() {
  if (!estado.rayos) return false;
  for (const modo of ['agua', 'luz']) for (const [k, , , , k2] of SISTEMAS(modo)) { mats[k].visible = true; if (k2) mats[k2].visible = true; }
  estado.rayos = false;
  return true;
}

// Cuartos de máquinas: dónde vive cada cosa. [nivel, zona de la planta, desde dónde se mira, plano de rayos X]
const MAQUINAS = {
  bombas: ['CT', [0.5, 10.9, 16.4, 24.6], [0.22, 1, -0.5]],
  electrico: ['L', [-11.2, 7.4, 5.4, 17.6], [-0.28, 1, -0.5]],
  ducto: ['P6', [1.4, 11.3, 6.4, 13.9], [0.1, 1, 0.5], 'luz'],
  site: ['RT', [0.6, 10.4, 8.6, 14.2], [-0.12, 1, -0.5]],
  azotea: ['CU', [0.3, 6.6, 16.6, 18.2], [0.18, 1, -0.55]],
};
function verMaquinas(k) {
  const [id, r, dir, rayos = false] = MAQUINAS[k];
  salirRayos();
  estado.rayos = rayos; estado.nivel = id; estado.solo = !!rayos; estado.separar = 0;
  for (const c of Object.values(estado.cortes)) c.on = false;
  aplicar();
  encuadrar(dir, cajaNivel(porId[id], r), lienzo.clientWidth < 700 ? 1.0 : 1.08);
  const a = calculo(), e = calculoLuz(), red = internet(), pct = v => Math.round(v * 100) + ' %', kVA = v => Math.round(v / 1000) + ' kVA';
  const T = {
    bombas: ['Nivel C · bajo el último sótano', 'El cuarto de bombas.', [
      ['Cisterna', `${Math.round(a.total)} m³`, `Tres celdas: dos de consumo (${a.dias.toFixed(0)} días) y la de incendio`],
      ['Equipo de presión', `${AGUA.bombas} × ${AGUA.hp} HP`, `Dos trabajan y una descansa · ${a.gasto.toFixed(0)} litros por segundo a ${a.bombeo.toFixed(1)} kg/cm²`],
      ['Filtro y suavizador', 'Entrada', 'El agua se trata antes de guardarse'],
      ['Bomba contra incendio', '30 HP', 'Con su propia reserva y su propio alimentador'],
      ['Cárcamo', '2 bombas', 'Sube a la calle el agua de los sótanos'],
      ['Tablero de bombas', '125 A', 'En cuarto aparte, seco, junto a la escalera'],
    ]],
    electrico: ['Planta baja · costado poniente', 'La luz entra por aquí.', [
      ['Acometida', '13.2 kV', 'Una sola para todo el edificio, medida en la barda'],
      ['Transformador T1', '500 kVA', `Departamentos · trabaja al ${pct(e.usoT1)}`],
      ['Transformador T2', '500 kVA', `Servicios comunes · trabaja al ${pct(e.usoT2)}`],
      ['Cuarto eléctrico', '2 × 1,600 A', 'Dos tableros generales, a 5 m de los transformadores'],
      ['Baterías', `${BATERIAS.instalados} de ${BATERIAS.gabinetes}`, `${BATERIAS.instalados * BATERIAS.kW} kW: ${autonomia().toFixed(0)} horas de elevador, agua, luz común e internet`],
      ['Sin baterías', 'Funciona', 'Entran por una sola pastilla: el edificio trabaja igual sin ellas'],
    ]],
    ducto: ['Cada piso · junto a las bicis', 'El ducto del piso.', [
      ['Electroducto', '1,200 A', 'Barras de cobre: cada piso se enchufa, sin empalmes'],
      ['Tablero de piso', '225 A', `Cuatro pastillas de 70 A · demanda del piso ${kVA(e.piso)}`],
      ['Medidores', '× 4', 'Uno por departamento, de luz y de agua, se leen a distancia'],
      ['Centro de carga', '30 espacios', 'En el lobby privado de cada departamento · 17 circuitos'],
      ['Fibra', '2 hilos', 'Directa del site a cada departamento, en su propio ducto'],
      ['Agua', 'Aparte', 'Sube por el ducto de al lado, con un muro de por medio'],
    ]],
    site: ['Rooftop · primera bodega', 'El site de red.', [
      ['Antenas', `× ${INTERNET.antenas}`, `En la azotea · ${red.total.toLocaleString('es-MX')} Mb entre todas`],
      ['Balanceador', '1', 'Reparte la carga: si una antena falla, nadie lo nota'],
      ['Fibra', `${red.fibras} hilos`, 'Dos por departamento, sin equipos encendidos en el camino'],
      ['Repetidores', `× ${red.repetidores}`, 'Dos por departamento, cableados; más los de áreas comunes'],
      ['Respaldo', 'Baterías', 'El site va en el tablero que respaldan las baterías'],
    ]],
    azotea: ['Azotea técnica · +52.96 m', 'Agua caliente e internet.', [
      ['Bombas de calor', `× ${AGUA.bombasCalor}`, `Tres trabajan ${a.horasCalor.toFixed(0)} horas al día y una descansa`],
      ['Tanques', `${AGUA.tanques} × ${AGUA.tanque.toLocaleString('es-MX')} L`, `Guardan a ${AGUA.guarda} °C: ahí no vive ninguna bacteria`],
      ['Mezcladora', AGUA.entrega + ' °C', 'A esa temperatura llega a la llave: caliente, sin quemar'],
      ['Recirculación', '2 bombas', `El agua caliente da vueltas: sale en ${Math.round(a.espera)} segundos`],
      ['Calor de las albercas', `× ${CALOR.equipos}`, `Una por alberca, con su termostato: de ${CALOR.min} a ${CALOR.max} °C. Sin gas; sube ${aguaAlberca().templado.toFixed(1)} °C por hora`],
      ['Antenas', `× ${INTERNET.antenas}`, 'Sobre bases lastradas: la losa no se perfora'],
      ['Pararrayos', '6 puntas', 'Anillo en el borde y dos bajadas a tierra'],
    ]],
  }[k];
  const el = $('#ficha');
  el.innerHTML = `<span class="sobre">${T[0]}</span><h3>${T[1]}</h3><ul class="acustica">`
    + T[2].map(([n, v, t]) => `<li><i style="background:var(--oro)"></i><span><b>${n}</b>${t}</span><em>${v}</em></li>`).join('') + `</ul>`;
  el.hidden = false; fichaNivel = null;
}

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

// ── Miradas ──────────────────────────────────────────────────────────────────
// Un ángulo con su propio link (#sala, #corona…): te para en ese punto, a esa hora. Ver datos/miradas.js
const LENTE = camara.fov, TOPE_POLAR = control.maxPolarAngle, PROPORCION = 1.6;
let miradaEn = null;
// En pantallas angostas el lente se abre, para no perder los lados de la toma
function lenteMirada() {
  const t = Math.tan(THREE.MathUtils.degToRad(miradaEn.fov / 2)), abre = Math.max(1, 0.62 * PROPORCION / camara.aspect);
  camara.fov = Math.min(Math.max(miradaEn.fov, 84), THREE.MathUtils.radToDeg(2 * Math.atan(t * abre)));
}
function verMirada(k) {
  const m = MIRADAS[k]; if (!m) return false;
  salirRayos(); salirGuardado(); ficha(null);
  miradaEn = m; reloj = null; vuelo = null;
  Object.assign(estado, { nivel: m.nivel || null, adentro: m.adentro || null, solo: false, separar: 0, abrir: !!m.abrir, hora: m.hora }); estado.capas.personas = !!m.personas;
  for (const [e, c] of Object.entries(estado.cortes)) { const v = m.cortes && m.cortes[e]; c.on = !!v; c.inv = !!(v && v[1]); if (v) c.v = v[0] - (e === 'x' ? P.cx : e === 'z' ? P.cy : 0); }
  document.body.classList.add('mirada');
  ponerSol(); aplicar();
  const punto = ([id, x, y, z]) => new THREE.Vector3(x - P.cx, (id ? porId[id].y0 : E.terreno) + z, y - P.cy);
  control.maxPolarAngle = Math.PI * 0.75;                    // parado en la calle también se mira hacia arriba
  camara.position.copy(punto(m.de)); control.target.copy(punto(m.a));
  if (!m.cerca) { const v = camara.position.clone().sub(control.target), d = v.length(); if (d < 2.5) camara.position.copy(control.target).addScaledVector(v, 2.5 / d); }
  lenteMirada(); camara.updateProjectionMatrix(); control.update();
  detallarCerca(true);
  return true;
}
// Al elegir cualquier otra vista se regresa al lente normal, sin cortes, y el link deja de apuntar a la mirada
function salirMirada() {
  if (!miradaEn) return;
  miradaEn = null; estado.adentro = null; estado.abrir = false; estado.capas.personas = false;
  for (const c of Object.values(estado.cortes)) c.on = c.inv = false;
  document.body.classList.remove('mirada');
  camara.fov = LENTE; camara.updateProjectionMatrix(); control.maxPolarAngle = TOPE_POLAR;
  history.replaceState(null, '', location.pathname + location.search);
  aplicar();
}
if ($('#iteracion')) $('#iteracion').textContent = ` · Iteración ${E.iteracion}`;
const miradaDelLink = () => verMirada(decodeURIComponent(location.hash.slice(1)));
addEventListener('hashchange', miradaDelLink);

function verNivel(id) {
  estado.nivel = estado.nivel === id ? null : id;
  if (estado.rayos) {                              // en rayos X un nivel se ve solo y en planta: es el plano
    estado.solo = !!estado.nivel;
    if (!estado.nivel) return rayosX(estado.rayos);
    aplicar(); fichaRayos();
    return encuadrar([0.02, 1, 0.16], cajaNivel(porId[id], id === 'L' && estado.rayos === 'luz' ? PLANO_PATIO : undefined), 1.04);
  }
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
        if ((x2 - x1) * (y2 - y1) < 1.6 || (PUBLICO && act.tipo === 'depto' && c.unidad !== (estado.unidad || 'A'))) continue;       // para todos, solo un departamento: el A, o el que se está viendo (/3d#3D-plano)
        etiqueta(c.nombre, 'cuarto', new THREE.Vector3((x1 + x2) / 2 - P.cx, y, (y1 + y2) / 2 - P.cy), { tam: Math.max(x2 - x1, y2 - y1) });
      }
      if (!PUBLICO && (act.tipo === 'depto' || act.tipo === 'rooftop')) for (const [u, x, z] of [['A', -4.2, -13.6], ['B', 4.2, -13.6], ['C', -4.2, 13.6], ['D', 4.2, 13.6]])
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
    const piso = PISO[cuarto.piso];
    if (piso) {                                                // de qué es el piso y, en un departamento o un pasillo, cuántas piezas van enteras
      const d = piso.pieza && (cuarto.cenefa || (cuarto.unidad && nv.tipo === 'depto')) ? despiece(cuarto.r, piso.pieza) : null;
      h += `<p class="nota"><b>Piso.</b> ${piso.nombre}${d ? `: ${d.enteras} piezas enteras${cuarto.cenefa ? ' y una cenefa al borde' : d.cortadas ? ` y ${d.cortadas} con corte` : ', sin un solo corte'}` : ''}.</p>`;
    }
  } else if (nv.nota) h += `<p class="nota">${nv.nota}</p>`;
  if (nv.etiqueta && estado.nivel !== nv.id) h += `<button data-ver="${nv.id}">Ver este nivel</button>`;
  el.innerHTML = h; el.hidden = false;
}
$('#ficha').addEventListener('click', e => {
  const id = e.target.dataset?.ver, sis = e.target.closest('[data-sis]');
  if (id) { verNivel(id); $('#ficha').hidden = true; }
  else if (sis) { const ks = sis.dataset.sis.split(' '), ver = !mats[ks[0]].visible; for (const k of ks) mats[k].visible = ver; sis.classList.toggle('apagado', !ver); pedir(); }
  else if (e.target.dataset?.plano) descargarPlano(e.target.dataset.plano, e.target);
  else if ('salir' in (e.target.dataset || {})) { salirRayos(); estado.nivel = null; estado.solo = false; aplicar(); ficha(null); VISTAS.edificio(); }
});

// ── Plano descargable ────────────────────────────────────────────────────────
// Un nivel visto a plomo, sin perspectiva y a escala, con un solo tema resaltado. Sale del mismo modelo: no se dibuja aparte.
const MARCAS_AGUA = {
  depto: [[4.5, 13.25, 'Ducto de agua'], [4.95, 12.45, 'Medidores'], [7.2, 9.3, 'Colector A'], [9.65, 9.3, 'Colector B'], [7.2, 15.4, 'Colector C'], [9.65, 15.4, 'Colector D']],
  cisterna: [[5.5, 16.4, 'Equipo de presión'], [3.85, 20.9, 'Celda 1'], [9.9, 20.9, 'Celda 2'], [14.45, 20.9, 'Reserva de incendio'], [1.4, 16.0, 'Suavizador'], [1.85, 12.9, 'Cárcamo'], [14.5, 16.25, 'Bomba de incendio']],
  cubierta: [[4.35, 15.3, 'Tanques a 60 °C'], [5.0, 9.2, 'Bombas de calor'], [7.65, 12.75, 'Riego']],
};
const papel = new THREE.MeshBasicMaterial({ color: '#FFFFFF', clippingPlanes: planos, toneMapped: false });
// Sobre papel blanco los colores se oscurecen un poco para que se lean impresos
const TINTA = { eMedia: '#B000D8', eAlim: '#9A6A00', eFza: '#E0153C', eCont: '#F07A1A', eLuz: '#D2AE00', eTierra: '#00A152', eDatos: '#1E88E5',
  aguaFria: '#1F78D1', aguaCaliente: '#E8501A', retorno: '#F0A030', drenaje: '#7A5238', ventila: '#8FA0AD', pluvial: '#1E9E6C', incendio: '#C2182B', riego: '#8A45E0' };
const tintas = new Map(Object.entries(TINTA).map(([k, c]) => [mats[k], new THREE.MeshBasicMaterial({ color: c, toneMapped: false })]));
function armarPlano(id = estado.nivel || 'P6', modo = estado.rayos || 'luz', zona = 'piso') {
  const nv = porId[id], g = nv.grupo, y0 = g.position.y, hora = estado.hora;
  const r = zona === 'depto' ? [0.2, -0.25, 8.52, 11.35] : id === 'L' && modo === 'luz' ? PLANO_PATIO : [-0.6, -0.9, P.ancho + 0.6, P.largo + 0.9];
  const ancho = r[2] - r[0], largo = r[3] - r[1], chico = matchMedia('(pointer: coarse)').matches;      // en el celular la hoja es más ligera
  const e = Math.min(150, Math.floor(Math.min((chico ? 1600 : 2300) / ancho, (chico ? 2100 : 2900) / largo)));
  const W = Math.round(ancho * e), H = Math.round(largo * e), u = Math.max(1, W / 1300);                 // u: los rótulos crecen con la hoja
  const M = { l: Math.round(50 * u), t: Math.round(170 * u), r: Math.round(50 * u), b: Math.round(250 * u) };
  const cam = new THREE.OrthographicCamera(-ancho / 2, ancho / 2, largo / 2, -largo / 2, 1, 400);
  cam.position.set((r[0] + r[2]) / 2 - P.cx, y0 + 80, (r[1] + r[3]) / 2 - P.cy); cam.up.set(0, 0, -1); cam.lookAt(cam.position.x, y0, cam.position.z);   // AMANECER arriba, como en los planos

  // Se guarda cómo estaba todo, para dejarlo igual
  const antes = { grupos: niveles.map(n => n.grupo.visible), hijos: g.children.map(o => [o.visible, o.material]), cortes: planos.map(pl => pl.constant), terreno: terreno.visible, cotas: cotas.visible, marca: marca.visible, pr: renderer.getPixelRatio() };
  estado.hora = 12; ponerSol();
  for (const n of niveles) n.grupo.visible = n === nv;
  terreno.visible = boveda.malla.visible = cotas.visible = marca.visible = false;
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);

  // 1 · La arquitectura, cortada a 1.20 m del piso: los muros salen llenos y las puertas, abiertas
  planos[0].constant = y0 + 1.20; planos[1].constant = planos[2].constant = LEJOS;
  for (const o of g.children) {
    const capa = o.userData.capa, cuerpo = capa === 'estructura' || capa === 'pisos';
    o.visible = cuerpo; if (cuerpo && !o.userData.tapa) o.material = papel;
  }
  renderer.render(escena, cam);
  // 2 · Encima, sin cortar, el tema del plano: tubos o cables, con sus equipos
  planos[0].constant = LEJOS;
  for (const o of g.children) {
    const capa = o.userData.capa;
    o.visible = !o.userData.tapa && (capa === 'equipos' || (modo === 'agua' ? capa === 'instalaciones' || capa === 'agua' : capa === 'cables'));
    if (o.visible && tintas.has(o.userData.mat)) o.material = tintas.get(o.userData.mat);
  }
  renderer.autoClear = false; renderer.clearDepth(); renderer.render(escena, cam); renderer.autoClear = true;

  const lz = document.createElement('canvas'); lz.width = W + M.l + M.r; lz.height = H + M.t + M.b;
  const c = lz.getContext('2d');
  c.fillStyle = '#FFFFFF'; c.fillRect(0, 0, lz.width, lz.height);
  c.drawImage(renderer.domElement, M.l, M.t);
  // Todo vuelve a como estaba
  niveles.forEach((n, i) => { n.grupo.visible = antes.grupos[i]; });
  g.children.forEach((o, i) => { [o.visible, o.material] = antes.hijos[i]; });
  planos.forEach((pl, i) => { pl.constant = antes.cortes[i]; });
  terreno.visible = antes.terreno; cotas.visible = antes.cotas; marca.visible = antes.marca; boveda.malla.visible = true;
  renderer.setPixelRatio(antes.pr); estado.hora = hora; ponerSol(); medir();

  // Rótulos: cuartos, equipos, rumbo, escala y leyenda. Se dibujan en una hoja de 1 300 de ancho y se escalan con ella.
  c.scale(u, u);
  const LW = lz.width / u, LH = lz.height / u, eu = e / u, Wu = W / u, Hu = H / u, ML = 50, MT = 170, luz = modo === 'luz';
  const X = x => ML + (x - r[0]) * eu, Y = y => MT + (y - r[1]) * eu, dentro = (x, y) => x > r[0] && x < r[2] && y > r[1] && y < r[3];
  const txt = (t, x, y, tam, color = '#111', peso = 500, al = 'center', fam = 'Inter') => { c.font = `${peso} ${tam}px '${fam}', sans-serif`; c.fillStyle = color; c.textAlign = al; c.textBaseline = 'middle'; c.fillText(t, x, y); };
  c.strokeStyle = '#111'; c.lineWidth = 1.5; c.strokeRect(ML - 12, MT - 12, Wu + 24, Hu + 24);
  for (const q of cuartosDe(nv)) {
    const [x1, y1, x2, y2] = q.r, cx = (x1 + x2) / 2, cy = (y1 + y2) / 2, tam = Math.max(8.5, Math.min(14, eu * 0.2));
    if ((x2 - x1) * (y2 - y1) < 2.2 || !dentro(cx, cy)) continue;
    c.font = `600 ${tam}px 'Inter', sans-serif`;
    if (c.measureText(q.nombre.toUpperCase()).width > (x2 - x1) * eu * 0.98) continue;
    txt(q.nombre.toUpperCase(), X(cx), Y(cy) + tam * 1.5, tam, 'rgba(20,24,30,.6)', 600);
  }
  if (zona !== 'depto' && (nv.tipo === 'depto' || nv.tipo === 'rooftop')) for (const [n, x, y] of [['A', 4.2, -0.5], ['B', 12.65, -0.5], ['C', 4.2, P.largo + 0.5], ['D', 12.65, P.largo + 0.5]])
    txt((nv.tipo === 'depto' ? 'DEPTO ' : 'TERRAZA ') + n, X(x), Y(y), 13, '#B8973A', 700);
  // Símbolos: cada salida del departamento, con el número de su circuito
  const k = Math.max(0.5, Math.min(1, eu / 115));
  const simbolo = (px, py, t, n) => {
    const a = 6 * k; c.lineWidth = 1.5 * k; c.strokeStyle = '#fff';
    c.beginPath();
    if (t === 'f') { c.fillStyle = TINTA.eFza; c.rect(px - a, py - a, 2 * a, 2 * a); }
    else if (t === 'a') { c.fillStyle = '#111'; c.moveTo(px, py - a * 1.2); c.lineTo(px + a * 1.1, py + a * 0.8); c.lineTo(px - a * 1.1, py + a * 0.8); c.closePath(); }
    else if (t === 'd') { c.fillStyle = TINTA.eDatos; c.moveTo(px, py - a * 1.25); c.lineTo(px + a * 1.25, py); c.lineTo(px, py + a * 1.25); c.lineTo(px - a * 1.25, py); c.closePath(); }
    else { c.fillStyle = t === 'l' ? '#fff' : t === 'w' ? TINTA.eDatos : t === 'g' ? '#B93A0A' : TINTA.eCont; c.arc(px, py, t === 'w' ? a * 1.6 : a, 0, 7); if (t === 'l') c.strokeStyle = TINTA.eLuz; }
    c.fill(); c.stroke();
    if (t === 'w') txt('wifi', px, py + 0.5, 7.5 * k + 1, '#fff', 700);
    if (n && eu >= 90 && t !== 'l' && t !== 'a') txt(n, px + a + 7, py - a - 3, 10, '#333', 700);
  };
  if (luz && nv.tipo === 'depto') for (const q of CUADRANTES) {
    const en = ([x, y]) => { const m = q.f([x, y, x, y]); return [m[0], m[1]]; };
    for (const ci of CIRCUITOS) for (const pt of ci.puntos) { const [x, y] = en(pt); if (dentro(x, y)) simbolo(X(x), Y(y), pt[3], ci.n); }
    for (const pt of DATOS_DEPTO) { const [x, y] = en(pt); if (dentro(x, y)) simbolo(X(x), Y(y), pt[3]); }
  }
  for (const [x, y, t] of (luz ? MARCAS : MARCAS_AGUA)[nv.tipo] || []) {
    if (!dentro(x, y)) continue;
    const tam = Math.max(9.5, Math.min(14, eu * 0.22)); c.font = `600 ${tam}px 'Inter', sans-serif`;
    const w = c.measureText(t).width + 12, h = tam + 9;
    c.fillStyle = 'rgba(255,255,255,.94)'; c.strokeStyle = '#B8973A'; c.lineWidth = 1.2;
    c.beginPath(); c.roundRect(X(x) - w / 2, Y(y) - h / 2, w, h, 4); c.fill(); c.stroke();
    txt(t, X(x), Y(y) + 0.5, tam, '#111', 600);
  }
  // Encabezado
  txt('Departamento Ideal', ML - 12, 48, 40, '#111', 700, 'left', 'Playfair Display');
  txt('SL01 · EL MOLDE', ML - 10, 88, 12, '#B8973A', 700, 'left');
  txt(luz ? 'Electricidad e internet' : 'Agua, drenaje y contra incendio', LW - 38, 44, 25, '#111', 600, 'right');
  txt(`${nv.nombre}${zona === 'depto' ? ' · Departamento A (B, C y D son su espejo)' : ''} · cota ${(nv.y0 >= 0 ? '+' : '') + nv.y0.toFixed(2)} m`, LW - 38, 80, 14, '#555', 500, 'right');
  txt('AMANECER · CALLE', LW / 2, MT - 34, 12, '#111', 700);
  txt('ATARDECER', LW / 2, MT + Hu + 34, 12, '#111', 700);
  // Leyenda
  const filas = SISTEMAS(modo), yl = MT + Hu + 70, col = (LW - 100 - 290) / 3;
  filas.forEach(([m, n, v], i) => {
    const x = ML - 12 + (i % 3) * col, y = yl + Math.floor(i / 3) * 30;
    c.fillStyle = TINTA[m] || '#' + mats[m].color.getHexString(); c.fillRect(x, y - 4, 32, 8);
    txt(n, x + 42, y, 14, '#111', 600, 'left'); c.font = "600 14px 'Inter', sans-serif"; const w = c.measureText(n).width;
    txt(v, x + 50 + w, y, 12, '#777', 500, 'left');
  });
  if (luz && nv.tipo === 'depto') {
    let x = ML - 12; const ys = yl + 102;
    for (const [t, n] of [['c', 'Contacto'], ['g', 'Con falla a tierra'], ['f', 'Toma a 220 V'], ['a', 'Apagador'], ['l', 'Luz'], ['d', 'Toma de red'], ['w', 'Repetidor']]) {
      simbolo(x + 9, ys, t); txt(n, x + 24, ys, 12, '#333', 500, 'left'); c.font = "500 12px 'Inter', sans-serif"; x += 24 + c.measureText(n).width + 22;
    }
    if (eu >= 90) txt('El número junto a cada salida es su circuito en el centro de carga.', x + 4, ys, 12, '#777', 500, 'left');
  }
  // Escala gráfica
  const m = eu >= 90 ? 2 : 5, xe = LW - 38 - m * eu, ye = yl + 6;
  c.fillStyle = '#111'; c.fillRect(xe, ye, m * eu, 5); c.fillStyle = '#fff'; c.fillRect(xe + eu, ye + 1, eu, 3);
  txt('0', xe, ye - 11, 11, '#111', 600); txt('1', xe + eu, ye - 11, 11, '#111', 600); txt(m + ' m', xe + m * eu, ye - 11, 11, '#111', 600);
  txt('Escala gráfica · cotas en metros', LW - 38, ye + 22, 11, '#777', 500, 'right');
  txt(luz ? 'Prediseño. Antes de construir lo firman un ingeniero electricista y una unidad de verificación (NOM-001-SEDE), y la acometida se acuerda con CFE.'
    : 'Prediseño. Antes de construir lo revisa un ingeniero hidrosanitario; el contra incendio, con Protección Civil.', ML - 12, LH - 50, 12, '#555', 500, 'left');
  txt(`departamento.capitaltorreon.com · ${new Date().toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' })}`, ML - 12, LH - 26, 12, '#999', 500, 'left');
  return { lienzo: lz, nombre: `SL01-${luz ? 'electricidad' : 'agua'}-${id}${zona === 'depto' ? '-departamento' : ''}.png` };
}
async function descargarPlano(zona, boton) {
  const t = boton?.textContent;
  if (boton) { boton.textContent = 'Dibujando…'; boton.disabled = true; }
  await document.fonts.ready; await new Promise(r => setTimeout(r, 30));
  try {
    const { lienzo: lz, nombre } = armarPlano(undefined, undefined, zona);
    const blob = await new Promise(r => lz.toBlob(r, 'image/png'));
    // En el celular se abre la hoja de compartir (guardar en Fotos, mandar por WhatsApp); en la computadora se descarga
    const archivo = new File([blob], nombre, { type: 'image/png' });
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [archivo] })) {
      try { await navigator.share({ files: [archivo], title: 'Departamento Ideal · plano' }); return; }
      catch (err) { if (err.name === 'AbortError') return; }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 20000);
  } finally { if (boton) { boton.textContent = t; boton.disabled = false; } }
}

// ── Panel ────────────────────────────────────────────────────────────────────
const lista = $('#niveles');
if (lista) for (const n of [...niveles].reverse()) {
  if (!n.etiqueta) continue;
  const b = document.createElement('button');
  b.dataset.nivel = n.id; b.className = 'fila ' + n.tipo;
  b.innerHTML = `<span class="num">${n.etiqueta}</span><span class="txt"><b>${n.nombre}</b><i>${n.nota || ''}</i></span>`;
  b.addEventListener('click', () => { salirMirada(); salirGuardado(); verNivel(n.id); });
  lista.append(b);
}
document.querySelectorAll('[data-vista]').forEach(b => b.addEventListener('click', () => {
  const v = b.dataset.vista, esRayos = v === 'agua' || v === 'luz', salio = !esRayos && salirRayos();
  salirMirada();
  if (v !== 'guardado') salirGuardado();
  if (v === 'edificio') { estado.nivel = null; estado.solo = false; estado.abrir = false; for (const c of Object.values(estado.cortes)) c.on = false; estado.separar = 0; aplicar(); }
  else if (salio) { estado.solo = false; aplicar(); }
  if (v !== 'acustica' && v !== 'guardado' && !esRayos) ficha(null);
  VISTAS[b.dataset.vista]();
}));
document.querySelectorAll('[data-maquina]').forEach(b => b.addEventListener('click', () => { salirMirada(); salirGuardado(); verMaquinas(b.dataset.maquina); }));
document.querySelectorAll('[data-capa]').forEach(c => c.addEventListener('change', () => { estado.capas[c.dataset.capa] = c.checked; aplicar(); }));
al('#abrir-muebles', 'change', e => { estado.abrir = e.target.checked; if (estado.abrir && !estado.nivel) return VISTAS.guardado(); aplicar(); });
al('#luz-mueble', 'change', e => { estado.luzMueble = e.target.checked; aplicar(); });
document.querySelectorAll('[data-corte]').forEach(c => {
  const k = c.dataset.corte, r = $(`[data-corte-v="${k}"]`);
  c.addEventListener('change', () => { estado.cortes[k].on = c.checked; estado.cortes[k].inv = false; aplicar(); });
  r.addEventListener('input', () => { estado.cortes[k].v = +r.value; estado.cortes[k].on = true; estado.cortes[k].inv = false; aplicar(); });
});
al('#solo', 'change', e => { estado.solo = e.target.checked; aplicar(); });
al('#separar', 'input', e => { estado.separar = +e.target.value; aplicar(); });
al('#separar', 'change', () => { if (!estado.nivel) { const d = camara.position.clone().sub(control.target).normalize(); if (estado.separar > 0) d.y = Math.max(d.y, 0.42); encuadrar(d.toArray(), cajaEdificio()); } });
al('#hora', 'input', e => { estado.hora = +e.target.value; ponerSol(); pintarPanel(); });
// Momentos del día: la hora cambia suave, para ver cómo se van encendiendo las luces
let reloj = null;
document.querySelectorAll('[data-hora]').forEach(b => b.addEventListener('click', () => { reloj = { h0: estado.hora, h1: +b.dataset.hora, t0: performance.now(), ms: 1600 }; pedir(); }));
al('#abrir', 'click', () => document.body.classList.toggle('panel-abierto'));
// En teléfono el panel es un cajón: se cierra al elegir vista o nivel, o al tocar el modelo
const cerrarCajon = () => document.body.classList.remove('panel-abierto');
renderer.domElement.addEventListener('pointerdown', cerrarCajon);
document.querySelectorAll('[data-vista], [data-maquina], #niveles .fila').forEach(b => b.addEventListener('click', cerrarCajon));

function pintarPanel() {
  document.querySelectorAll('[data-hora]').forEach(b => { const si = Math.abs(+b.dataset.hora - estado.hora) < 0.3; b.classList.toggle('activo', si); b.setAttribute('aria-pressed', si); });
  if (!lista) return;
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
  $('#abrir-muebles').checked = estado.abrir; $('#luz-mueble').checked = estado.luzMueble; $('#luz-mueble').disabled = !estado.abrir;
  $('[data-capa="muebles"]').checked = estado.capas.muebles; $('[data-capa="personas"]').checked = estado.capas.personas;
  $('#separar').value = estado.separar; $('#separar-t').textContent = estado.separar ? estado.separar.toFixed(1) + ' m' : '—';
  const hh = Math.floor(estado.hora), mm = Math.round((estado.hora - hh) * 60);
  $('#hora-t').textContent = (hh % 24) + ':' + String(mm).padStart(2, '0');
  $('#hora').value = estado.hora;
}
if (lista) { $('[data-corte-v="alto"]').min = FONDO - 0.5; $('[data-corte-v="alto"]').max = ALTO + 1; }

// ── Ciclo ────────────────────────────────────────────────────────────────────
function medir() {
  const w = lienzo.clientWidth, h = lienzo.clientHeight;
  renderer.setSize(w, h, false);
  renderer.domElement.style.width = w + 'px'; renderer.domElement.style.height = h + 'px';
  camara.aspect = w / h; if (miradaEn) lenteMirada(); centrarLibre(); camara.updateProjectionMatrix();
  pedir();
}
new ResizeObserver(medir).observe(lienzo);
control.addEventListener('change', () => pedir());
control.addEventListener('start', () => { vuelo = null; document.body.classList.add('usado'); });

// ── Gafas ────────────────────────────────────────────────────────────────────
let gafas = null;
hayGafas().then((si) => {
  if (!si) return; const b = $('#gafas'); b.hidden = false;
  b.addEventListener('click', async () => {
    gafas ??= crearGafas({ renderer, escena, camara,
      pisoDe: (p) => { const n = niveles.filter((x) => yNivel(x) <= p.y).at(-1), dentro = Math.abs(p.x) < P.cx + 0.3 && Math.abs(p.z) < P.cy + 0.3; gafasEn = dentro && n ? n.id : null; return dentro && n ? yNivel(n) : E.terreno; },
      alEntrar: () => { if (vuelo) vuelo = null; estado.gafas = gafasEn; aplicar(); detallarCerca(true); }, alSalir: () => { estado.gafas = null; aplicar(); medir(); } });
    try { await gafas.entrar(); } catch { b.textContent = 'No se pudo abrir en las gafas'; }
  });
});
let gafasEn = null;

// Arma el edificio desde la banqueta. Regresa una promesa que se cumple cuando cae el último piso
function armar({ paso = 0.2, cae = 0.75, alto = 16 } = {}) {
  if (QUIETO) return Promise.resolve();
  return new Promise((listo) => { const ahora = performance.now(); arma = { t0: ahora, t: 0, sombra: ahora, paso, cae, alto, fin: paso * (niveles.length - iLobby) + cae, listo }; visibles(); pedir(true); });
}
// Separa o junta los pisos, con calma
let abre = null;
function separarPisos(b) { if (QUIETO) { estado.separar = b; aplicar(); return; } abre = { a: estado.separar, b, t0: performance.now(), ms: 1100 }; pedir(); }

const reflejar = crearEspejos(renderer, escena, mats, planos, telefono);
function ciclo(t) {
  if (renderer.xr.isPresenting) {
    if (mueveAgua) AGUA_U.uT.value += 0.012;
    gafas.paso(t); if (sucio) { sucio = false; detallarCerca(); } if (sombras) { renderer.shadowMap.needsUpdate = true; sombras = false; }
    boveda.malla.position.copy(ojo()); renderer.render(escena, camara); return;
  }
  if (vuelo) {
    const k = Math.min(1, (t - vuelo.t0) / vuelo.ms), s = k * k * (3 - 2 * k);
    camara.position.lerpVectors(vuelo.p0, vuelo.p1, s); control.target.lerpVectors(vuelo.o0, vuelo.o1, s);
    if (k >= 1) vuelo = null;
    sucio = true;
  }
  if (arma) {
    arma.t = (t - arma.t0) / 1000; visibles(); sucio = true;
    if (t - arma.sombra > 140) { arma.sombra = t; sombras = true; }            // la sombra crece con el edificio, sin recalcularla en cada cuadro
    if (arma.t > arma.fin) { const listo = arma.listo; arma = null; visibles(); pedir(true); listo(); }
  }
  if (abre) {
    const k = Math.min(1, (t - abre.t0) / abre.ms); estado.separar = abre.a + (abre.b - abre.a) * k * k * (3 - 2 * k); visibles(); sucio = true;
    if (k >= 1) { abre = null; aplicar(); }
  }
  if (reloj) {
    const k = Math.min(1, (t - reloj.t0) / reloj.ms);
    estado.hora = reloj.h0 + (reloj.h1 - reloj.h0) * k * k * (3 - 2 * k);
    if (k >= 1) reloj = null;
    ponerSol(); pintarPanel();
  }
  if (mueveAgua && !document.hidden && t - tAgua > (telefono ? 48 : 30)) { AGUA_U.uT.value += Math.min(0.1, (t - tAgua) / 1000); tAgua = t; sucio = true; }
  control.update();
  if (!sucio) return;
  sucio = false;
  detallarCerca();
  if (sombras) { renderer.shadowMap.needsUpdate = true; sombras = false; }
  // el plano cercano se acerca con uno: así se puede poner la nariz en la veta sin que la mesa desaparezca
  const cerca = THREE.MathUtils.clamp(camara.position.distanceTo(control.target) * 0.15, 0.03, AGUA_U.uDentro.value ? 0.05 : Math.abs(camara.position.x) < P.cx + 1 && Math.abs(camara.position.z) < P.cy + 1 && camara.position.y < 56 ? 0.08 : 0.4);
  if (Math.abs(cerca - camara.near) > camara.near * 0.12) { camara.near = cerca; camara.updateProjectionMatrix(); }
  boveda.malla.position.copy(camara.position);
  if (!estado.rayos && !arma) reflejar(camara, niveles.map(n => n.grupo));
  renderer.render(escena, camara);
  moverEtiquetas();
}

medir(); ponerSol(); aplicar();
VISTAS.edificio(); camara.position.copy(vuelo.p1); control.target.copy(vuelo.o1); vuelo = null;
miradaDelLink();                                            // si el link trae una mirada, se abre ahí
renderer.setAnimationLoop(ciclo);                            // en pantalla va al ritmo del navegador; en las gafas, al de las gafas
if (!PUBLICO) document.body.classList.add('listo');              // en /3d avisa tresde.js, cuando ya hay algo que ver

// Para inspeccionar y modificar en vivo desde la consola
window.SL01 = { libre: (arriba, abajo) => { Object.assign(franja, { arriba, abajo }); medir(); }, armar, separarPisos, cajaEdificio, ficha, volar, ponerHora: (h) => { reloj = { h0: estado.hora, h1: h, t0: performance.now(), ms: 1600 }; pedir(); }, verMirada, salirMirada, MIRADAS, verGuardado, E, estado, niveles, aplicar, ponerSol, VISTAS, verNivel, verMaquinas, armarPlano, encuadrar, cajaNivel, porId, escena, camara, control, renderer, mats, entorno, boveda, pedir, detallarCerca, reflejar: () => reflejar(camara, niveles.map(n => n.grupo)) };
