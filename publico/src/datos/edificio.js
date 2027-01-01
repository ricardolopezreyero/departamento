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
  iteracion: 54,        // la vuelta en que va el modelo. La historia de cada una está en publico/admin-iteraciones.js
  nombre: 'Departamento Ideal · SL01',

  // Planta (A103): 16.85 × 24.60 m con las aletas de esquina
  planta: { ancho: 16.85, largo: 24.60, cx: 8.425, cy: 12.345 },

  // Alturas (A108 · fachadas)
  entrepiso: 3.53,      // piso a piso en departamentos
  hLobby: 3.55,         // 0.00 → 3.55
  hAmenidades: 3.55,    // 3.55 → 7.10
  hParque: 4.53,        // 45.93 → 50.46 (incluye el podio de albercas)
  hRooftop: 2.50,       // 50.46 → 52.96 (cubierta)
  hSotano: 3.20,        // piso a piso de los sótanos 2 a 6: 2.95 m libres. El primero conserva 3.53 por lo que cuelga del lobby
  terreno: -0.45,       // banqueta respecto al lobby

  // Entrepiso acústico, de arriba hacia abajo. El piso a piso no cambia (3.53 m):
  // lo que crece es el entrepiso, y quedan 3.00 m libres de piso a plafón.
  //   firme flotante  → corta el ruido de impacto (tacones, muebles que se arrastran)
  //   manta acústica  → desacopla el firme de la losa
  //   losa maciza     → masa contra voces y música
  //   cámara + lana   → amortigua lo que alcance a pasar
  //   plafón          → colgado con soportes elásticos, no toca los muros
  piso: { firme: 0.08, manta: 0.02, losa: 0.25, camara: 0.15, plafon: 0.03 },
  losa: 0.35,           // firme + manta + losa (lo que hay bajo el piso terminado)
  losaSotano: 0.25,     // en los sótanos no hay vecino a quién aislar: losa sola, sin firme flotante ni manta
  muroSotano: 0.60,     // muro de contención. Crece hacia la tierra: los cajones no pierden ni un centímetro
  muroVecino: 0.20,     // muro macizo entre departamentos, de block relleno
  // Podio del rooftop: dos losas delgadas y una cámara seca de 85 cm en medio, por donde pasan los tubos y los filtros
  podio: { fondo: 0.20, tapa: 0.15, camara: 0.85, vaso: 0.20, murete: 0.15 },

  // Programa
  pisos: 11,            // 11 pisos × 4 departamentos = 44
  sotanos: 6,           // 6 niveles × 8 cajones = 48 (uno por departamento y 4 de visitas)
  hCisterna: 3.70,      // nivel de cisterna y cuarto de bombas, bajo el último estacionamiento

  // Envolvente (un cuadrante; los otros tres son espejo)
  aleta: [0.00, 0.09, 0.50, 3.19],        // torreón de esquina (ladrillo, toda la altura)
  muroLateral: [0.50, 0.65],              // x del muro lateral
  frente: 1.04,                           // y del paño de fachada (grosor 0.15)
  volado: 0.09,                           // y del borde de la terraza
  ventanasLaterales: [[3.49, 4.20], [10.09, 10.79]],  // y1,y2 de cada ventana
  antepecho: 0.63,      // 9 hiladas de ladrillo de 7 cm
  dintel: 2.73,         // 39 hiladas: la ventana cae en junta y no se corta un solo ladrillo a lo alto

  // Costados: una repisa entre las dos ventanas de cada departamento. Al centro va el clima, detrás de una celosía
  // y con puerta de registro desde el vestidor; a los lados, dos jardineras de donde cuelgan las Julietas hasta
  // la jardinera del piso de abajo. La planta nunca queda frente al aire caliente del clima.
  costado: {
    repisa: [4.65, 9.85],                     // y1,y2 del volado
    vuelo: 0.80,                              // cuánto sale del paño del muro
    climas: [6.35, 8.15],                     // tramo de la celosía
    puerta: [6.76, 7.36],                     // registro: el técnico sale por aquí, sin andamio. Queda en el pasillo libre del vestidor, entre el clóset y la zapatera
    jardineras: [[4.70, 6.30], [8.20, 9.80]],
    jardinera: { ancho: 0.36, alto: 0.45 },
    cables: 0.18,                             // separación de los cables de acero que guían las plantas
    especie: 'Julieta (teléfono)',
  },

  // Fachada "Portales": marco de ladrillo con logias, arcos en la base y en el remate
  fachada: {
    eje: 4.445,           // eje entre recámara y estancia: ahí va una pilastra
    pila: 0.35,           // ancho de esa pilastra
    medianera: 0.225,     // media pilastra sobre el muro medianero (con su espejo suma 0.45)
    portal: 0.45,         // fondo de las arquerías de la base y del parque
    clave: 0.45,          // ladrillo que queda sobre la clave de los arcos de la base
    celosias: [2, 1],     // celosías corredizas por crujía: recámara, estancia
  },

  // Núcleo
  cubos: [[7.47, 9.34, 9.37, 10.94], [7.47, 13.75, 9.37, 15.35]],   // elevadores
  escalera: { x0: 11.65, x1: 16.05, y0: 11.14, y1: 13.55 },
  corredor: [5.80, 11.09, 11.05, 13.59],
};

// Niveles de abajo hacia arriba. `y0` es el piso terminado, `h` el piso a piso.
export function niveles(e = E) {
  const n = [], fondo = k => e.entrepiso + (k - 1) * e.hSotano;      // profundidad del sótano k
  n.push({ id: 'CT', etiqueta: 'C', tipo: 'cisterna', y0: -fondo(e.sotanos) - e.hCisterna, h: e.hCisterna,
    nombre: 'Cisterna y bombas', nota: '250 m³ en tres celdas · agua suavizada' });
  for (let k = e.sotanos; k >= 1; k--) {
    n.push({ id: 'E' + k, etiqueta: '−' + k, tipo: 'estacionamiento', y0: -fondo(k), h: k === 1 ? e.entrepiso : e.hSotano,
      nombre: 'Estacionamiento ' + 'ABCDEFGH'[k - 1], nota: k === 1 ? '8 cajones · visitas y carga' : '8 cajones · cargador en cada uno' });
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
  n.push({ id: 'RT', etiqueta: 'RT', tipo: 'rooftop', y0: yParque + e.hParque, h: e.hRooftop, nombre: 'Rooftop', nota: '3 albercas y 1 terraza · rotativo' });
  n.push({ id: 'CU', etiqueta: '', tipo: 'cubierta', y0: yParque + e.hParque + e.hRooftop, h: 0.3, nombre: 'Cubierta', nota: '' });
  return n;
}
