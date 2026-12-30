// ─────────────────────────────────────────────────────────────────────────────
//  ANUNCIOS · lo que dice cada uno. De aquí salen las imágenes (herramientas/anuncios.mjs) y el tablero.
//  imagen: { foto, lado: 'cielo' pone el título sobre el cielo; x, y: qué parte de la foto se ve (0 a 100) }
//  Lo demás es para copiar y pegar en la plataforma de anuncios.
// ─────────────────────────────────────────────────────────────────────────────
const DESC = 'Pre registro gratis', BOTON = 'Más información';
export const ANUNCIOS = [
  { id: 'pronto-1-tu-ciudad', grupo: 'pronto', nombre: 'Próximamente en San Pedro', imagen: { foto: 'real-calle', lado: 'cielo', y: 60 }, grande: 'Próximamente en San Pedro', chico: 'Departamentos amueblados, con todo incluido en la renta.', accion: 'Pre registro gratis',
    texto: 'Una sola renta con luz, agua, internet y mantenimiento. El primer edificio va en Valle Oriente.', titulo: 'Próximamente en San Pedro', descripcion: DESC, boton: BOTON },
  { id: 'pronto-2-solicitalo', grupo: 'pronto', nombre: 'Solicítalo', imagen: { foto: 'real-noche', y: 45 }, grande: 'Solicítalo.', chico: 'Son 44 departamentos y la lista ya está abierta.', accion: 'Pedir información',
    texto: 'Un edificio de 44 departamentos amueblados, con todo en una sola renta. Pide información hoy.', titulo: 'Solicita tu departamento', descripcion: DESC, boton: 'Solicitar ahora' },
  { id: 'pronto-3-pre-registro', grupo: 'pronto', nombre: 'Pre registro abierto', imagen: { foto: 'parque', lado: 'cielo', y: 12 }, grande: 'El pre registro ya abrió', chico: 'Es gratis y no te compromete a nada.', accion: 'Pre registrarme',
    texto: 'Haz tu pre registro gratis, mira el brochure y todas las fotos, y sigue tu solicitud en línea.', titulo: 'Haz tu pre registro gratis', descripcion: 'Sin compromiso', boton: 'Registrarte' },

  { id: '1-todo-incluido', nombre: '1. Todo incluido', imagen: { foto: 'real-sala', x: 60, y: 60 }, grande: 'Un solo recibo.', chico: '$55,000 + IVA al mes con luz, agua, internet, mantenimiento y muebles.', accion: 'Pre registro gratis',
    texto: '¿Cuántos recibos pagas al mes? Aquí es uno: luz, agua, internet, mantenimiento y muebles.', titulo: 'Una sola renta, todo incluido', descripcion: 'Desde $55,000 + IVA', boton: BOTON },
  { id: '2-maletas', nombre: '2. Llega con tus maletas', imagen: { foto: 'real-recamara', x: 40, y: 60 }, grande: 'Llega con tus maletas. Nada más.', chico: 'Departamento de 88 m² completamente amueblado.', accion: 'Pre registro gratis',
    texto: 'Cama, sala, cocina, clósets y pantallas. Ya está todo puesto; tú traes tu ropa.', titulo: 'Amueblado y listo para vivir', descripcion: DESC, boton: BOTON },
  { id: '3-alberca', nombre: '3. Tu alberca', imagen: { foto: 'real-alberca', x: 45, y: 70 }, grande: 'Hoy la alberca es solo tuya.', chico: '18 horas de terraza privada en el rooftop, cada 11 días.', accion: 'Pre registro gratis',
    texto: 'Cada 11 días te toca una terraza del rooftop, 18 horas, para ti y para quien invites.', titulo: 'Un rooftop privado en tu renta', descripcion: DESC, boton: BOTON },
  { id: '4-gimnasio', nombre: '4. Gimnasio', imagen: { foto: 'gym', y: 80 }, grande: 'Deja de pagar el gimnasio.', chico: 'El tuyo está a un elevador y abre las 24 horas.', accion: 'Pre registro gratis',
    texto: 'Caminadoras, pesas, bicicletas y yoga en tu edificio, a cualquier hora. Ya viene en la renta.', titulo: 'Gimnasio 24/7 incluido', descripcion: DESC, boton: BOTON },
  { id: '5-oficina', nombre: '5. Tu oficina', imagen: { foto: 'workspace', y: 78, x: 60 }, grande: 'Tu oficina queda a un elevador.', chico: 'Work space, 3 salas de juntas y café en el mismo edificio.', accion: 'Pre registro gratis',
    texto: 'Trabaja sin tráfico: work space, salas de juntas y café en tu edificio. Todo se factura.', titulo: 'Vive y trabaja en un lugar', descripcion: DESC, boton: BOTON },
  { id: '6-amanecer', nombre: '6. El amanecer', imagen: { foto: 'amanecer', y: 40 }, grande: 'El amanecer se ve desde tu parque.', chico: 'Un parque elevado con bancas, columpios y árboles.', accion: 'Pre registro gratis',
    texto: 'Arriba de los departamentos hay un parque: un mirador al amanecer y otro al atardecer.', titulo: 'Un parque arriba de tu casa', descripcion: DESC, boton: BOTON },
  { id: '7-silencio', nombre: '7. Silencio', imagen: { foto: 'recamara-tele', y: 60 }, grande: 'Duerme aunque tu vecino no.', chico: '53 centímetros entre piso y techo, con capas que frenan pasos y voces.', accion: 'Pre registro gratis',
    texto: 'Lo diseñamos para dormir: piso flotante, losa maciza y muros macizos entre departamentos.', titulo: 'Diseñado para el silencio', descripcion: DESC, boton: BOTON },
  { id: '8-guardar', nombre: '8. Espacio para guardar', imagen: { foto: 'closet', y: 35 }, grande: 'Sí cabe.', chico: 'Clósets y muebles de piso a techo en todo el departamento.', accion: 'Pre registro gratis',
    texto: 'Ropa, maletas, zapatos, despensa. Los muebles llegan hasta el techo de 3 metros para que todo quepa.', titulo: 'Clósets de piso a techo', descripcion: DESC, boton: BOTON },
  { id: '9-mascotas', nombre: '9. Mascotas', imagen: { foto: 'jardin', y: 45 }, grande: 'Tu perro también se muda.', chico: 'Pet friendly, con jardín y bebederos arriba del edificio.', accion: 'Pre registro gratis',
    texto: 'Aquí tu mascota es bienvenida y tiene su propio jardín, con sombra y bebederos.', titulo: 'Pet friendly de verdad', descripcion: DESC, boton: BOTON },

  // ── Con cuadros del video en 4K. imagen: { t: segundo del video, x: centro de lo que se ve (0 a 100), estilo: foto · bloque · numero, mapa: lleva los créditos de los mapas; y, cerca: qué altura se ve y cuánto se acerca en la cuadrada y la horizontal }
  { id: 'v1-encuentra', grupo: 'video', nombre: 'Encuentra tu casa', imagen: { t: 12, x: 50, cerca: 1.3, estilo: 'foto', texto: 'arriba', mapa: true }, grande: 'Encuentra tu casa.', chico: 'Pista: es el edificio dorado. Valle Oriente, San Pedro.', accion: 'Pre registro gratis',
    texto: '¿Ya lo viste? Es el edificio dorado. 44 departamentos amueblados en Valle Oriente, con todo en una sola renta.', titulo: 'Encuentra tu casa en San Pedro', descripcion: DESC, boton: BOTON },
  { id: 'v2-atardecer', grupo: 'video', nombre: 'Sal temprano', imagen: { t: 29.4, x: 47, estilo: 'foto', texto: 'abajo', mapa: true }, grande: 'Vas a querer salir temprano.', chico: 'Arriba hay un mirador para ver caer la tarde.', accion: 'Pre registro gratis',
    texto: 'Un parque elevado con mirador al atardecer, a un elevador de tu puerta. Todo viene en la misma renta.', titulo: 'Un mirador arriba de tu casa', descripcion: DESC, boton: BOTON },
  { id: 'v3-plantas', grupo: 'video', nombre: 'El clima riega las plantas', imagen: { t: 41, x: 50, estilo: 'bloque', color: 'verde', mapa: true }, grande: 'Tu clima riega las plantas.', chico: 'El agua que gotea del aire acondicionado cuida las 8 cortinas verdes de la fachada.', accion: 'Conocer el edificio',
    texto: 'En verano, tu aire acondicionado gotea. Aquí esa agua riega las plantas de la fachada. Así está pensado todo el edificio.', titulo: 'Un edificio que no desperdicia', descripcion: DESC, boton: BOTON },
  { id: 'v4-rooftop', grupo: 'video', nombre: 'Nadie te gana el lugar', imagen: { t: 52.2, x: 52, estilo: 'numero', numero: '18 h', mapa: true }, grande: 'de rooftop solo para ti.', chico: 'Cada 11 días te toca. Aquí nadie te gana el lugar.', accion: 'Pre registro gratis',
    texto: 'Olvídate de la alberca llena. Cuando te toca, la terraza del rooftop es solo para ti y para quien invites.', titulo: 'Tu rooftop, sin desconocidos', descripcion: DESC, boton: BOTON },
  { id: 'v5-reunion', grupo: 'video', nombre: 'La reunión es arriba', imagen: { t: 54.4, x: 44, estilo: 'bloque', color: 'ladrillo', mapa: true }, grande: 'La reunión es en tu casa. Arriba.', chico: 'Pérgola, comedor y la ciudad enfrente.', accion: 'Pre registro gratis',
    texto: 'Invita a los tuyos al rooftop: pérgola, comedor y vista. Al día siguiente no tienes que limpiar tu sala.', titulo: 'Recibe a los tuyos en el rooftop', descripcion: DESC, boton: BOTON },
  { id: 'v6-luz', grupo: 'video', nombre: 'La luz prendida', imagen: { t: 61.3, x: 46, estilo: 'bloque', color: 'noche', mapa: true }, grande: 'Ya te dejamos la luz prendida.', chico: 'Amueblado y equipado. Nada más llegas.', accion: 'Pre registro gratis',
    texto: 'Sala, cocina, camas y clósets ya están puestos. Llegas con tu ropa y esa noche duermes en tu casa.', titulo: 'Nada más llegas', descripcion: DESC, boton: BOTON },
  { id: 'v7-siesta', grupo: 'video', nombre: 'La siesta', imagen: { t: 63.6, x: 68, estilo: 'bloque', color: 'naranja' }, grande: 'La siesta viene incluida.', chico: 'También la luz, el agua, el internet y el mantenimiento.', accion: 'Pre registro gratis',
    texto: 'Una sola renta con luz hasta 700 kWh, agua, internet, muebles y mantenimiento. Tú descansa.', titulo: 'Todo incluido, hasta la siesta', descripcion: DESC, boton: BOTON },
  { id: 'v8-receta', grupo: 'video', nombre: 'Trae la receta', imagen: { t: 69, x: 38, estilo: 'bloque', color: 'crema' }, grande: 'Tú nada más trae la receta.', chico: 'Isla, parrilla de inducción, horno y refrigerador. Ya está todo.', accion: 'Pre registro gratis',
    texto: 'La cocina ya está equipada, con una isla para que nadie se quede solo cocinando.', titulo: 'Una cocina lista para usarse', descripcion: DESC, boton: BOTON },
  { id: 'v9-elevador', grupo: 'video', nombre: 'El elevador abre en tu casa', imagen: { t: 100.1, x: 50, y: 100, cerca: 1.22, estilo: 'bloque', color: 'crema' }, grande: 'Este elevador abre en tu casa.', chico: 'Sin pasillos: llegas directo a tu propio lobby.', accion: 'Pre registro gratis',
    texto: 'Lo pides desde tu departamento y abre en tu lobby privado. Adentro hay banca, espejo y ganchos para tus bolsas.', titulo: 'Tu lobby privado', descripcion: DESC, boton: BOTON },
  { id: 'v10-18-estaciones', grupo: 'video', nombre: '18 estaciones', imagen: { t: 88.8, x: 46, estilo: 'numero', numero: '18', mapa: true }, grande: 'estaciones. Cero pretextos.', chico: 'El gimnasio está en tu edificio y no cierra.', accion: 'Pre registro gratis',
    texto: 'Sigue los números del 1 al 18. Pesas, trineo, anillos y poleas, a un elevador de tu puerta y a cualquier hora.', titulo: 'Un gimnasio que no cierra', descripcion: DESC, boton: BOTON },
  { id: 'v11-llegar', grupo: 'video', nombre: 'Así se siente llegar', imagen: { t: 109.8, x: 47, estilo: 'foto', texto: 'arriba' }, grande: 'Así se siente llegar.', chico: 'Arcos de ladrillo, luz cálida y alguien que te recibe.', accion: 'Pre registro gratis',
    texto: 'Hay casas a las que da gusto volver. Lobby, café, recepción y seguridad las 24 horas.', titulo: 'Da gusto volver a casa', descripcion: DESC, boton: BOTON },
  { id: 'v12-tu-luz', grupo: 'video', nombre: 'Falta prender la tuya', imagen: { t: 118, x: 49.5, estilo: 'numero', numero: '44', mapa: true }, grande: 'luces. Falta prender la tuya.', chico: 'Un departamento puede ser tu casa.', accion: 'Pedir información',
    texto: '44 departamentos amueblados en San Pedro, con todo en una sola renta. Pide información hoy.', titulo: 'Escoge tu departamento', descripcion: DESC, boton: 'Solicitar ahora' },
];

// ── Los 6 clips del video, con su sonido. Los corta y los rotula «npm run clips» (herramientas/clips.mjs) ──
//  de, a: segundos del video · x: [segundo, centro del encuadre de 0 a 100] · cambio: segundo en que entra la segunda frase · portada: segundo de la imagen fija · abajo: la frase va abajo
export const CLIPS = [
  { id: 'c1-encuentra', nombre: 'Encuentra tu casa', de: 9.5, a: 21.5, cambio: 15.867, cierra: 19.033, portada: 13, x: [[9.5, 44], [11, 48], [12, 51], [13, 54], [14, 55], [15, 54], [16, 52], [17, 49], [18, 47], [20, 49], [21.5, 50]],
    frases: ['¿Ya encontraste tu casa?', 'Es la dorada.'], texto: 'Baja desde el cielo de Monterrey hasta tu próxima casa, en Valle Oriente. 44 departamentos amueblados, con todo en una sola renta.', titulo: 'Tu próxima casa en San Pedro', descripcion: DESC, boton: BOTON },
  { id: 'c2-atardecer', nombre: 'Así cae la tarde', de: 25.833, a: 34.6, cambio: 29, cierra: 32.167, portada: 28.4, abajo: true, x: [[26, 48], [27, 46], [28.5, 46], [30, 52], [31.5, 55], [32.5, 54], [34.6, 51]],
    frases: ['Así cae la tarde en San Pedro.', 'Arriba hay un mirador para verla.'], texto: 'Un mirador al atardecer, a un elevador de tu puerta. Viene en la misma renta que la luz, el agua y el internet.', titulo: 'Un mirador arriba de tu casa', descripcion: DESC, boton: BOTON },
  { id: 'c3-rooftop', nombre: 'Vuelo al rooftop', de: 46.7, a: 57.1, cambio: 51.467, cierra: 54.633, portada: 54.2, x: [[47.2, 48], [48.75, 48], [50.25, 48], [51, 44], [51.75, 44], [52.5, 45], [53.25, 42], [54, 42], [54.75, 45], [55.5, 40], [56.25, 32], [57, 32]],
    frases: ['Alberca, pérgola y la ciudad.', 'Cada 11 días, 18\u00a0horas solo para ti.'], texto: 'Sin apartar camastros y sin desconocidos. Cuando te toca, la terraza del rooftop es tuya y de quien invites.', titulo: 'Tu rooftop privado', descripcion: DESC, boton: BOTON },
  { id: 'c4-asomate', nombre: 'Asómate a tu casa', de: 58, a: 73, cambio: 62.767, cierra: 70.733, portada: 60.6, x: [[58, 32], [59, 38], [60, 47], [61, 48], [62, 50], [63, 60], [64, 54], [64.6, 56], [65.1, 38], [65.8, 16], [66.4, 18], [67, 28], [68, 43], [69, 34], [70, 34], [71, 36], [72.4, 48]],
    frases: ['Asómate a tu casa.', 'Ya está amueblada.'], texto: 'Entramos por la ventana para que la conozcas: recámara, sala y cocina, ya puestas. Nada más llegas con tu ropa.', titulo: 'Amueblada y lista', descripcion: DESC, boton: BOTON },
  { id: 'c5-gimnasio', nombre: 'El gimnasio de tu edificio', de: 81.5, a: 91.7, cambio: 86.267, cierra: 89.433, portada: 88, x: [[81.5, 44], [82.2, 45], [82.7, 43], [83.5, 34], [84.25, 28], [85, 50], [85.75, 72], [86.5, 64], [87.25, 52], [88, 48], [88.75, 51], [89.5, 57], [90.25, 65], [91.3, 73]],
    frases: ['Se acabaron los pretextos.', '18 estaciones, abiertas 24/7.'], texto: 'El gimnasio está a un elevador de tu puerta y ya viene en tu renta. 18 estaciones, a la hora que quieras.', titulo: 'Un gimnasio que no cierra', descripcion: DESC, boton: BOTON },
  { id: 'c6-volver', nombre: 'Ya quieres volver', de: 104.867, a: 118.4, cambio: 109.633, cierra: 116, portada: 115, x: [[104, 56], [105, 52], [106, 55], [107, 52], [108, 52], [109, 49], [110, 47], [111, 50], [112, 51], [114, 49], [118.5, 50]],
    frases: ['Sales un rato…', '…y ya quieres\u00a0volver.'], texto: 'Hay casas a las que da gusto volver. 44 departamentos amueblados en San Pedro, con todo en una sola renta.', titulo: 'Da gusto volver a casa', descripcion: DESC, boton: 'Solicitar ahora' },
];
