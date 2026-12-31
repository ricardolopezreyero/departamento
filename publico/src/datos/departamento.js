// ─────────────────────────────────────────────────────────────────────────────
//  DEPARTAMENTO TIPO · 88 m²  (planos A102 y A103)
//  Se define UNA sola vez, como el Departamento A (esquina superior izquierda
//  de la lámina). B, C y D son espejo, y los 11 pisos repiten lo mismo:
//  lo que cambies aquí cambia en los 44 departamentos.
//
//  Rectángulos: [x1, y1, x2, y2] en metros, marco de la planta tipo.
//  `cara` = contra qué lado va el respaldo del mueble: N, S, E u O.
// ─────────────────────────────────────────────────────────────────────────────

// En la multiusos, el muro de tele y el puente sobre las camas son los mismos en las cuatro variantes
const MURO_TELE = { t: 'muebleTele', r: [3.94, 8.78, 4.39, 10.28], cara: 'E', tele: 2, torres: [0, 0.45], ancho: 0.95 };
const PUENTE = { t: 'puente', r: [0.67, 8.00, 1.02, 10.02], cara: 'O' };

export const DEPARTAMENTO = {
  nombre: 'Departamento tipo',
  superficie: 88,

  // Cuartos: sirven para el piso, las etiquetas y la ficha al hacer clic.
  // `desde` = en qué esquina va la primera pieza entera; el corte queda en la contraria, donde no se ve (acabados.js)
  cuartos: [
    { id: 'terraza',  nombre: 'Terraza',              r: [0.65, 0.19, 8.35, 1.04],  piso: 'deck' },
    { id: 'hab2',     nombre: 'Habitación principal', r: [0.65, 1.19, 4.39, 4.34],  piso: 'madera' },
    { id: 'vest2',    nombre: 'Vestidor',             r: [0.65, 4.45, 2.29, 6.02],  piso: 'madera' },
    { id: 'bano2',    nombre: 'Baño',                 r: [2.40, 4.45, 4.39, 5.92],  piso: 'azulejo', desde: ['ini', 'ini'] },
    { id: 'vest1',    nombre: 'Vestidor',             r: [0.65, 6.12, 2.29, 7.69],  piso: 'madera' },
    { id: 'bano1',    nombre: 'Baño',                 r: [2.40, 6.22, 4.39, 7.69],  piso: 'azulejo', desde: ['ini', 'fin'] },
    { id: 'hab1',     nombre: 'Habitación multiusos', r: [0.65, 7.79, 4.39, 10.94], piso: 'madera' },
    { id: 'cocina',   nombre: 'Cocina y comedor',     r: [4.50, 1.19, 8.35, 4.40],  piso: 'madera' },
    { id: 'sala',     nombre: 'Sala de estar',        r: [4.50, 4.40, 8.35, 8.09],  piso: 'madera' },
    { id: 'paso',     nombre: 'Vestíbulo',            r: [4.50, 8.09, 6.82, 9.24],  piso: 'madera' },
    { id: 'lavado',   nombre: 'Lavandería',           r: [6.82, 8.14, 8.35, 9.14],  piso: 'azulejo', nota: 'Aquí está el colector: una llave por cada mueble del departamento' },
    { id: 'wc',       nombre: 'Medio baño',           r: [4.50, 9.34, 5.69, 10.94], piso: 'azulejo' },
    { id: 'lobby',    nombre: 'Lobby privado',        r: [5.80, 9.34, 7.37, 10.94], piso: 'porcelanato', nota: 'El elevador abre directo aquí' },
  ],

  // Muros interiores (los de fachada y núcleo viven en edificio.js / construir.js)
  muros: [
    [4.39, 1.19, 4.50, 3.53], [4.39, 4.34, 4.50, 7.79],    // eje recámaras | estancia
    [4.39, 8.61, 4.50, 10.94],
    [4.50, 6.96, 4.81, 7.79],                              // ducto de extracción de aire de los baños
    [0.65, 4.34, 1.50, 4.45], [2.32, 4.34, 4.39, 4.45],    // habitación principal | vestidor y baño
    [0.65, 6.02, 2.40, 6.12],                              // entre los dos vestidores
    [2.40, 5.92, 4.39, 6.22],                              // MURO TÉCNICO de 30 cm entre los dos baños: adentro van bajante, ventilación y tanques de WC
    [4.50, 10.40, 4.75, 10.94],                            // ducto del medio baño (esquina contra el núcleo)
    [8.10, 1.19, 8.15, 1.90], [8.15, 1.85, 8.35, 1.90],    // ducto de la cocina, al final de la barra (no toca el muro del vecino)
    [7.95, 8.79, 8.35, 8.84], [7.95, 8.84, 8.00, 9.14],    // ducto de servicio, pegado al fondo del elevador. Mide 35 × 30: caben la bajante y su ventilación
    [2.29, 5.27, 2.40, 6.86],                              // vestidor | baño
    [0.65, 7.69, 1.50, 7.79], [2.32, 7.69, 4.39, 7.79],    // vestidor y baño | habitación multiusos
    [6.82, 8.09, 8.35, 8.14], [6.77, 9.14, 8.35, 9.24],    // clóset de lavado
    [5.26, 9.24, 5.69, 9.34], [6.76, 9.24, 7.37, 9.34],    // estancia | lobby privado
    [5.69, 9.34, 5.80, 10.94],                             // medio baño | lobby privado
  ],

  // Puertas: `r` es el hueco en el muro. `hoja` dibuja la hoja abierta.
  puertas: [
    { r: [4.39, 3.53, 4.50, 4.34], hoja: [3.58, 4.30, 4.39, 4.34] },                       // habitación principal
    { r: [4.39, 7.79, 4.50, 8.61], hoja: [3.58, 7.79, 4.39, 7.83] },                       // habitación multiusos
    { r: [1.50, 4.34, 2.32, 4.45], hoja: [0.70, 4.30, 1.50, 4.33] },                       // vestidor (corrediza: corre por el lado de la recámara, para no quitarle muro al clóset)
    { r: [1.50, 7.69, 2.32, 7.79], hoja: [0.70, 7.80, 1.50, 7.83] },
    { r: [2.29, 4.45, 2.40, 5.27], hoja: [2.41, 5.20, 2.44, 5.90] },                       // baño (corrediza)
    { r: [2.29, 6.86, 2.40, 7.69], hoja: [2.41, 6.24, 2.44, 6.92] },
    { r: [4.50, 9.24, 5.26, 9.34], hoja: [4.50, 8.49, 4.54, 9.24] },                       // medio baño
    { r: [5.69, 9.24, 6.76, 9.34], hoja: [5.69, 8.72, 5.73, 9.24], hoja2: [6.72, 8.72, 6.76, 9.24] },  // doble a lobby privado
    { r: [5.80, 10.94, 6.70, 11.09], hoja: [6.66, 11.09, 6.70, 11.98] },                    // salida al corredor
    { r: [6.77, 8.14, 6.82, 9.14], hoja: [6.30, 8.14, 6.80, 8.17], hoja2: [6.30, 9.11, 6.80, 9.14], sinDintel: true },
  ],

  // Muebles comunes a los cuatro departamentos
  muebles: [
    // Terraza
    { t: 'camastro',  c: [1.27, 0.64], tam: [0.70, 0.62], rot: 20 },
    { t: 'mesaRedonda', c: [2.47, 0.64], tam: [0.56, 0.56] },
    { t: 'camastro',  c: [3.72, 0.64], tam: [0.70, 0.62], rot: -20 },
    { t: 'camastro',  c: [5.33, 0.64], tam: [0.70, 0.62], rot: 20 },
    { t: 'mesaRedonda', c: [6.53, 0.64], tam: [0.56, 0.56] },
    { t: 'maceta',    c: [7.30, 0.62], tam: [0.42, 0.42] },
    { t: 'bebedero',  r: [7.74, 0.24, 8.13, 0.52], cara: 'N' },                             // pegado a la pilastra: por ahí le llega el agua

    // Habitación principal
    { t: 'cama',        r: [0.68, 2.04, 2.58, 3.54], cara: 'O' },
    { t: 'puente',      r: [0.67, 1.40, 1.02, 3.42], cara: 'O' },                    // gabinetes sobre la cabecera, de 2.25 m al techo
    { t: 'buro',        r: [0.68, 1.36, 1.23, 1.93], cara: 'O' },
    { t: 'buro',        r: [0.68, 3.65, 1.23, 4.22], cara: 'O' },
    { t: 'escritorio',  r: [2.79, 1.22, 4.37, 1.83], cara: 'N' },
    { t: 'muebleTele',  r: [3.94, 1.86, 4.39, 3.36], cara: 'E', tele: 1, torres: [0.45, 0], ancho: 0.95 },   // tele de la recámara (el elefante), con cómoda abajo y torre junto al escritorio
    { t: 'tapete',      r: [1.35, 1.80, 3.35, 3.80], liso: true },
    { t: 'cortina',     r: [0.70, 1.19, 4.34, 1.30], cara: 'N' },
    { t: 'cuadro',      r: [0.65, 2.20, 0.70, 3.38], cara: 'O', z0: 1.38, z1: 2.10 },

    // Vestidores y baños (suite por habitación: recámara → vestidor → baño).
    // Los seis muebles de los dos baños cuelgan del mismo muro técnico: lavabo, WC suspendido y regadera con desagüe en el muro.
    // Clósets: 60 cm de fondo, de piso a techo y con puertas. Dejan libre la esquina por donde se entra y se pasa al baño.
    { t: 'closet',   r: [0.67, 5.42, 2.27, 6.02], cara: 'S', plan: ['doble', 'cajones'], ciego: 0.60 },     // principal: en L, con rincón para lo largo
    { t: 'closet',   r: [0.67, 4.47, 1.27, 5.42], cara: 'O', plan: ['doble', 'doble'] },
    { t: 'regadera', r: [3.62, 4.47, 4.37, 5.90], cara: 'E', canal: 'fin' },
    { t: 'lavabo',   r: [2.44, 5.42, 3.08, 5.90], cara: 'S' },
    { t: 'wc',       r: [3.14, 5.34, 3.52, 5.90], cara: 'S', suspendido: true },
    { t: 'gabinete', r: [3.11, 5.72, 3.55, 5.90], cara: 'S', z0: 1.40, z1: 2.25 },                         // sobre el WC: papel y toallas
    { t: 'closet',   r: [0.67, 6.12, 2.27, 6.72], cara: 'N', plan: ['doble', 'doble', 'largo'] },          // multiusos: corrido, y enfrente la zapatera
    { t: 'closet',   r: [0.67, 7.36, 1.47, 7.69], cara: 'S', plan: ['zapatos', 'comoda'] },                // 33 cm de fondo: zapatos y cajones
    { t: 'condensadora', r: [0.04, 7.22, 0.40, 8.12], cara: 'E' },                     // clima: afuera, en la repisa del costado, tras la celosía
    { t: 'regadera', r: [3.62, 6.24, 4.37, 7.67], cara: 'E', canal: 'ini' },
    { t: 'lavabo',   r: [2.44, 6.24, 3.08, 6.72], cara: 'N' },
    { t: 'wc',       r: [3.14, 6.24, 3.52, 6.80], cara: 'N', suspendido: true },
    { t: 'gabinete', r: [3.11, 6.24, 3.55, 6.42], cara: 'N', z0: 1.40, z1: 2.25 },

    // Cocina y comedor
    { t: 'alacena',  r: [4.50, 1.90, 5.10, 3.36], cara: 'O' },                            // despensa de 60 cm, de piso a techo: el horno sí cabe
    { t: 'cocina',   r: [5.77, 1.20, 8.10, 1.86], cara: 'N' },
    { t: 'isla',     r: [6.17, 2.89, 8.35, 3.79], cara: 'N' },

    // Sala
    { t: 'tapete',     r: [5.25, 5.25, 7.45, 7.55] },
    { t: 'sofa',       r: [7.53, 5.07, 8.35, 7.74], cara: 'E' },
    { t: 'mesaCentro', r: [6.12, 5.78, 6.82, 6.78] },
    { t: 'sillon',     c: [5.74, 5.08], tam: [0.80, 0.78], rot: -55 },
    { t: 'sillon',     c: [5.74, 7.68], tam: [0.80, 0.78], rot: -125 },
    { t: 'muebleTele', r: [4.50, 4.42, 4.95, 6.94], cara: 'O', tele: 0, torres: [0.24, 0.88], libre: [true, false] },   // muro de tele de la sala (el tigre): de la puerta al ducto
    { t: 'cuadro',     r: [8.29, 5.62, 8.35, 7.19], cara: 'E', z0: 1.22, z1: 2.20 },
    { t: 'cuadro',     r: [6.98, 8.03, 8.20, 8.09], cara: 'S', z0: 1.25, z1: 2.05 },                       // sala, muro del fondo
    { t: 'planta',     c: [5.03, 7.32], tam: [0.36, 0.36] },
    { t: 'lamparaPie', c: [8.12, 4.84], tam: [0.30, 0.30] },

    // Clima: tres unidades de muro, cada una sobre una puerta, en el único tramo de muro sin mueble hasta el techo.
    // Las de la estancia y la principal van espalda con espalda: comparten tubería y desagüe
    { t: 'evaporadora', r: [4.50, 3.45, 4.71, 4.31], cara: 'O' },                                          // estancia
    { t: 'evaporadora', r: [4.18, 3.42, 4.39, 4.28], cara: 'E' },                                          // habitación principal
    { t: 'evaporadora', r: [4.18, 7.84, 4.39, 8.70], cara: 'E' },                                          // habitación multiusos

    // Servicios
    { t: 'lavadoras', r: [7.63, 8.14, 8.33, 8.78], cara: 'E' },                              // 70 cm de fondo: la torre mide 66 y atrás van las mangueras
    { t: 'torre',     r: [7.57, 8.80, 7.94, 9.12], cara: 'E', plan: ['limpieza'] },                        // delante del ducto: escoba, trapeador y cubeta
    { t: 'gabinete',  r: [6.86, 8.14, 7.60, 8.44], cara: 'N', z0: 2.05, z1: 2.99, lleva: 'blancos', barra: true },   // arriba de la cabeza: blancos, y abajo un tubo para tender camisas
    { t: 'colector',  r: [6.86, 9.02, 7.50, 9.14], cara: 'S' },                             // llaves de todo el departamento, a la mano
    { t: 'lavabo',    r: [4.52, 9.90, 4.92, 10.38], cara: 'O' },
    { t: 'premuro',   r: [4.75, 10.79, 5.69, 10.94], cara: 'S' },                           // media altura: esconde el tanque y el desagüe del WC
    { t: 'wc',        r: [5.11, 10.23, 5.49, 10.79], cara: 'S', suspendido: true },
    { t: 'gabinete',  r: [4.85, 10.61, 5.67, 10.79], cara: 'S', z0: 1.40, z1: 2.25 },
    { t: 'repisa',    r: [5.80, 9.75, 5.96, 10.50], cara: 'O' },                                           // llaves y correo, bajo el cuadro
    { t: 'closet',    r: [6.92, 9.36, 7.37, 10.02], cara: 'E', plan: ['abrigos'], mat: 'nogal', espejo: true },   // clóset de entrada: abrigos, zapatos y maletas. Lejos del centro de carga.
    { t: 'botonElevador', r: [5.415, 9.190, 5.535, 9.24], cara: 'S' },                                       // pides el elevador sin salir: suena cuando ya va a llegar
    { t: 'cuadro',    r: [5.80, 9.75, 5.86, 10.50], cara: 'O', z0: 1.25, z1: 2.05 },                      // lobby privado: lo primero que ves al llegar
  ],

  // La habitación multiusos cambia por departamento (plano A107)
  variantes: {
    A: { nombre: 'Cama y escritorio', muebles: [
      { t: 'cama',       r: [0.68, 8.61, 2.58, 10.11], cara: 'O' },
      { t: 'buro',       r: [0.68, 7.92, 1.23, 8.49], cara: 'O' },
      { t: 'buro',       r: [0.68, 10.22, 1.23, 10.80], cara: 'O' },
      { t: 'escritorio', r: [2.79, 10.31, 4.37, 10.92], cara: 'S' },
      MURO_TELE,                                                                  // tele de la multiusos: el oso polar
      PUENTE,
      { t: 'cuadro',     r: [0.65, 8.82, 0.70, 9.90], cara: 'O', z0: 1.38, z1: 2.06 },
    ] },
    B: { nombre: 'Dos camas individuales', muebles: [
      { t: 'cama',    r: [0.68, 7.95, 2.58, 8.95], cara: 'O' },
      { t: 'cama',    r: [0.68, 9.80, 2.58, 10.80], cara: 'O' },
      { t: 'buro',    r: [0.68, 9.08, 1.23, 9.66], cara: 'O' },
      MURO_TELE, PUENTE,
      { t: 'cuadro',  r: [0.65, 9.00, 0.70, 9.74], cara: 'O', z0: 1.30, z1: 2.10 },
    ] },
    C: { nombre: 'Cama y cuna', muebles: [
      { t: 'cama',    r: [0.68, 8.05, 2.58, 9.55], cara: 'O' },
      { t: 'buro',    r: [0.68, 9.62, 1.23, 10.08], cara: 'O' },
      { t: 'cuna',    r: [0.68, 10.16, 1.98, 10.86], cara: 'S' },
      { t: 'sillon',  c: [3.38, 10.36], tam: [0.80, 0.78], rot: 215 },
      MURO_TELE, PUENTE,
      { t: 'cuadro',  r: [0.65, 8.26, 0.70, 9.34], cara: 'O', z0: 1.38, z1: 2.06 },
    ] },
    D: { nombre: 'Cuarto de bebés', muebles: [
      { t: 'cuna',    r: [0.68, 7.95, 1.98, 8.65], cara: 'N' },
      { t: 'cuna',    r: [0.68, 10.16, 1.98, 10.86], cara: 'S' },
      { t: 'tapete',  r: [1.30, 8.85, 3.30, 10.00] },
      { t: 'sillon',  c: [3.38, 10.36], tam: [0.80, 0.78], rot: 215 },
      { t: 'comoda',  r: [2.60, 7.82, 3.90, 8.30], cara: 'N' },
      MURO_TELE,
      { t: 'cuadro',  r: [0.65, 8.95, 0.70, 9.85], cara: 'O', z0: 1.30, z1: 2.00 },
    ] },
  },
};

// Núcleo del piso tipo (no se espeja: bicis al oeste, escalera al este)
export const NUCLEO = {
  cuartos: [
    { id: 'corredor', nombre: 'Corredor',         r: [5.80, 11.09, 11.05, 13.59], piso: 'porcelanato', cenefa: true },
    { id: 'bicis',    nombre: 'Biciparqueaderos', r: [0.80, 11.09, 4.15, 13.59],  piso: 'concreto', nota: 'Al fondo, el ducto eléctrico y el de red: tablero del piso, un medidor por departamento y la fibra' },
    { id: 'aseo',     nombre: 'Medidores y aseo', r: [4.20, 11.94, 5.69, 13.59],  piso: 'azulejo', nota: 'Una reductora y cuatro medidores por piso: cada departamento se cierra desde aquí, sin entrar' },
    { id: 'esc',      nombre: 'Escalera',         r: [11.15, 11.09, 16.08, 13.59], piso: 'concreto' },
  ],
  muros: [
    [4.15, 11.86, 4.20, 13.59], [4.76, 11.89, 5.74, 11.94], [5.69, 11.94, 5.80, 13.59],
    [0.80, 12.64, 1.55, 12.69], [1.50, 12.69, 1.55, 13.59],     // shut de basura
    [4.20, 12.85, 4.85, 12.90], [4.80, 12.90, 4.85, 13.59],     // ducto del núcleo: columnas de agua, drenaje y ventilación
  ],
  muebles: [
    { t: 'bicis',   r: [1.70, 12.70, 2.85, 13.55], cara: 'S' },                // el resto del muro es de los ductos eléctrico y de red
    { t: 'tarja',   r: [5.05, 13.02, 5.55, 13.57], cara: 'S' },
    { t: 'medidores', r: [4.20, 12.05, 4.34, 12.85], cara: 'O' },
    { t: 'extintor', r: [8.20, 11.10, 8.60, 11.25], cara: 'N' },
    { t: 'cuadroAyuda', r: [8.82, 11.09, 9.32, 11.13], cara: 'N' },             // el código QR para pedir ayuda, entre las dos puertas de servicio. Uno por piso
  ],
};
