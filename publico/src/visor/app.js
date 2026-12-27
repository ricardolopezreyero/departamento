// ─────────────────────────────────────────────────────────────────────────────
//  VISOR · escena, cámara, cortes, niveles y panel
// ─────────────────────────────────────────────────────────────────────────────
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { E } from '../datos/edificio.js';
import { AGUA, CELDAS, calculo, riego } from '../datos/instalaciones.js';
import { crearMateriales } from '../motor/materiales.js';
import { construir, cuartosDe, CUADRANTES } from '../motor/construir.js';
import { construirEntorno } from '../motor/entorno.js';
import { crearCielo, TONOS } from '../motor/cielo.js';

const $ = (s, r = document) => r.querySelector(s);
const P = E.planta;
const lienzo = $('#lienzo');

// ── Estado ───────────────────────────────────────────────────────────────────
const estado = {
  nivel: null,            // id del nivel activo (se ocultan los de arriba)
  solo: false,            // mostrar solo ese nivel
  separar: 0,             // metros de separación entre pisos
  cortes: { alto: { on: false, v: 30 }, x: { on: false, v: 0 }, z: { on: false, v: 0 } },
  capas: { fachada: true, muebles: true, instalaciones: false, vegetacion: true, entorno: true, etiquetas: true, cotas: false },
  rayos: false,           // rayos X: el edificio se vuelve cristal y quedan a la vista tuberías, equipos y agua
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

const camara = new THREE.PerspectiveCamera(32, 1, 0.4, 2400);
const control = new OrbitControls(camara, renderer.domElement);
control.enableDamping = true; control.dampingFactor = 0.08;
control.minDistance = 2.5; control.maxDistance = 330;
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
  const act = estado.nivel ? porId[estado.nivel] : null, pts = act && PUNTOS[act.tipo], on = !!pts && encendido > 0.03;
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

function yNivel(n) { return n.y0 + (n.indice - iLobby) * estado.separar; }

function aplicar() {
  const act = estado.nivel ? porId[estado.nivel] : null;
  const hayCorte = Object.values(estado.cortes).some(c => c.on);
  for (const n of niveles) {
    const g = n.grupo;
    g.visible = !act || (n.indice <= act.indice && (!estado.solo || n.indice === act.indice));
    g.position.y = yNivel(n);
    for (const o of g.children) {
      const capa = o.userData.capa, k = capa === 'equipos' ? 'muebles' : capa;         // los equipos se apagan con los muebles
      if (o.userData.tapa) { o.visible = hayCorte && !estado.rayos; continue; }
      const cuerpo = capa === 'estructura' || capa === 'pisos', fantasma = estado.rayos && cuerpo;
      o.visible = estado.rayos ? cuerpo || capa === 'instalaciones' || capa === 'equipos' || capa === 'agua' : k in estado.capas ? estado.capas[k] : true;
      o.material = fantasma ? mats._fantasma : o.userData.mat;
      o.castShadow = !fantasma && o.userData.sombra;
    }
  }
  const c = estado.cortes;
  planos[0].constant = c.alto.on ? c.alto.v : LEJOS;
  planos[1].constant = c.x.on ? c.x.v : LEJOS;
  planos[2].constant = c.z.on ? c.z.v : LEJOS;
  terreno.visible = !(estado.rayos || estado.separar > 0 || (act && act.y0 < 0));
  for (const o of entorno.children) o.visible = estado.capas.entorno && (o.userData.capa !== 'vegetacion' || estado.capas.vegetacion);
  marca.visible = false;
  ponerRelleno();
  armarEtiquetas();
  pintarPanel();
  pedir(true);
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
  const deNoche = k < -0.10;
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
  mats.arte.emissiveIntensity = 0.10 + 0.16 * luces; mats.tele.emissiveIntensity = 0.85 + 0.45 * luces;
  for (const [k2, v] of Object.entries(HALO)) { mats[k2].opacity = v * luces; mats[k2].visible = luces > 0.02; }
  encendido = luces; ponerRelleno();

  // Cielo y bruma
  const u = boveda.u, cen = u.uCenit.value, hor = u.uHorizonte.value;
  const mezcla = (c, i) => c.copy(TONOS.dia[i]).lerp(TONOS.tarde[i], tarde * (1 - noche)).lerp(TONOS.noche[i], noche);
  mezcla(cen, 0); mezcla(hor, 1);
  u.uSuelo.value.copy(hor).lerp(tinta2.set('#B9AF9A').multiplyScalar(0.5 * dia + 0.04), 0.30);
  u.uSol.value.copy(dir); u.uColorSol.value.copy(SOL_BAJO).lerp(SOL_ALTO, Math.min(1, Math.max(k, 0) * 1.6));
  u.uDia.value = dia; u.uTarde.value = tarde; u.uNoche.value = noche; u.uDeriva.value = estado.hora * 0.035;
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
  // Rayos X: el edificio entero, de la cisterna a la azotea, con sus tuberías a la vista
  instalaciones: () => {
    estado.rayos = true; estado.nivel = null; estado.solo = false; estado.separar = 0;
    for (const c of Object.values(estado.cortes)) c.on = false;
    aplicar();
    encuadrar([0.72, 0.16, -0.68], cajaEdificio(true), lienzo.clientWidth < 700 ? 1.25 : 1.06);
    fichaInstalaciones();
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

// Rayos X: lo que normalmente va escondido en muros, plafones y sótanos
const SISTEMAS = () => {
  const c = calculo(), m3 = v => Math.round(v) + ' m³';
  return [
    ['aguaFria', 'Agua fría', m3(c.total), `Cisterna para ${c.dias.toFixed(0)} días · medidor por depto en el pasillo`],
    ['aguaCaliente', 'Agua caliente', '60 °C', `${AGUA.bombasCalor} bombas de calor en la azotea · sin gas ni boiler en casa`, 'retorno'],
    ['drenaje', 'Drenaje', 'Ø 110', 'Bajantes rectas · sale a la calle por gravedad'],
    ['ventila', 'Ventilación', 'Ø 50', 'Cada bajante respira: sin olores'],
    ['pluvial', 'Lluvia', '× 4', 'Dentro de las pilastras de la fachada'],
    ['incendio', 'Contra incendio', m3(c.reserva), 'Reserva y bomba propias · gabinete por nivel'],
    ['riego', 'Riego', '× ' + riego().cortinas, 'El goteo de los climas y el agua de las albercas riegan las Julietas'],
  ];
};
function fichaInstalaciones() {
  const el = $('#ficha');
  el.innerHTML = `<span class="sobre">Instalaciones · rayos X</span><h3>Todo baja derecho y se arregla desde afuera.</h3><ul class="acustica sistemas">`
    + SISTEMAS().map(([k, n, v, t, k2]) => `<li data-sis="${k}${k2 ? ' ' + k2 : ''}" class="${mats[k].visible ? '' : 'apagado'}"><i style="background:#${mats[k].color.getHexString()}"></i><span><b>${n}</b>${t}</span><em>${v}</em></li>`).join('')
    + `</ul><p class="nota">Toca un sistema para apagarlo o encenderlo.</p><button data-salir>Volver al edificio</button>`;
  el.hidden = false; fichaNivel = null;
}
function salirRayos() {
  if (!estado.rayos) return false;
  estado.rayos = false;
  for (const [k, , , , k2] of SISTEMAS()) { mats[k].visible = true; if (k2) mats[k2].visible = true; }
  return true;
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
$('#ficha').addEventListener('click', e => {
  const id = e.target.dataset?.ver, sis = e.target.closest('[data-sis]');
  if (id) { verNivel(id); $('#ficha').hidden = true; }
  else if (sis) { const ks = sis.dataset.sis.split(' '), ver = !mats[ks[0]].visible; for (const k of ks) mats[k].visible = ver; sis.classList.toggle('apagado', !ver); pedir(); }
  else if ('salir' in (e.target.dataset || {})) { salirRayos(); estado.nivel = null; aplicar(); ficha(null); VISTAS.edificio(); }
});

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
  const v = b.dataset.vista, salio = v !== 'instalaciones' && salirRayos();
  if (v === 'edificio') { estado.nivel = null; estado.solo = false; for (const c of Object.values(estado.cortes)) c.on = false; estado.separar = 0; aplicar(); }
  else if (salio) aplicar();
  if (v !== 'acustica' && v !== 'instalaciones') ficha(null);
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
// Momentos del día: la hora cambia suave, para ver cómo se van encendiendo las luces
let reloj = null;
document.querySelectorAll('[data-hora]').forEach(b => b.addEventListener('click', () => { reloj = { h0: estado.hora, h1: +b.dataset.hora, t0: performance.now(), ms: 1600 }; pedir(); }));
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
  $('#hora-t').textContent = (hh % 24) + ':' + String(mm).padStart(2, '0');
  $('#hora').value = estado.hora;
  document.querySelectorAll('[data-hora]').forEach(b => b.classList.toggle('activo', Math.abs(+b.dataset.hora - estado.hora) < 0.3));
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
  if (reloj) {
    const k = Math.min(1, (t - reloj.t0) / reloj.ms);
    estado.hora = reloj.h0 + (reloj.h1 - reloj.h0) * k * k * (3 - 2 * k);
    if (k >= 1) reloj = null;
    ponerSol(); pintarPanel();
  }
  control.update();
  if (!sucio) return;
  sucio = false;
  if (sombras) { renderer.shadowMap.needsUpdate = true; sombras = false; }
  boveda.malla.position.copy(camara.position);
  renderer.render(escena, camara);
  moverEtiquetas();
}

medir(); ponerSol(); aplicar();
VISTAS.edificio(); camara.position.copy(vuelo.p1); control.target.copy(vuelo.o1); vuelo = null;
requestAnimationFrame(ciclo);
document.body.classList.add('listo');

// Para inspeccionar y modificar en vivo desde la consola
window.SL01 = { E, estado, niveles, aplicar, ponerSol, VISTAS, verNivel, escena, camara, control, renderer, mats, entorno, boveda };
