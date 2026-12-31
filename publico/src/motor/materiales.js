// ─────────────────────────────────────────────────────────────────────────────
//  MATERIALES · la paleta del edificio
//  Cambiar un color aquí lo cambia en todo el modelo.
//  clave: [color, rugosidad, metal, extras]
//    tex   → textura de texturas.js      bump → cuánto relieve lleva (1 = el de la textura; si no se dice, 1)
//    micro → detalle fino que solo se nota de cerca: 'poro' · 'fibra' · 'hilo' (con su fuerza)
//    tapa  → color con que se ve por dentro al cortarlo
// ─────────────────────────────────────────────────────────────────────────────
import * as THREE from 'three';
import { crearTexturas } from './texturas.js';

export const PALETA = {
  // ── Fachada ──
  ladrillo:  ['#FFFFFF', 0.90, 0, { tapa: '#8A6A4C' }],   // ladrillo arena: el cuerpo del edificio
  ladrilloSuelto: ['#FFFFFF', 0.92, 0, { tapa: '#8A6A4C' }],                           // el mismo, pieza por pieza, en la celosía del núcleo
  cantera:   ['#EFE6D6', 0.84, 0, { tex: 'cantera', tapa: '#A89E8C' }],               // cornisas, marcos y pretiles
  basalto:   ['#5E5952', 0.86, 0, { tex: 'cantera', tapa: '#2E2B28' }],               // zócalo a nivel de calle
  muro:      ['#F1EADF', 0.93, 0, { tex: 'estuco', tapa: '#6F6A63' }],                               // estuco de las logias
  marco:     ['#4E3D2A', 0.42, 0.78],                                                 // bronce oscuro: cancelería y barandales
  celosia:   ['#8E6B45', 0.58, 0.05],                                                 // celosías corredizas
  plafonMadera: ['#B98E62', 0.68, 0],                            // plafón de las logias
  vidrio:    ['#A9C4C2', 0.04, 0.55, { transparent: true, opacity: 0.30, depthWrite: false }],
  barandal:  ['#D6E6EA', 0.05, 0.10, { transparent: true, opacity: 0.14, depthWrite: false }],
  oro:       ['#B8973A', 0.32, 0.85],

  // ── Estructura y entrepiso acústico ──
  muroInt:   ['#F5F1EA', 0.95, 0, { tex: 'estuco', bump: 0.7, tapa: '#6F6A63' }],
  losa:      ['#C9C5BC', 0.92, 0, { tex: 'concreto', tapa: '#55514C' }],              // losa maciza de 25 cm
  firme:     ['#DAD6CE', 0.92, 0, { tapa: '#B4AEA4' }],                               // firme flotante
  manta:     ['#C9A23A', 0.90, 0, { tapa: '#E2A91B' }],                               // manta acústica (se ve en los cortes)
  lana:      ['#E6D58A', 1.00, 0, { tapa: '#EDD564' }],                               // lana mineral sobre el plafón
  plafon:    ['#F8F6F1', 0.96, 0, { tex: 'estuco', bump: 0.35, tapa: '#FFFFFF' }],                               // plafón desacoplado
  concreto:  ['#BDB9B1', 0.95, 0, { tex: 'concreto', tapa: '#55514C' }],
  inox:      ['#C3C7CA', 0.30, 0.90, { tex: 'cepillado' }],
  ledMueble: ['#FFF1D6', 0.50, 0, { emissive: '#FFD08A', emissiveIntensity: 2.6 }],   // tira de LED dentro de los muebles: prende al abrir, a cualquier hora
  luz:       ['#FFF1D6', 0.50, 0, { emissive: '#FFC878', emissiveIntensity: 0 }],     // luminarias cálidas (2700 K): se encienden al atardecer
  luzNeutra: ['#F4F6FA', 0.50, 0, { emissive: '#E6EEFF', emissiveIntensity: 0 }],     // luminarias neutras (4000 K): gimnasio, trabajo, estacionamiento
  luzVerde:  ['#BFE8CF', 0.50, 0, { emissive: '#54E08A', emissiveIntensity: 0 }],     // pilotos: cargador listo, montacoches libre

  // ── Pisos ──
  madera:    ['#D2AE82', 0.62, 0],
  piedra:    ['#EFE8DC', 0.48, 0, { tex: 'terrazo' }],
  azulejo:   ['#ECEBE7', 0.24, 0, { tex: 'loseta' }],                      // porcelanato 40 × 40: baños y lavandería
  porcelanato: ['#EFE8DC', 0.36, 0, { tex: 'terrazo40' }],                 // tipo terrazo, 40 × 40: lobby, vestíbulos y corredores
  cenefa:    ['#8F806C', 0.40, 0, { tex: 'terrazo40' }],                              // el borde oscuro que absorbe lo que no da pieza entera
  duelaCeramica: ['#CFAA7E', 0.50, 0],                            // tipo madera, 20 × 120: café, work space y salas de juntas
  exterior:  ['#DCD2C1', 0.86, 0, { tex: 'placa' }],                       // 2 cm, 40 × 80, sobre soportes: terrazas del rooftop
  mosaico:   ['#FFFFFF', 0.25, 0, { tex: 'mosaico' }],
  deck:      ['#B38D66', 0.80, 0],
  caucho:    ['#55585B', 0.95, 0, { tex: 'asfalto' }],
  caucho2:   ['#8FB7A5', 0.95, 0],
  pistaVerde: ['#6B8A4E', 1.00, 0, { tex: 'pasto' }],                                  // pasto sintético de la pista de trineo
  asfalto:   ['#7C7D7F', 0.97, 0, { tex: 'asfalto' }],
  adoquin:   ['#C9C0B2', 0.90, 0, { tex: 'loseta', bump: 1.3, micro: ['poro', 0.5] }],
  linea:     ['#F2D36B', 0.80, 0],
  pintura:   ['#F4F2EC', 0.80, 0],                                                   // rayas de cajones y cruces peatonales
  pinturaVerde: ['#6FA58A', 0.85, 0],                                                // andador peatonal del estacionamiento

  pergola:   ['#8A6748', 0.70, 0],                                  // pino termotratado: aguanta el sol sin barniz

  // ── Mobiliario ──
  nogal:     ['#7C6049', 0.60, 0],
  roble:     ['#C39D70', 0.68, 0],
  blanco:    ['#FAFAF7', 0.60, 0],
  tela:      ['#E4DCCF', 0.98, 0, { tex: 'tejido' }],
  telaGris:  ['#8C8F92', 0.98, 0, { tex: 'tejido' }],
  telaAzul:  ['#5C7085', 0.98, 0, { tex: 'tejido' }],
  telaTerra: ['#BA714F', 0.98, 0, { tex: 'tejido' }],
  telaVerde: ['#8F9C7F', 0.98, 0, { tex: 'tejido' }],
  negro:     ['#1F1F21', 0.50, 0.20],
  fruta:     ['#E58A1F', 0.55, 0],
  telaNegra: ['#232326', 0.90, 0, { tex: 'tejido' }],                                   // malla de las bocinas
  lanaTela:  ['#E4DCCF', 1.00, 0, { tex: 'lana' }],                                    // tapetes: rizo de lana
  lanaGris:  ['#8C8F92', 1.00, 0, { tex: 'lana' }],
  goma:      ['#2A2B2D', 0.82, 0],                                                    // mangos, llantas y discos recubiertos
  cromo:     ['#E6E9EB', 0.09, 1.00],                                                 // ejes, guías y llaves
  tapiz:     ['#2B2C30', 0.46, 0.02, { tex: 'estuco', bump: 1.4 }],                     // vinil del gimnasio
  pintado:   ['#34373B', 0.36, 0.35],                                                 // acero con pintura al horno: máquinas
  acento:    ['#C9702E', 0.42, 0.10],                                                 // palancas y pernos: se ven sin buscarlos
  ceramica:  ['#FBFBF9', 0.10, 0],                                                    // WC, lavabos y tazas
  papel:     ['#F6F1E6', 0.95, 0],
  cuarzo:    ['#F5F2EC', 0.22, 0, { tex: 'veta' }],
  espejo:    ['#DDE3E6', 0.03, 1.00],
  pantalla:  ['#0E1013', 0.12, 0.40],

  // ── Exterior ──
  pasto:     ['#7C9C58', 1.00, 0, { tex: 'pasto' }],
  hoja:      ['#4C7A40', 1.00, 0],
  hoja2:     ['#65904C', 1.00, 0],
  hoja3:     ['#86A25F', 1.00, 0],
  julieta:   ['#4F8A3C', 0.90, 0, { side: THREE.DoubleSide }],                         // Julietas de los costados: tres verdes, de la hoja madura al brote
  julieta2:  ['#6FA544', 0.90, 0, { side: THREE.DoubleSide }],
  julieta3:  ['#A4C257', 0.90, 0, { side: THREE.DoubleSide }],
  sombraVerde: ['#3D5E2E', 1.00, 0],                                                    // lo de adentro de una copa: sombra, no hueco
  tronco:    ['#6A4D38', 0.95, 0],
  tierra:    ['#5B4A3B', 1.00, 0, { tapa: '#D8CFBD' }],
  agua:      ['#49B3CF', 0.05, 0.20, { transparent: true, opacity: 0.70 }],
  espejoAgua: ['#3F6C74', 0.03, 0.45, { transparent: true, opacity: 0.84 }],          // espejos de agua de la plaza
  autoA:     ['#E9E7E2', 0.30, 0.55],
  autoB:     ['#2F3438', 0.30, 0.55],
  autoC:     ['#7E2A2A', 0.30, 0.55],
  autoD:     ['#8D98A3', 0.30, 0.65],

  // ── Barrio (tonos apagados: acompañan, no compiten) ──
  llano:     ['#B9AF9A', 1.00, 0, { tex: 'llano', tapa: '#8C8272' }],                 // tierra y pasto seco de los lotes vacíos
  casaA:     ['#E4DCCF', 0.95, 0],
  casaB:     ['#D8C3A8', 0.95, 0],
  casaC:     ['#C9B7A6', 0.95, 0],
  casaD:     ['#DDD3C6', 0.95, 0],
  casaE:     ['#C7A995', 0.95, 0],
  ventana:   ['#55626B', 0.15, 0.50],
  ventanaLuz: ['#6B6A62', 0.30, 0.20, { emissive: '#FFC27A', emissiveIntensity: 0 }], // la que tiene gente en casa
  fuego:     ['#C63D2F', 0.60, 0],

  // ── Instalaciones: cada sistema con su color (brillan un poco para leerse dentro del edificio en rayos X) ──
  aguaFria:     ['#2E86DE', 0.45, 0.10, { emissive: '#2E86DE', emissiveIntensity: 0.45, transparent: true }],
  aguaCaliente: ['#F0622B', 0.45, 0.10, { emissive: '#F0622B', emissiveIntensity: 0.45, transparent: true }],
  retorno:      ['#F5B05A', 0.45, 0.10, { emissive: '#F5B05A', emissiveIntensity: 0.40, transparent: true }],   // recirculación de agua caliente
  drenaje:      ['#8A6248', 0.55, 0.05, { emissive: '#8A6248', emissiveIntensity: 0.50, transparent: true }],
  ventila:      ['#C9D0D6', 0.55, 0.05, { emissive: '#C9D0D6', emissiveIntensity: 0.30, transparent: true }],
  pluvial:      ['#2FAE7C', 0.45, 0.10, { emissive: '#2FAE7C', emissiveIntensity: 0.45, transparent: true }],
  incendio:     ['#C2182B', 0.40, 0.20, { emissive: '#C2182B', emissiveIntensity: 0.45, transparent: true }],
  riego:        ['#9B5DE5', 0.45, 0.10, { emissive: '#9B5DE5', emissiveIntensity: 0.50, transparent: true }],   // agua recuperada: climas y albercas
  // Electricidad e internet: cada color es un tipo de circuito (se ven en el plano de Electricidad)
  eMedia:       ['#E040FB', 0.45, 0.10, { emissive: '#E040FB', emissiveIntensity: 0.55, transparent: true }],   // media tensión, 13.2 kV
  eAlim:        ['#FFC400', 0.45, 0.10, { emissive: '#FFC400', emissiveIntensity: 0.55, transparent: true }],   // alimentadores, electroducto y charolas
  eFza:         ['#FF1744', 0.45, 0.10, { emissive: '#FF1744', emissiveIntensity: 0.55, transparent: true }],   // fuerza: 30 A o más
  eCont:        ['#FF8A3D', 0.45, 0.10, { emissive: '#FF8A3D', emissiveIntensity: 0.50, transparent: true }],   // contactos, 20 A
  eLuz:         ['#FFF176', 0.45, 0.10, { emissive: '#FFF176', emissiveIntensity: 0.50, transparent: true }],   // alumbrado, 10 A
  eTierra:      ['#00E676', 0.45, 0.10, { emissive: '#00E676', emissiveIntensity: 0.50, transparent: true }],   // tierras y pararrayos
  eDatos:       ['#40C4FF', 0.45, 0.10, { emissive: '#40C4FF', emissiveIntensity: 0.55, transparent: true }],   // internet: fibra y red
  trafo:        ['#3F5A4A', 0.55, 0.35],                                                 // transformadores de pedestal
  cobre:        ['#B87333', 0.35, 0.90],
  equipo:       ['#E4E7EA', 0.45, 0.30],                                                 // gabinetes y motores
  equipoAzul:   ['#2B6CB0', 0.40, 0.35],                                                 // tanques a presión y bombas
};

// Color de la luz de cada familia de lámparas (se suma sobre pisos y muros)
export const HALOS = {
  haloCalido: '#FFA552',     // 2700 K: departamentos, logias, lobby, jardines
  haloNeutro: '#E8EEFF',     // 4000 K: gimnasio, work space, estacionamiento
  haloAgua:   '#43D2E6',     // albercas y espejos de agua
  haloTele:   '#7FA6FF',     // el resplandor de una pantalla
  haloFachada: '#FFA552',    // luz rasante sobre ladrillo y copas de árbol (superficies oscuras: pide más fuerza)
  haloCalle:  '#FFD7A6',     // farolas de calle y de jardín sobre asfalto, adoquín y pasto
  haloMueble: '#FFB870',     // la luz interior de un mueble abierto
};

// Detalle fino por textura: qué grano lleva y qué tanto se nota
const MICRO = { fibra: ['fibra', 0.16], duela: ['fibra', 0.14], duela20: ['fibra', 0.12], deck: ['fibra', 0.20], listones: ['fibra', 0.16], tejido: ['hilo', 0.20], lana: ['hilo', 0.24], cantera: ['poro', 0.20], ladrillo: ['poro', 0.34], concreto: ['poro', 0.24], placa: ['poro', 0.22], asfalto: ['poro', 0.40], pasto: ['fibra', 0.10], estuco: ['poro', 0.045], loseta: ['poro', 0.05], terrazo40: ['poro', 0.08], terrazo: ['poro', 0.08], veta: ['poro', 0.04], mosaico: ['poro', 0.12], cepillado: ['fibra', 0.10] };
const CANAL = { poro: [1, 0, 0], fibra: [0, 1, 0], hilo: [0, 0, 1] }, METROS = { poro: 0.16, fibra: 0.34, hilo: 0.07 };
function detallar(mat, micro, [tipo, fuerza], mapa) {
  const k = new THREE.Vector2(1 / mapa.repeat.x / METROS[tipo], 1 / mapa.repeat.y / METROS[tipo]), c = new THREE.Vector3(...CANAL[tipo]);
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uMicro: { value: micro }, uMicroK: { value: k }, uMicroC: { value: c }, uMicroF: { value: fuerza } });
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uMicro; uniform vec2 uMicroK; uniform vec3 uMicroC; uniform float uMicroF; float grano;')
      .replace('#include <map_fragment>', '#include <map_fragment>\ngrano = dot(texture2D(uMicro, vMapUv * uMicroK).rgb, uMicroC) - 0.5; diffuseColor.rgb *= 1.0 + grano * 2.0 * uMicroF;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + grano * uMicroF, 0.03, 1.0);');
  };
}

import { hacerAgua, hacerFondo } from './agua.js';
import { hacerEspejo } from '../visor/espejos.js';
import { ESPECIE, hacerMadera, hacerLadrillo } from './materia.js';
export function crearMateriales(planos, alCargar, mas = {}) {
  const m = {}, tex = crearTexturas(alCargar), tapas = new Map();
  const tapa = color => {
    if (!tapas.has(color)) tapas.set(color, new THREE.MeshBasicMaterial({ color, side: THREE.BackSide, clippingPlanes: planos, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
    return tapas.get(color);
  };
  for (const [k, [color, roughness, metalness, extra = {}]] of Object.entries({ ...PALETA, ...mas })) {
    const { tex: t0, bump, micro, tapa: colorTapa, ...resto } = extra, viva = k in ESPECIE || k.startsWith('ladrillo'), t = viva ? null : t0;
    const o = { color, roughness, metalness, ...resto, clippingPlanes: planos, clipShadows: true };
    if (t && tex[t]) { o.map = tex[t].map; if (tex[t].normal && bump !== 0) { o.normalMap = tex[t].normal; o.normalScale = new THREE.Vector2(bump || 1, bump || 1); } }
    m[k] = new THREE.MeshStandardMaterial(o);
    if (o.map && tex._micro) detallar(m[k], tex._micro, micro || MICRO[t] || ['poro', 0.12], o.map);
    if (viva) (k.startsWith('ladrillo') ? hacerLadrillo : hacerMadera)(m[k], k);
    if (k === 'agua' || k === 'espejoAgua') hacerAgua(m[k], k === 'agua'); if (k === 'mosaico') hacerFondo(m[k]); if (k === 'espejo') hacerEspejo(m[k]);
    m[k].name = k;
    // Tapa de corte: se ve por dentro de los sólidos cuando un plano los rebana
    m[k].userData.tapa = tapa(colorTapa || '#2A2623');
  }
  m._tapa = tapa('#2A2623');

  // Follaje: ramos recortados. La luz se calcula como si toda la copa fuera una esfera, no cuadros sueltos
  for (const [k, color] of [['fronda1', '#6F9C52'], ['fronda2', '#86B45C'], ['fronda3', '#A9C873'], ['frondaSeca', '#C9B56A']]) {
    const f = m[k] = new THREE.MeshStandardMaterial({ color, roughness: 0.78, metalness: 0, map: tex._follaje || null, alphaTest: tex._follaje ? 0.42 : 0, side: THREE.DoubleSide, clippingPlanes: planos, clipShadows: true });
    f.name = k; f.userData.tapa = m._tapa;
    f.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal); nonPerturbedNormal = normal;')
        .replace('#include <alphatest_fragment>', '{ float nivel = 0.5 * log2(max(dot(dFdx(vMapUv * 1024.0), dFdx(vMapUv * 1024.0)), dot(dFdy(vMapUv * 1024.0), dFdy(vMapUv * 1024.0)))); diffuseColor.a *= 1.0 + max(0.0, nivel) * 0.28; }\n#include <alphatest_fragment>');   // de lejos la hoja no se adelgaza
    };
  }

  // Imágenes: los cuadros (galería de portadas y el de ayuda) y las teles encendidas brillan con su propia imagen
  for (const [k, mapa, brillo] of [['arte', tex._arte, 0.16], ['ayuda', tex._ayuda, 0.16], ['tele', tex._teles, 0.95], ['monitores', tex._monitores, 0.9], ['panel', tex._panel, 0.55]]) {
    m[k] = new THREE.MeshStandardMaterial({ color: k === 'arte' ? '#BDBDBD' : '#FFFFFF', roughness: k === 'arte' || k === 'ayuda' ? 0.7 : 0.32, metalness: 0, map: mapa || null, emissive: '#FFFFFF', emissiveMap: mapa || null,
      emissiveIntensity: brillo, side: THREE.DoubleSide, clippingPlanes: planos });
    m[k].name = k; m[k].userData.tapa = m._tapa;
  }
  // Halos: la luz que cae sobre pisos y muros. Se suman a lo que ya hay y solo existen de noche.
  for (const [k, color] of Object.entries(HALOS)) {
    m[k] = new THREE.MeshBasicMaterial({ color, map: tex._halos || null, blending: THREE.AdditiveBlending, transparent: true, opacity: 0, depthWrite: false,
      fog: false, toneMapped: false, side: THREE.DoubleSide, clippingPlanes: planos, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, visible: false });
    m[k].name = k; m[k].userData.tapa = m._tapa; m[k].userData.halo = true;
  }
  return m;
}
