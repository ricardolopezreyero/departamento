// Paleta de materiales del edificio. Cambiar un color aquí lo cambia en todo el modelo.
import * as THREE from 'three';

// clave: [color, rugosidad, metal, extras]
export const PALETA = {
  // Arquitectura
  muro:      ['#EFEAE2', 0.92, 0],      // aplanado exterior claro
  muroInt:   ['#F7F4EF', 0.95, 0],
  losa:      ['#D8D3CA', 0.90, 0],
  concreto:  ['#B9B6B0', 0.95, 0],
  aleta:     ['#3B352E', 0.75, 0.15],   // cajas verticales de esquina, bronce oscuro
  marco:     ['#2E2A26', 0.45, 0.60],
  inox:      ['#C3C7CA', 0.30, 0.90],
  vidrio:    ['#BFD8E0', 0.05, 0.10, { transparent: true, opacity: 0.26, depthWrite: false }],
  barandal:  ['#D6E6EA', 0.05, 0.10, { transparent: true, opacity: 0.20, depthWrite: false }],
  // Pisos
  madera:    ['#C2A27C', 0.70, 0],
  piedra:    ['#D9D2C5', 0.55, 0],
  azulejo:   ['#E4E7E8', 0.35, 0],
  deck:      ['#9A7C5E', 0.80, 0],
  caucho:    ['#5A5D60', 0.95, 0],
  caucho2:   ['#8FB7A5', 0.95, 0],
  asfalto:   ['#77787A', 0.97, 0],
  linea:     ['#F2D36B', 0.80, 0],
  // Mobiliario
  nogal:     ['#7A5B3F', 0.65, 0],
  roble:     ['#B48E64', 0.70, 0],
  blanco:    ['#FAFAF8', 0.60, 0],
  tela:      ['#DDD6CA', 0.98, 0],
  telaGris:  ['#7C8188', 0.98, 0],
  telaAzul:  ['#52657A', 0.98, 0],
  telaTerra: ['#B5694A', 0.98, 0],
  negro:     ['#1E1E20', 0.50, 0.20],
  cuarzo:    ['#F1EEE8', 0.25, 0],
  oro:       ['#B8973A', 0.35, 0.80],
  // Exterior
  pasto:     ['#7E9F5A', 1.00, 0],
  hoja:      ['#5E8C4A', 1.00, 0],
  hoja2:     ['#7BA65B', 1.00, 0],
  tronco:    ['#6A4D38', 0.95, 0],
  tierra:    ['#5B4A3B', 1.00, 0],
  agua:      ['#3FA9C9', 0.08, 0.05, { transparent: true, opacity: 0.78 }],
  autoA:     ['#E9E7E2', 0.35, 0.50],
  autoB:     ['#2F3438', 0.35, 0.50],
  autoC:     ['#8D2B2B', 0.35, 0.50],
  fuego:     ['#C63D2F', 0.60, 0],
};

export function crearMateriales(planos) {
  const m = {};
  for (const [k, [color, roughness, metalness, extra]] of Object.entries(PALETA)) {
    m[k] = new THREE.MeshStandardMaterial({ color, roughness, metalness, ...(extra || {}), clippingPlanes: planos, clipShadows: true });
    m[k].name = k;
  }
  // Tapa de corte: se ve por dentro de los sólidos cuando un plano los rebana
  m._tapa = new THREE.MeshBasicMaterial({ color: '#2A2623', side: THREE.BackSide, clippingPlanes: planos });
  return m;
}
