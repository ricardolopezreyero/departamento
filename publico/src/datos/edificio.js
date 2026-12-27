// ─────────────────────────────────────────────────────────────────────────────
//  EDIFICIO SL01 · el molde
//  Todo el edificio sale de estos números. Cambia uno y el modelo entero se
//  vuelve a armar: no hay geometría dibujada a mano en ningún otro lado.
//
//  Marco de coordenadas (el mismo de los planos V1.1):
//    x → ancho de la lámina (0 a 16.85 m)
//    y → largo de la lámina (0 a 24.60 m), de AMANECER (y=0) a ATARDECER
//    z → altura sobre el piso terminado de cada nivel
// ─────────────────────────────────────────────────────────────────────────────

export const E = {
  clave: 'SL01',
  nombre: 'Departamento Ideal · SL01',

  // Planta (A103): 16.85 × 24.60 m con las aletas de esquina
  planta: { ancho: 16.85, largo: 24.60, cx: 8.425, cy: 12.345 },

  // Alturas (A108 · fachadas)
  entrepiso: 3.53,      // piso a piso en departamentos → 3.33 m libres
  losa: 0.20,
  hLobby: 3.55,         // 0.00 → 3.55
  hAmenidades: 3.55,    // 3.55 → 7.10
  hParque: 4.53,        // 45.93 → 50.46 (incluye el podio de albercas)
  hRooftop: 2.50,       // 50.46 → 52.96 (cubierta)
  terreno: -0.45,       // banqueta respecto al lobby

  // Programa
  pisos: 11,            // 11 pisos × 4 departamentos = 44
  sotanos: 3,

  // Envolvente (un cuadrante; los otros tres son espejo)
  aleta: [0.00, 0.09, 0.50, 3.19],        // caja vertical de esquina
  muroLateral: [0.50, 0.65],              // x del muro lateral
  frente: 1.04,                           // y del paño de fachada (grosor 0.15)
  volado: 0.09,                           // y del borde de la terraza
  ventanasLaterales: [[3.49, 4.20], [10.09, 10.79]],  // y1,y2 de cada ventana
  antepecho: 0.60,
  dintel: 2.70,

  // Núcleo
  cubos: [[7.47, 9.34, 9.37, 10.94], [7.47, 13.75, 9.37, 15.35]],   // elevadores
  escalera: { x0: 11.65, x1: 16.05, y0: 11.14, y1: 13.55 },
  corredor: [5.80, 11.09, 11.05, 13.59],
};

// Niveles de abajo hacia arriba. `y0` es el piso terminado, `h` el piso a piso.
export function niveles(e = E) {
  const n = [];
  for (let k = e.sotanos; k >= 1; k--) {
    n.push({ id: 'E' + k, etiqueta: '−' + k, tipo: 'estacionamiento', y0: -e.entrepiso * k, h: e.entrepiso,
      nombre: 'Estacionamiento ' + 'ABC'[k - 1], nota: k === 3 ? 'Visitas' : k === 1 ? 'Pisos 1–5' : 'Pisos 6–11' });
  }
  n.push({ id: 'L', etiqueta: 'L', tipo: 'lobby', y0: 0, h: e.hLobby, nombre: 'Lobby', nota: 'Recepción · Tienda · Café' });
  n.push({ id: 'A', etiqueta: 'A', tipo: 'amenidades', y0: e.hLobby, h: e.hAmenidades, nombre: 'Amenidades', nota: 'Gym · Work space · Cine' });
  const base = e.hLobby + e.hAmenidades;
  for (let p = 1; p <= e.pisos; p++) {
    n.push({ id: 'P' + p, etiqueta: String(p), tipo: 'depto', piso: p, y0: base + (p - 1) * e.entrepiso, h: e.entrepiso,
      nombre: 'Piso ' + p, nota: '4 departamentos · 88 m²' });
  }
  const yParque = base + e.pisos * e.entrepiso;
  n.push({ id: 'PQ', etiqueta: 'P', tipo: 'parque', y0: yParque, h: e.hParque, nombre: 'Parque elevado', nota: 'Jardín privado · Pet-friendly' });
  n.push({ id: 'RT', etiqueta: 'RT', tipo: 'rooftop', y0: yParque + e.hParque, h: e.hRooftop, nombre: 'Rooftop', nota: '4 terrazas con alberca · rotativo' });
  n.push({ id: 'CU', etiqueta: '', tipo: 'cubierta', y0: yParque + e.hParque + e.hRooftop, h: 0.3, nombre: 'Cubierta', nota: '' });
  return n;
}
