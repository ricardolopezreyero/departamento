// ─────────────────────────────────────────────────────────────────────────────
//  MATERIALES · la paleta del edificio
//  Cambiar un color aquí lo cambia en todo el modelo.
//  clave: [color, rugosidad, metal, extras]
//    tex   → textura de texturas.js      bump → relieve de esa textura
//    tapa  → color con que se ve por dentro al cortarlo
// ─────────────────────────────────────────────────────────────────────────────
import * as THREE from 'three';
import { crearTexturas } from './texturas.js';

export const PALETA = {
  // ── Fachada ──
  ladrillo:  ['#FFFFFF', 0.90, 0, { tex: 'ladrillo', bump: 0.9, tapa: '#8A6A4C' }],   // ladrillo arena: el cuerpo del edificio
  cantera:   ['#EFE6D6', 0.84, 0, { tex: 'cantera', tapa: '#A89E8C' }],               // cornisas, marcos y pretiles
  basalto:   ['#5E5952', 0.86, 0, { tex: 'cantera', tapa: '#2E2B28' }],               // zócalo a nivel de calle
  muro:      ['#F1EADF', 0.93, 0, { tapa: '#6F6A63' }],                               // estuco de las logias
  marco:     ['#4E3D2A', 0.42, 0.78],                                                 // bronce oscuro: cancelería y barandales
  celosia:   ['#8E6B45', 0.58, 0.30],                                                 // celosías corredizas
  celosiaLadrillo: ['#FFFFFF', 0.92, 0, { tex: 'celosia', alphaTest: 0.4, side: THREE.DoubleSide }],
  plafonMadera: ['#B98E62', 0.68, 0, { tex: 'listones' }],                            // plafón de las logias
  vidrio:    ['#A9C4C2', 0.04, 0.55, { transparent: true, opacity: 0.30, depthWrite: false }],
  barandal:  ['#D6E6EA', 0.05, 0.10, { transparent: true, opacity: 0.20, depthWrite: false }],
  oro:       ['#B8973A', 0.32, 0.85],

  // ── Estructura y entrepiso acústico ──
  muroInt:   ['#F5F1EA', 0.95, 0, { tapa: '#6F6A63' }],
  losa:      ['#C9C5BC', 0.92, 0, { tex: 'concreto', tapa: '#55514C' }],              // losa maciza de 25 cm
  firme:     ['#DAD6CE', 0.92, 0, { tapa: '#B4AEA4' }],                               // firme flotante
  manta:     ['#C9A23A', 0.90, 0, { tapa: '#E2A91B' }],                               // manta acústica (se ve en los cortes)
  lana:      ['#E6D58A', 1.00, 0, { tapa: '#EDD564' }],                               // lana mineral sobre el plafón
  plafon:    ['#F8F6F1', 0.96, 0, { tapa: '#FFFFFF' }],                               // plafón desacoplado
  concreto:  ['#BDB9B1', 0.95, 0, { tex: 'concreto', tapa: '#55514C' }],
  inox:      ['#C3C7CA', 0.30, 0.90],
  luz:       ['#FFF1D6', 0.50, 0, { emissive: '#FFC878', emissiveIntensity: 0 }],     // luminarias: se encienden al atardecer

  // ── Pisos ──
  madera:    ['#D2AE82', 0.62, 0, { tex: 'duela' }],
  piedra:    ['#EFE8DC', 0.48, 0, { tex: 'terrazo' }],
  azulejo:   ['#ECEBE7', 0.30, 0, { tex: 'loseta', bump: 0.4 }],
  mosaico:   ['#FFFFFF', 0.25, 0, { tex: 'mosaico' }],
  deck:      ['#B38D66', 0.80, 0, { tex: 'deck', bump: 0.8 }],
  caucho:    ['#55585B', 0.95, 0, { tex: 'asfalto' }],
  caucho2:   ['#8FB7A5', 0.95, 0],
  asfalto:   ['#7C7D7F', 0.97, 0, { tex: 'asfalto' }],
  adoquin:   ['#C9C0B2', 0.90, 0, { tex: 'loseta', bump: 0.5 }],
  linea:     ['#F2D36B', 0.80, 0],

  // ── Mobiliario ──
  nogal:     ['#7E5C40', 0.62, 0, { tex: 'fibra' }],
  roble:     ['#C39D70', 0.68, 0, { tex: 'fibra' }],
  blanco:    ['#FAFAF7', 0.60, 0],
  tela:      ['#E4DCCF', 0.98, 0, { tex: 'tejido' }],
  telaGris:  ['#8C8F92', 0.98, 0, { tex: 'tejido' }],
  telaAzul:  ['#5C7085', 0.98, 0, { tex: 'tejido' }],
  telaTerra: ['#BA714F', 0.98, 0, { tex: 'tejido' }],
  telaVerde: ['#8F9C7F', 0.98, 0, { tex: 'tejido' }],
  negro:     ['#1F1F21', 0.50, 0.20],
  cuarzo:    ['#F5F2EC', 0.22, 0, { tex: 'veta' }],
  espejo:    ['#DDE3E6', 0.03, 1.00],
  pantalla:  ['#0E1013', 0.12, 0.40],

  // ── Exterior ──
  pasto:     ['#7C9C58', 1.00, 0, { tex: 'pasto' }],
  hoja:      ['#4C7A40', 1.00, 0],
  hoja2:     ['#65904C', 1.00, 0],
  hoja3:     ['#86A25F', 1.00, 0],
  tronco:    ['#6A4D38', 0.95, 0],
  tierra:    ['#5B4A3B', 1.00, 0],
  agua:      ['#49B3CF', 0.05, 0.20, { transparent: true, opacity: 0.70 }],
  espejoAgua: ['#3F6C74', 0.03, 0.45, { transparent: true, opacity: 0.84 }],          // espejos de agua de la plaza
  autoA:     ['#E9E7E2', 0.30, 0.55],
  autoB:     ['#2F3438', 0.30, 0.55],
  autoC:     ['#7E2A2A', 0.30, 0.55],
  fuego:     ['#C63D2F', 0.60, 0],
};

export function crearMateriales(planos) {
  const m = {}, tex = crearTexturas(), tapas = new Map();
  const tapa = color => {
    if (!tapas.has(color)) tapas.set(color, new THREE.MeshBasicMaterial({ color, side: THREE.BackSide, clippingPlanes: planos, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
    return tapas.get(color);
  };
  for (const [k, [color, roughness, metalness, extra = {}]] of Object.entries(PALETA)) {
    const { tex: t, bump, tapa: colorTapa, ...resto } = extra;
    const o = { color, roughness, metalness, ...resto, clippingPlanes: planos, clipShadows: true };
    if (t && tex[t]) { o.map = tex[t].map; if (bump && tex[t].bump) { o.bumpMap = tex[t].bump; o.bumpScale = bump; } }
    m[k] = new THREE.MeshStandardMaterial(o);
    m[k].name = k;
    // Tapa de corte: se ve por dentro de los sólidos cuando un plano los rebana
    m[k].userData.tapa = tapa(colorTapa || '#2A2623');
  }
  m._tapa = tapa('#2A2623');
  return m;
}
