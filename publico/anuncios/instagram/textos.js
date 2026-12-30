// ─────────────────────────────────────────────────────────────────────────────
//  INSTAGRAM · el perfil y las 30 publicaciones, en el orden en que se suben (la 1 es la primera).
//  El feed amanece: empieza de noche, con el edificio encendido, y termina a pleno sol. Se suben de tres en tres para que cuadren los renglones.
//  foto: { t: segundo del video en 4K, o de: foto del estudio; x: centro del encuadre (0 a 100); luz: cuánto se aclara; tira: qué tercio de la panorámica } · diseno: la pieza que dibuja herramientas/instagram.mjs
//  mapa: se ve la ciudad y el texto lleva los créditos. Instagram acepta hasta 5 hashtags por publicación.
// ─────────────────────────────────────────────────────────────────────────────
const SITIO = 'departamento.capitaltorreon.com';
export const PERFIL = {
  usuario: 'departamento.ideal', nombre: 'Departamento Ideal | Renta en San Pedro', categoria: 'Edificio de departamentos',
  bio: 'Una sola renta con todo incluido, mes a mes.\nAmueblado. 88 m². Valle Oriente.\nProyecto en diseño. Pre registro gratis:',
  sitio: SITIO, liga: `https://${SITIO}/?utm_source=instagram&utm_medium=perfil&utm_campaign=pre-registro`,
};
export const DESTACADAS = [['rooftop', 'Rooftop', [30, 12, 11, 9, 10]], ['depto', 'Tu depa', [27, 24, 26, 22, 20, 21, 7, 3]], ['gimnasio', 'Gimnasio', [16, 17, 18]], ['lobby', 'Lobby', [4, 5, 19]], ['renta', 'La renta', [25, 29, 6]], ['dudas', 'Dudas', [8, 20, 23, 29]]];
const LEGAL = 'Imagen ilustrativa. Proyecto en diseño.', MAPAS = ' Mapas: © OpenStreetMap, Overture, Google Open Buildings, Meta y WRI, Copernicus Sentinel-2, AWS Terrain Tiles.';
export const completo = (p) => `${p.texto}\n\n${LEGAL}${p.foto?.mapa || p.mapa ? MAPAS : ''}\n\n${p.tags.map((t) => '#' + t).join(' ')}`;
const D = 'DepartamentoIdeal', S = 'SanPedroGarzaGarcía', V = 'ValleOriente';

export const PUBLICACIONES = [
  { titulo: 'El edificio, encendido', foto: { t: 120, x: 50, mapa: true }, alt: 'El edificio de ladrillo completo al anochecer, con todas sus terrazas encendidas.',
    texto: 'Así se va a ver tu casa cuando vuelvas.\n\nSon 44 departamentos amueblados en Valle Oriente, San Pedro. Una sola renta, todo incluido y mes a mes.\n\nEstamos en diseño y te vamos a ir enseñando cada rincón. Quédate por aquí.', tags: [D, S, V, 'DepartamentosEnRenta', 'Monterrey'] },
  { titulo: 'Hola, San Pedro', diseno: 'hola', alt: 'Arcos de colores sobre fondo ladrillo con el texto «Hola, San Pedro».',
    texto: 'Hola. Somos Departamento Ideal.\n\nNos hicimos una pregunta: ¿por qué rentar tiene que ser tan complicado? El recibo de la luz, el del gas, el internet, los muebles, el gimnasio aparte.\n\nAsí que diseñamos un edificio donde todo eso ya viene en la renta. Tú nada más llegas.\n\n¿Qué es lo que más te cansa de rentar? Cuéntanos en los comentarios.', tags: [D, S, 'RentaEnMonterrey', 'VivirEnSanPedro', V] },
  { titulo: 'La cama ya está tendida', foto: { t: 63, x: 75 }, alt: 'Recámara de noche con cabecera iluminada, lámpara encendida y cojines verde y azul.',
    texto: 'La primera noche en casa nueva casi siempre es en un colchón, entre cajas.\n\nAquí no. La cama ya está puesta, la lámpara en su buró y los clósets vacíos, esperando tu ropa.\n\nLlegas con tus maletas y esa misma noche duermes en tu casa.', tags: [D, 'DepartamentoAmueblado', 'Recámara', S, 'DiseñoDeInteriores'] },

  { titulo: 'La entrada', foto: { t: 109, x: 50 }, alt: 'Arco de ladrillo de la entrada al anochecer, con el lobby encendido detrás del cristal.',
    texto: 'Hay casas a las que da gusto volver.\n\nArcos de ladrillo, luz cálida y alguien en la recepción que te recibe a ti y a tus visitas.\n\nEl ladrillo va a la vista: con los años se ve mejor.', tags: [D, 'Arquitectura', 'Ladrillo', S, 'ArquitecturaMexicana'] },
  { titulo: 'El lobby', foto: { t: 105.6, x: 62 }, alt: 'Lobby con sillones claros, sillas de madera y lámparas redondas en el techo.',
    texto: 'El lobby es la sala que no tienes que limpiar.\n\nPara esperar a alguien, platicar un rato o recibir a quien todavía no quieres subir.\n\nY cuando subes, el elevador abre directo en tu propio lobby. Sin pasillos.', tags: [D, 'Lobby', 'DiseñoDeInteriores', V, S] },
  { titulo: '44 luces', diseno: 'luces', alt: 'Dibujo de un edificio con 44 ventanas; todas encendidas menos una, con el texto «44 luces. Falta la tuya».',
    texto: '11 pisos. 4 departamentos por piso. 44 luces.\n\nFalta prender la tuya.\n\nEl pre registro es gratis y no te compromete a nada. La liga está en el perfil.', tags: [D, 'DepartamentosEnRenta', S, V, 'RentaEnMonterrey'] },

  { titulo: 'Ya te dejamos la luz prendida', foto: { t: 61.3, x: 46, luz: 1.25 }, alt: 'Terraza de un departamento con celosías de madera y la luz de la recámara encendida.',
    texto: 'Ya te dejamos la luz prendida.\n\nLas celosías de madera se recorren: ábrelas cuando quieras la vista y ciérralas cuando quieras estar a solas.\n\nTu terraza, tu horario.', tags: [D, 'Terraza', 'Celosía', 'Arquitectura', S] },
  { titulo: 'Diseñado para el silencio', diseno: 'silencio', alt: 'Corte del piso entre dos departamentos, con sus seis capas, y el texto «Duerme aunque tu vecino no».',
    texto: 'Duerme aunque tu vecino no.\n\nEntre tu techo y el piso de arriba hay 53 centímetros:\n\n1. Piso de madera\n2. Firme que no toca la losa\n3. Manta que frena los pasos\n4. Losa de concreto de 25 cm\n5. Lana que absorbe las voces\n6. Plafón colgado con resortes\n\nGuárdalo para la próxima vez que oigas tacones a medianoche.', tags: [D, 'Arquitectura', 'AislamientoAcústico', 'Interiorismo', S] },
  { titulo: 'La mesa está puesta', foto: { de: 'real-terraza', x: 41, luz: 1.15 }, alt: 'Terraza del rooftop con mesa larga, pérgola de madera con focos y la sierra al fondo.',
    texto: 'La cena es en tu casa. Arriba.\n\nMesa larga, pérgola, focos y la sierra enfrente. Cuando te toca, esta terraza del rooftop es solo para ti y para quien invites.\n\n¿A quién sentarías en esta mesa? Etiquétalo.', tags: [D, 'Rooftop', 'TerrazaConVista', S, 'Monterrey'] },

  { titulo: '18 horas solo para ti', diseno: 'horas', alt: 'Texto grande «18 h de rooftop, solo para ti» sobre naranja, con once soles y uno encendido.',
    texto: '18 horas de rooftop, solo para ti.\n\nFunciona así: cada 11 días te toca una terraza privada. Nadie te gana el lugar y no la compartes con desconocidos.\n\nTres tienen alberca con agua templada. La cuarta tiene columpios y mesa larga, viendo al atardecer.\n\nYa viene en la renta.', tags: [D, 'Rooftop', 'AlbercaPrivada', S, 'RentaEnMonterrey'] },
  { titulo: 'La pérgola', foto: { t: 54.4, x: 45, mapa: true }, alt: 'Pérgola de madera del rooftop con sala y comedor, la alberca al frente y las torres de Valle Oriente.',
    texto: 'Sala, comedor, alberca y la ciudad enfrente.\n\nAl día siguiente no tienes que limpiar tu casa: la reunión fue arriba.', tags: [D, 'Pérgola', 'Rooftop', V, 'AtardecerEnMonterrey'] },
  { titulo: 'La alberca desde el aire', foto: { t: 51.5, x: 48, mapa: true }, alt: 'El rooftop visto desde el aire con sol de tarde: alberca, pérgolas y los arcos del parque elevado.',
    texto: 'Alberca de 5.60 por 2.80 metros. Agua a la temperatura que tú elijas.\n\nLa orilla es una barra: quien está adentro y quien está afuera platican a la misma altura.\n\n¿Adentro o afuera?', tags: [D, 'AlbercaEnRooftop', 'Arquitectura', S, 'Monterrey'] },

  { titulo: 'Atardecer, 1 de 3', foto: { t: 30, tira: 2, mapa: true }, alt: 'Atardecer sobre San Pedro: sombras largas y torres a contraluz. Tercera parte de una panorámica.',
    texto: 'La hora en que todo San Pedro se pone dorado.\n\nEsta foto es una de tres. En nuestro perfil se ven juntas.', tags: [D, 'AtardecerEnMonterrey', S, V, 'NuevoLeón'] },
  { titulo: 'Atardecer, 2 de 3', foto: { t: 30, tira: 1, mapa: true }, alt: 'El edificio al atardecer con sus cortinas de plantas en la fachada. Parte central de una panorámica.',
    texto: 'Aquí va tu casa.\n\nValle Oriente, San Pedro Garza García. Arriba del edificio hay un parque con dos miradores: uno para ver salir el sol y otro para despedirlo.\n\n¿Tú eres de amaneceres o de atardeceres?', tags: [D, V, S, 'AtardecerEnMonterrey', 'Arquitectura'] },
  { titulo: 'Atardecer, 3 de 3', foto: { t: 30, tira: 0, mapa: true }, alt: 'Atardecer sobre Valle Oriente con las torres entre la bruma dorada. Primera parte de una panorámica.',
    texto: 'Baja el sol, baja el ruido, baja el ritmo.\n\nEntra a nuestro perfil para ver la panorámica completa.', tags: [D, V, 'AtardecerEnMonterrey', S, 'FotografíaUrbana'] },

  { titulo: 'El gimnasio', foto: { t: 88.5, x: 48, mapa: true }, alt: 'Gimnasio con pista verde de trineo, espalderas de madera y un ventanal en arco hacia la ciudad.',
    texto: 'Se acabaron los pretextos.\n\nEl gimnasio está a un elevador de tu puerta y no cierra. A las 6 de la mañana o a las 11 de la noche, con vista a la ciudad.\n\nY no se paga aparte.', tags: [D, 'Gimnasio', 'GimnasioEnCasa', S, 'VidaSana'] },
  { titulo: '18 estaciones', diseno: 'estaciones', alt: 'Círculo de 18 números sobre fondo ladrillo, con el 1 encendido y el texto «18 estaciones».',
    texto: 'Empieza en el 1 y termina en el 18.\n\nPesas, trineo, anillos, poleas, bicicletas y yoga. Cada estación tiene su número en la pared, así que no tienes que pensar qué sigue.\n\n¿Cuántas aguantas?', tags: [D, 'Gimnasio', 'EntrenamientoFuncional', 'Rutina', S] },
  { titulo: 'La sala de yoga', foto: { de: 'yoga', x: 41 }, alt: 'Sala de yoga con duela de madera, muro de ladrillo y tres tapetes verdes.',
    texto: 'Inhala.\n\nDuela, ladrillo y luz suave. Hay dos zonas de yoga: una con espejo y ventanal de piso a techo, y esta, más recogida.\n\nExhala.', tags: [D, 'Yoga', 'Bienestar', S, 'YogaMonterrey'] },

  { titulo: 'Llegando a casa', foto: { de: 'real-llegada', x: 50 }, alt: 'El edificio de día desde el jardín, con sus arcos de ladrillo y terrazas con celosías.',
    texto: 'Primero el jardín, luego los arcos, luego tu casa.\n\nAquí tu perro también se muda: hay sombra, jardín y bebederos arriba del edificio.\n\nCuéntanos cómo se llama el tuyo.', tags: [D, 'PetFriendly', 'Arquitectura', S, V] },
  { titulo: 'La segunda recámara', foto: { de: 'real-multiusos', x: 70 }, alt: 'Segunda recámara con cama, cabecera acolchada, muro de ladrillo y clósets altos.',
    texto: 'La segunda recámara cambia según quién llega.\n\nA. Cama y escritorio, para trabajar en casa o recibir visitas\nB. Dos camas individuales\nC. Cama y cuna\nD. Cuarto de bebés\n\n¿Cuál sería la tuya: A, B, C o D?', tags: [D, 'DiseñoDeInteriores', 'Recámara', 'DepartamentoAmueblado', S] },
  { titulo: '88 metros bien pensados', diseno: 'plano', alt: 'Plano amueblado del departamento con el texto «88 m²».',
    texto: '88 metros, y todos sirven.\n\nDos recámaras, dos baños y medio, cocina con isla, terraza y techos de 3 metros. Los clósets llegan hasta arriba, para que todo quepa.\n\nGuarda este plano y ve imaginando dónde va cada cosa. Los muebles ya los pusimos nosotros.', tags: [D, 'PlanoArquitectónico', 'DepartamentoAmueblado', 'Interiorismo', S] },

  { titulo: 'La vista desde la cama', foto: { de: 'real-vista', x: 30 }, alt: 'Vista desde la cama hacia el ventanal con celosías y la sierra, con sol de mañana.',
    texto: 'Cinco minutos más.\n\nAsí se ve la sierra desde la cama. Si quieres dormir otro rato, recorres las celosías; si no, ya empezó el día.', tags: [D, 'VistaALaMontaña', 'Recámara', S, 'BuenosDias'] },
  { titulo: 'Tu clima riega las plantas', diseno: 'plantas', mapa: true, alt: 'Foto de la fachada con cortinas de plantas dentro de un arco, sobre verde, con el texto «Tu clima riega las plantas».',
    texto: 'En verano, tu aire acondicionado gotea. En casi todos lados esa agua se tira.\n\nAquí baja por la fachada y riega 8 cortinas de plantas, de piso a piso.\n\nTú prendes el clima. El edificio se pone verde.', tags: [D, 'ArquitecturaSustentable', 'JardínVertical', 'CuidadoDelAgua', S] },
  { titulo: 'La cocina', foto: { de: 'real-cocina', x: 60 }, alt: 'Cocina de nogal con isla de cuarzo, lámparas negras y un frutero con naranjas.',
    texto: 'Tú nada más trae la receta.\n\nIsla, parrilla de inducción, horno y refrigerador. Todo está puesto, y quien cocina no se queda solo: la isla da a la sala.\n\n¿Qué sería lo primero que cocinarías aquí?', tags: [D, 'CocinaConIsla', 'DiseñoDeInteriores', 'Cocina', S] },

  { titulo: 'Un solo recibo', diseno: 'recibo', alt: 'Dibujo de un recibo con luz, agua, internet, mantenimiento, muebles y gimnasio incluidos; total $55,000 más IVA al mes.',
    texto: '¿Cuántos recibos pagas al mes? Aquí es uno.\n\n$55,000 + IVA al mes, con:\n\n• Luz, hasta 700 kWh\n• Agua e internet\n• Mantenimiento y seguridad 24/7\n• Muebles\n• Gimnasio, work space y rooftop\n• Lugar de estacionamiento\n\nY todo se factura. Pre registro gratis en la liga del perfil.', tags: [D, 'TodoIncluido', 'RentaEnMonterrey', S, 'DepartamentosEnRenta'] },
  { titulo: 'La recámara', foto: { de: 'real-recamara', x: 36 }, alt: 'Recámara principal con sol entrando por las celosías, cama con cobija color ladrillo y la ciudad al fondo.',
    texto: 'Domingo, 9 de la mañana, ningún plan.\n\nAsí entra el sol en la recámara principal.', tags: [D, 'Recámara', 'LuzNatural', 'DiseñoDeInteriores', S] },
  { titulo: 'La sala', foto: { de: 'real-sala', x: 62 }, alt: 'Sala con sillón claro, cojines naranja y azul, y la cocina con isla al fondo, con luz de tarde.',
    texto: 'Lo primero que ves al llegar.\n\nNogal, roble, un buen sillón y el sol haciendo rayas en el muro. No falta nada, así que lo único que tienes que decidir es dónde te sientas.', tags: [D, 'Sala', 'Interiorismo', 'DepartamentoAmueblado', S] },

  { titulo: 'El edificio de día', foto: { de: 'real-calle', x: 50 }, alt: 'El edificio de ladrillo de día, con cielo azul y una palmera.',
    texto: '44 departamentos, un parque elevado y cuatro terrazas en el rooftop.\n\nAsí se va a ver desde la calle.\n\n¿Qué te gustaría conocer por dentro? Lo enseñamos en la próxima.', tags: [D, 'Arquitectura', S, V, 'ArquitecturaMexicana'] },
  { titulo: 'Vive libre', diseno: 'lema', alt: 'Un sol naranja que sale detrás de arcos de ladrillo, con el texto «Vive libre. Muévete cuando quieras».',
    texto: 'Vive libre. Muévete cuando quieras.\n\nLa renta va mes a mes, sin plazo forzoso. En la app eliges hasta cuándo te quedas.\n\nTe quedas porque te gusta, no porque lo firmaste.', tags: [D, 'RentaMesAMes', 'VivirEnSanPedro', 'RentaEnMonterrey', S] },
  { titulo: 'La alberca y la sierra', foto: { de: 'real-alberca', x: 43, luz: 1.22 }, alt: 'Alberca del rooftop con agua azul y la sierra de Monterrey al fondo, a pleno sol.',
    texto: 'Hoy la alberca es solo tuya.\n\nAgua templada, la sierra enfrente y nadie que te gane el lugar.\n\nEl pre registro ya abrió. Es gratis y no te compromete a nada: la liga está en el perfil.', tags: [D, 'Rooftop', 'AlbercaConVista', S, 'Monterrey'] },
].map((p, i) => ({ n: i + 1, id: String(i + 1).padStart(2, '0'), ...p }));
