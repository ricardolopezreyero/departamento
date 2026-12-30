// ─────────────────────────────────────────────────────────────────────────────
//  INSTAGRAM · el perfil, la línea de imagen y las 90 publicaciones, en el orden en que se suben (la 1 es la primera).
//  Van en seis capítulos. Se suben de tres en tres para que cuadren los renglones; desde la 31, cada cuarta publicación es un diseño y en la cuadrícula hacen una diagonal.
//  foto: { t: segundo del video en 4K, o de: foto del estudio (las «ig-…» se hicieron para esta cuenta); x: centro del encuadre (0 a 100); luz: cuánto se aclara; tira: qué tercio de la panorámica } · diseno: la pieza que dibuja herramientas/instagram.mjs
//  mapa: se ve la ciudad y el texto lleva los créditos. Instagram acepta hasta 5 hashtags por publicación.
// ─────────────────────────────────────────────────────────────────────────────
const SITIO = 'departamento.capitaltorreon.com';
export const PERFIL = {
  usuario: 'departamento.ideal', nombre: 'Departamento Ideal | Renta en San Pedro', categoria: 'Edificio de departamentos',
  bio: 'Una sola renta con todo incluido, mes a mes.\nAmueblado. 88 m². Valle Oriente.\nProyecto en diseño. Pre registro gratis:',
  sitio: SITIO, liga: `https://${SITIO}/?utm_source=instagram&utm_medium=perfil&utm_campaign=pre-registro`,
};
export const DESTACADAS = [['rooftop', 'Rooftop', [86, 62, 70, 71, 67, 82, 30, 12, 9, 10]], ['depto', 'Tu depa', [87, 78, 35, 38, 54, 43, 32, 27, 24, 21]], ['gimnasio', 'Gimnasio', [16, 17, 18]], ['lobby', 'Lobby', [83, 55, 57, 58, 59, 72, 5]], ['renta', 'La renta', [25, 84, 29, 36]], ['dudas', 'Dudas', [76, 8, 44, 48, 60, 80, 20, 23]]];
export const CAPITULOS = [['El edificio se presenta', 1, 30], ['Tu departamento', 31, 42], ['Hecho para durar', 43, 54], ['Un día aquí', 55, 66], ['La noche', 67, 78], ['Estás en tu casa', 79, 90]];
// La línea de imagen: con esto se hacen las que sigan, aunque las haga otra persona.
export const LINEA = {
  idea: 'Estás en tu casa.',
  colores: [['Ladrillo', '#8f3f26'], ['Naranja', '#f7931a'], ['Crema', '#f4ede2'], ['Noche', '#14213d'], ['Verde', '#1d4632'], ['Tinta', '#14171f']],
  reglas: [
    ['Fotos', 'Parecen foto, nunca dibujo. Luz de sol bajo o de lámpara, madera, ladrillo y algo que alguien acaba de usar. Sin texto encima.'],
    ['Diseños', 'Un color de fondo, una idea y un dibujo sencillo. El arco se repite, porque es del edificio. Títulos en Space Grotesk y lo demás en Inter.'],
    ['Ritmo', 'Tres fotos y un diseño, siempre. Así los diseños hacen una diagonal en la cuadrícula.'],
    ['Voz', 'Hablamos de tú, corto y con humor. Primero la vida, luego el dato. Una idea por publicación.'],
    ['Datos', 'Solo lo que está en el proyecto. Nada de «lujo», «exclusivo» ni «últimos lugares». No inventamos vecinos ni opiniones.'],
    ['Cierre', 'Una de cada cuatro invita a contestar. El precio y el pre registro salen poco: más o menos en una de cada quince.'],
  ],
};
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
    texto: 'Cinco minutos más.\n\nAsí se ve la sierra desde la cama. Si quieres dormir otro rato, recorres las celosías; si no, ya empezó el día.', tags: [D, 'VistaALaMontaña', 'Recámara', S, 'BuenosDías'] },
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

  // ── Tu departamento ──
  { titulo: 'El frutero', foto: { de: 'ig-frutero', luz: 1.12 }, alt: 'Frutero con naranjas y manzanas sobre la isla clara de la cocina.',
    texto: 'Las naranjas las pones tú.\n\nLa isla, el refrigerador, la parrilla y el horno ya están puestos.\n\n¿Qué es lo que nunca falta en tu cocina?', tags: [D, 'Cocina', 'CocinaConIsla', 'DepartamentoAmueblado', S] },
  { titulo: 'Lo único que traes', diseno: 'maleta', alt: 'Lista tachada con cama, sofá, escritorio, refrigerador e internet; al final, sin tachar, «Tu ropa».',
    texto: 'Lista para mudarte:\n\nLa cama ya está.\nEl sofá ya está.\nEl escritorio, el refrigerador y el internet, también.\n\nTe falta doblar tu ropa.\n\nMándaselo a quien odia las mudanzas.', tags: [D, 'DepartamentoAmueblado', 'Mudanza', 'RentaEnMonterrey', S] },
  { titulo: 'Sol en la almohada', foto: { de: 'ig-cojines' }, alt: 'Cama con cojines verde y azul, muro de ladrillo y sombras de la celosía sobre las sábanas.',
    texto: 'El sol entra por la celosía y dibuja en las sábanas.\n\nEl dibujo cambia con la hora. Si quieres dormir más, la recorres y ya.', tags: [D, 'Recámara', 'LuzNatural', 'Celosía', 'Interiorismo'] },

  { titulo: 'Tres lámparas', foto: { de: 'ig-campanas', luz: 1.15 }, alt: 'Tres lámparas negras con interior dorado colgadas sobre la isla, con una olla y un frutero.',
    texto: 'Tres lámparas, una olla y alguien platicando del otro lado de la isla.\n\nAsí se pasan las mejores noches entre semana.', tags: [D, 'Iluminación', 'CocinaConIsla', 'DiseñoDeInteriores', S] },
  { titulo: 'El mejor lugar de la casa', foto: { de: 'ig-isla' }, alt: 'Isla de cocina con bancos color ladrillo y rayas de sol sobre los muebles de roble.',
    texto: 'En toda reunión hay una sala vacía y una cocina llena.\n\nPor eso la isla tiene bancos y está abierta a la sala: que nadie se quede cocinando solo.\n\nEtiqueta a quien siempre termina en la cocina.', tags: [D, 'CocinaConIsla', 'Interiorismo', 'Cocina', S] },
  { titulo: 'Sin gas', diseno: 'gas', alt: 'Cuatro círculos de una parrilla de inducción sobre negro, uno encendido en naranja, con el texto «Aquí no pasa el del gas».',
    texto: 'Aquí no pasa el del gas.\n\nTu cocina es de inducción: calienta la olla, no el vidrio, y se apaga sola cuando la quitas. Sin tanque, sin flama y sin quedarte a media receta.\n\nY la luz ya viene en la renta, hasta 700 kWh al mes.', tags: [D, 'CocinaDeInducción', 'TodoIncluido', 'Cocina', S] },

  { titulo: 'Tu escritorio', foto: { de: 'ig-escritorio' }, alt: 'Escritorio de roble junto al ventanal con celosía, pantalla, lámpara y silla.',
    texto: 'Lunes, 8:59.\n\nDe la cama al escritorio hay tres pasos, y enfrente tienes ventana.\n\nSi un día quieres cambiar de aire, el work space está a un elevador.', tags: [D, 'HomeOffice', 'Escritorio', 'LuzNatural', S] },
  { titulo: 'La cama', foto: { de: 'ig-cama' }, alt: 'Cama con cabecera acolchada, cobija color ladrillo, dos lámparas y muro de ladrillo con rayas de sol.',
    texto: 'Ladrillo atrás, sol a un lado y el teléfono lejos.\n\nArriba de la cabecera hay gabinetes hasta el techo, y abajo de la cama, cajones. Todo se guarda y nada estorba.', tags: [D, 'Recámara', 'DiseñoDeInteriores', 'Ladrillo', S] },
  { titulo: 'El sillón verde', foto: { de: 'ig-sillon' }, alt: 'Sillón verde con brazos de madera y rayas de sol sobre los muebles de nogal.',
    texto: 'Todas las casas tienen un sillón favorito.\n\nEste ya te está esperando, con el sol de la tarde y un libro que no has terminado.\n\n¿Cuál estás leyendo?', tags: [D, 'Sala', 'Interiorismo', 'LuzNatural', S] },

  { titulo: 'Tus cuadros', diseno: 'cuadros', alt: 'Cinco cuadros con degradados de colores sobre verde, con el texto «Tus cuadros se mudan contigo».',
    texto: 'Tus cuadros se mudan contigo.\n\nCada departamento tiene cinco cuadros digitales. La idea es que la obra sea tuya: si un día cambias de departamento, llega contigo.\n\nSin clavos y sin hoyos en la pared.\n\n¿Qué pondrías en la sala?', tags: [D, 'ArteEnCasa', 'Interiorismo', 'DepartamentoAmueblado', S] },
  { titulo: 'El sofá', foto: { de: 'ig-sofa', luz: 1.15 }, alt: 'Sofá claro con cojines naranja, azul y verde, y un cuadro de tonos pastel arriba.',
    texto: 'Caben tres sentados. O uno, acostado, un domingo.\n\nNo juzgamos.', tags: [D, 'Sala', 'DiseñoDeInteriores', 'DomingoEnCasa', S] },
  { titulo: 'El buró', foto: { de: 'ig-buro' }, alt: 'Buró de roble con lámpara blanca encendida, un libro, un teléfono y un vaso.',
    texto: 'Un libro, un vaso de agua y la luz justa para leer.\n\nLos detalles chicos son los que hacen que un lugar se sienta tuyo desde la primera noche.', tags: [D, 'Recámara', 'Detalles', 'Interiorismo', S] },

  // ── Hecho para durar ──
  { titulo: 'El clóset', foto: { de: 'ig-closet' }, alt: 'Clóset de madera de piso a techo en esquina, con jaladeras largas y sol sobre las puertas.',
    texto: 'De piso a techo, sin hueco para el polvo.\n\nLa ropa de diario, a la mano. Las maletas y las cobijas, hasta arriba. Y al abrirlo se prende la luz.\n\nSí cabe. Todo.', tags: [D, 'Clóset', 'Organización', 'DiseñoDeInteriores', S] },
  { titulo: '9 segundos', diseno: 'segundos', alt: 'Un 9 enorme sobre color ladrillo con gotas de agua, y el texto «segundos y sale caliente».',
    texto: 'Abres la llave y cuentas: uno, dos, tres.\n\nEl agua caliente siempre está dando vueltas por el edificio, así que en unos 9 segundos ya llegó a la regadera más lejana.\n\nNo hay boiler que prender ni cubeta que llenar mientras esperas.', tags: [D, 'Ingeniería', 'CuidadoDelAgua', 'Arquitectura', S] },
  { titulo: 'El baño', foto: { de: 'ig-lavabo' }, alt: 'Lavabo redondo sobre cubierta clara, muebles de madera y espejo que refleja la recámara.',
    texto: 'Dos baños y medio.\n\nTraducción: nadie toca la puerta a las 7:15 de la mañana.', tags: [D, 'BañoModerno', 'Interiorismo', 'DepartamentoAmueblado', S] },

  { titulo: 'La tarja', foto: { de: 'ig-tarja', luz: 1.12 }, alt: 'Tarja doble con llave oscura, tetera de acero y muebles de nogal con luz bajo el gabinete.',
    texto: 'Doble tarja, luz bajo el gabinete y agua para el café.\n\nLas cocinas bonitas se notan cuando las usas, no cuando las ves.', tags: [D, 'Cocina', 'DiseñoDeInteriores', 'CaféEnCasa', S] },
  { titulo: 'Ladrillo que respira', foto: { de: 'ig-julietas' }, alt: 'Celosía de ladrillo de piso a techo entre dos cortinas de plantas en el costado del edificio.',
    texto: 'Al centro, ladrillo acomodado en celosía: deja pasar la luz sin enseñar lo de adentro.\n\nA los lados, plantas que se riegan con el agua del clima.\n\nEs el costado del edificio. También merecía ser bonito.', tags: [D, 'Ladrillo', 'JardínVertical', 'ArquitecturaMexicana', S] },
  { titulo: '5 días de agua', diseno: 'agua', alt: 'Cinco franjas de agua en tonos azules, del día 1 al día 5, con el texto «5 días de agua, aunque no llegue».',
    texto: 'En Monterrey todos nos acordamos de cuando no había agua.\n\nPor eso la cisterna está calculada para cinco días con el edificio lleno y sin recibir una gota.\n\nAdemás está dividida en dos: una se lava mientras la otra trabaja. Tú ni te enteras.', tags: [D, 'CuidadoDelAgua', 'Monterrey', 'Ingeniería', S] },

  { titulo: 'Un arco', foto: { de: 'ig-arco-uno' }, alt: 'Arco de ladrillo con marco de cantera y ventana, bajo una terraza con barandal.',
    texto: 'Un arco no necesita explicación.\n\nLleva miles de años de moda.', tags: [D, 'Arquitectura', 'Ladrillo', 'Arcos', 'ArquitecturaMexicana'] },
  { titulo: 'Cada quien su celosía', foto: { de: 'ig-celosias' }, alt: 'Fachada de ladrillo con terrazas y celosías de madera abiertas en distintas posiciones.',
    texto: 'Unas abiertas, otras a la mitad, otras cerradas.\n\nNadie se puso de acuerdo, y así se ve mejor. La fachada la van a dibujar los vecinos todos los días.', tags: [D, 'Celosía', 'Arquitectura', 'Fachada', S] },
  { titulo: 'Mira hacia arriba', foto: { de: 'ig-abajo' }, alt: 'El edificio visto desde abajo, con arcos de ladrillo, terrazas y cielo azul.',
    texto: 'Lobby, amenidades, 11 pisos de departamentos, un parque y un rooftop.\n\nUno de esos pisos puede ser el tuyo. ¿Cuál escogerías: abajo, en medio o hasta arriba?', tags: [D, 'Arquitectura', V, S, 'ArquitecturaMexicana'] },

  { titulo: 'Materiales', diseno: 'materiales', alt: 'Cuatro arcos con los materiales del edificio: ladrillo, cantera, roble y nogal.',
    texto: 'Ladrillo. Cantera. Roble. Nogal.\n\nEscogimos materiales que no pasan de moda y que con los años se ven mejor.\n\nQueremos que este edificio te guste en la foto de hoy y también en la de dentro de treinta años.', tags: [D, 'Materiales', 'Ladrillo', 'Cantera', 'Arquitectura'] },
  { titulo: 'La mesa de centro', foto: { de: 'ig-mesa-centro', luz: 1.05 }, alt: 'Mesa de centro de madera con una taza naranja, un florero, libros y el control; al fondo, el sofá.',
    texto: 'El café, el libro, el control.\n\nUna tarde completa cabe en una mesa.', tags: [D, 'Sala', 'TardeEnCasa', 'Interiorismo', S] },
  { titulo: 'Tu terraza', foto: { de: 'ig-celosia', mapa: true }, alt: 'La terraza vista desde la recámara: silla, mesita redonda, celosías de madera y la sierra al fondo.',
    texto: 'Una silla, una mesita y la sierra enfrente.\n\nEsta no se aparta ni se comparte. Es la terraza de tu departamento y es tuya todos los días.', tags: [D, 'Terraza', 'Celosía', 'TardeEnCasa', S] },

  // ── Un día aquí ──
  { titulo: 'El café de abajo', foto: { de: 'ig-cafe-mesa' }, alt: 'Café del edificio con sillas naranja y verde y ventanales hacia el jardín.',
    texto: 'El primer café del día, con vista al jardín y sin sacar el coche.\n\nEn el lobby hay ocho mesas. La tuya puede ser la de la ventana.', tags: [D, 'Café', 'CaféMonterrey', V, S] },
  { titulo: '¿Arriba o abajo?', diseno: 'cafe', alt: 'Taza de café vista desde arriba, entre naranja y azul, con la pregunta «¿Arriba, en tu terraza, o abajo, en el café?».',
    texto: 'Pregunta seria: ¿el primer café del día va arriba, en tu terraza, o abajo, en el café del lobby?\n\nVota en los comentarios: ARRIBA o ABAJO.', tags: [D, 'Café', 'AmantesDelCafé', S, 'Monterrey'] },
  { titulo: 'La sobremesa', foto: { de: 'ig-cafe-ventana' }, alt: 'Interior del café con piso de madera, muro de ladrillo al fondo y sillas de colores.',
    texto: 'Bajaste por un café de diez minutos.\n\nEso fue hace dos horas.', tags: [D, 'Sobremesa', 'Café', 'DiseñoDeInteriores', S] },

  { titulo: 'El work space', foto: { de: 'ig-work' }, alt: 'Área de trabajo con mesas largas de madera, mamparas verdes y lámparas negras.',
    texto: 'Tu oficina, sin salir de casa y sin trabajar en pijama. O en pijama, también se puede.\n\nTres mesas largas, contactos en cada lugar y un librero para cuando la pantalla cansa.\n\nNo se paga aparte: ya viene en la renta.', tags: [D, 'Coworking', 'HomeOffice', 'TrabajoRemoto', S] },
  { titulo: 'La sala de juntas', foto: { de: 'ig-juntas', luz: 1.3 }, alt: 'Sala de juntas con mesa de madera, sillas grises, lámpara colgante y muro de ladrillo.',
    texto: '«Perdón, estaba en mute.»\n\nPara las juntas que sí importan hay tres salas con puerta que cierra. Recibes a tu cliente abajo y tu casa se queda como tu casa.', tags: [D, 'SalaDeJuntas', 'Negocios', V, S] },
  { titulo: 'Tu bici', diseno: 'bici', alt: 'Dibujo de una bicicleta sobre naranja con el texto «Tu bici también tiene su cuarto».',
    texto: 'Tu bici también tiene su cuarto.\n\nHay uno en cada piso, con contactos por si la tuya es eléctrica.\n\nAsí no vive en tu terraza ni pasa con lodo por la sala.', tags: [D, 'Bicicleta', 'MovilidadUrbana', S, 'CiclismoUrbano'] },

  { titulo: 'La terraza, 1 de 3', foto: { de: 'ig-pano2', tira: 2, mapa: true }, alt: 'Escalera de madera que sube a la alberca del rooftop. Tercera parte de una panorámica.',
    texto: 'Unos escalones y ya estás en el agua.\n\nEsta foto es una de tres. En nuestro perfil se ven juntas.', tags: [D, 'Rooftop', 'AlbercaPrivada', S, 'Monterrey'] },
  { titulo: 'La terraza, 2 de 3', foto: { de: 'ig-pano2', tira: 1, mapa: true }, alt: 'Comedor bajo la pérgola con focos y la ciudad al fondo. Parte central de una panorámica.',
    texto: 'Aquí van los tuyos.\n\nComedor, barra y parrilla bajo la misma pérgola. Cuando te toca, son 18 horas sin compartirla con nadie que no hayas invitado.\n\n¿Qué celebrarías primero?', tags: [D, 'Rooftop', 'Pérgola', S, 'TerrazaConVista'] },
  { titulo: 'La terraza, 3 de 3', foto: { de: 'ig-pano2', tira: 0, mapa: true }, alt: 'Sala exterior con sofá claro bajo la pérgola y la sierra al fondo. Primera parte de una panorámica.',
    texto: 'Primero llega uno. Luego todos.\n\nEntra a nuestro perfil para ver la terraza completa.', tags: [D, 'Rooftop', 'TardeDeAmigos', S, 'Monterrey'] },

  { titulo: 'Dos miradores', diseno: 'miradores', alt: 'Dos arcos sobre color ladrillo: en uno el sol sale y en el otro se mete.',
    texto: 'El parque está arriba de tu casa y tiene dos lados.\n\nDe uno sale el sol. Del otro se mete.\n\nHay bancas y columpios en los dos, para que nada más escojas la hora.', tags: [D, 'ParqueElevado', 'Amanecer', 'AtardecerEnMonterrey', S] },
  { titulo: 'Primera fila', foto: { de: 'ig-mirador', mapa: true }, alt: 'Bancas de madera frente a tres arcos de ladrillo con vista al cerro, bajo un plafón de madera.',
    texto: 'Bancas de respaldo recostado, viendo hacia afuera.\n\nLa segunda fila está un escalón más arriba, así que nadie te tapa.\n\nLa función empieza todos los días y no se paga boleto.', tags: [D, 'Mirador', 'ParqueElevado', 'Arquitectura', S] },
  { titulo: 'La sierra, enmarcada', foto: { de: 'ig-arco-parque', mapa: true }, alt: 'Arco de ladrillo que enmarca la sierra y la ciudad, con plantas que cuelgan a un lado.',
    texto: 'Pusimos el marco. El cuadro ya estaba.', tags: [D, 'SierraMadre', 'VistaALaMontaña', 'Monterrey', S] },

  // ── La noche ──
  { titulo: 'La terraza del atardecer', foto: { de: 'ig-columpios-rt', mapa: true }, alt: 'Terraza con pérgola larga, columpio al fondo y mesa con vista al cerro.',
    texto: 'Tres terrazas tienen alberca. Esta tiene columpios.\n\nY mesa larga, para que nadie coma en el sofá con el plato en las piernas.\n\n¿Alberca o columpios? Solo se vale una.', tags: [D, 'Rooftop', 'AtardecerEnMonterrey', 'TerrazaConVista', S] },
  { titulo: 'Aquí sí nos saludamos', diseno: 'vecinos', alt: 'Una mesa larga vista desde arriba con 44 círculos de colores alrededor y el texto «Aquí sí nos saludamos».',
    texto: 'Podían ser más. Lo dejamos en 44.\n\nEs un número en el que todavía te aprendes los nombres: el que baja al café a la misma hora que tú, la del perro que se llama como tu tío.\n\n¿Cómo se llama tu vecino de al lado? Se vale decir que no sabes.', tags: [D, 'Vecinos', 'Comunidad', 'VivirEnSanPedro', V] },
  { titulo: 'Los platos ya están', foto: { de: 'ig-mesa-puesta', mapa: true }, alt: 'Mesa larga con platos blancos, velas y un florero, con torres y la sierra al fondo.',
    texto: '«Yo llevo el postre.»\n«Yo, el hielo.»\n\nTú nada más pon la fecha.', tags: [D, 'CenaConAmigos', 'Rooftop', S, 'Monterrey'] },

  { titulo: 'La barra, de noche', foto: { de: 'ig-n-alberca' }, alt: 'Barra de madera con bancos color ladrillo junto a la alberca, de noche, bajo focos.',
    texto: 'La alberca termina en una barra.\n\nUnos adentro, otros afuera, todos en la misma plática.', tags: [D, 'AlbercaEnRooftop', 'NocheDeAmigos', 'Rooftop', S] },
  { titulo: 'Jueves en la noche', foto: { de: 'ig-n-mesa', mapa: true }, alt: 'Mesa del rooftop de noche con velas y focos, y las torres encendidas al fondo.',
    texto: 'Se acabó la cena y nadie se ha parado de la mesa.\n\nBuena señal.', tags: [D, 'Sobremesa', 'Rooftop', 'MonterreyDeNoche', S] },
  { titulo: 'Sin pasillos', diseno: 'elevador', alt: 'Puertas de elevador que se abren con luz cálida y el texto «Tu puerta es el elevador».',
    texto: 'El elevador abre en tu propio lobby.\n\nLo pides con tu celular o con 4 dígitos. Adentro hay banca, espejo y ganchos para las bolsas del súper.\n\nTus visitas entran con su propio código, así que no tienes que bajar por nadie.', tags: [D, 'ElevadorPrivado', 'Seguridad', 'Arquitectura', S] },

  { titulo: 'Cada luz, una historia', foto: { de: 'ig-n-celosias' }, alt: 'Terrazas del edificio de noche, cada una con su luz y su celosía.',
    texto: 'Alguien está haciendo de cenar. Alguien acaba de llegar. Alguien dijo «un capítulo más» hace tres capítulos.\n\nDe noche, un edificio se lee como un libro.', tags: [D, 'Arquitectura', 'NocheEnCasa', V, S] },
  { titulo: 'El edificio de noche', foto: { de: 'ig-n-abajo' }, alt: 'El edificio visto desde abajo al anochecer, con líneas de luz en cada piso.',
    texto: 'La luz se esconde en cada cornisa y sube por el ladrillo.\n\nIlumina el edificio, no la ventana del vecino.', tags: [D, 'Iluminación', 'Arquitectura', 'MonterreyDeNoche', S] },
  { titulo: 'Hasta arriba', foto: { de: 'ig-n-corona', mapa: true }, alt: 'Lo alto del edificio de noche: el parque elevado con arcos encendidos y las terrazas del rooftop.',
    texto: 'Los arcos encendidos son el parque. Encima, las terrazas.\n\nHoy alguien tiene la suya. En unos días te toca a ti.', tags: [D, 'Rooftop', 'ParqueElevado', 'MonterreyDeNoche', S] },

  { titulo: 'De abajo hacia arriba', diseno: 'corte', alt: 'Dibujo del edificio por niveles: lobby y café, amenidades, 11 pisos de departamentos, parque elevado y rooftop.',
    texto: 'El edificio, de abajo hacia arriba:\n\n1. Lobby: recepción, café, tienda de básicos, enfermería y farmacia\n2. Amenidades: gimnasio, yoga, work space, salas de juntas y cine\n3. 11 pisos, con 4 departamentos cada uno\n4. Parque elevado: dos miradores y jardín\n5. Rooftop: cuatro terrazas\n\nGuárdalo, es tu mapa.', tags: [D, 'Arquitectura', 'Amenidades', V, S] },
  { titulo: 'La sala, de noche', foto: { de: 'ig-n-sala' }, alt: 'Sala y cocina de noche con luz cálida, mesa de centro y sillón verde.',
    texto: 'Zapatos en la entrada. Luz baja. Hoy no se sale.', tags: [D, 'NocheEnCasa', 'Sala', 'DiseñoDeInteriores', S] },
  { titulo: 'La ciudad, desde la cama', foto: { de: 'ig-n-cama', mapa: true }, alt: 'Recámara de noche con ventanal hacia las luces de la ciudad y la sierra.',
    texto: 'Afuera, toda la ciudad. Adentro, nada de ruido.\n\nEntre un piso y otro hay 53 centímetros pensados para que duermas.\n\nBuenas noches.', tags: [D, 'Recámara', 'BuenasNoches', 'MonterreyDeNoche', S] },

  // ── Estás en tu casa ──
  { titulo: 'Ya llegaste', foto: { de: 'ig-n-jardin' }, alt: 'El edificio encendido al anochecer, visto desde el jardín del frente.',
    texto: 'Hay un momento, justo antes de entrar, en que se te baja el día de los hombros.\n\nDiseñamos el jardín para ese momento.', tags: [D, 'VolverACasa', 'Arquitectura', V, S] },
  { titulo: 'También es su casa', diseno: 'pata', alt: 'Huella de perro hecha con arcos sobre verde y el texto «También es su casa».',
    texto: 'No preguntamos si tienes perro. Preguntamos cómo se llama.\n\nArriba tiene jardín, sombra y bebederos a su altura.\n\nPreséntanoslo en los comentarios.', tags: [D, 'PetFriendly', 'PerrosDeInstagram', S, 'Monterrey'] },
  { titulo: 'El jardín de arriba', foto: { de: 'ig-jardin', mapa: true }, alt: 'Pasillo del jardín en lo alto del edificio, con árboles en jardineras, bancas y arcos de ladrillo con sol.',
    texto: 'Un jardín en lo alto del edificio, a la sombra.\n\nHay mesas para trabajar y árboles para no hacerlo.', tags: [D, 'ParqueElevado', 'Jardín', 'PetFriendly', S] },

  { titulo: 'Los bancos de la barra', foto: { de: 'ig-barra', luz: 1.15 }, alt: 'Barra de madera del rooftop con tres bancos color ladrillo, de día.',
    texto: 'El de la izquierda es del que cuenta los chistes.\n\nEl de la derecha, de quien ya se los sabe.\n\n¿Tú en cuál te sientas?', tags: [D, 'Rooftop', 'TardeDeAmigos', 'TerrazaConVista', S] },
  { titulo: 'La sala del lobby', foto: { de: 'ig-lobby-sillas' }, alt: 'Sala del lobby con sofá claro, cojines de colores y una planta sobre la mesa de centro.',
    texto: 'El sol también baja al lobby.\n\nHay dos salas y recepción junto a la entrada. Si alguien llega antes que tú, espera sentado y a gusto.', tags: [D, 'Lobby', 'LuzNatural', 'DiseñoDeInteriores', S] },
  { titulo: 'Tú dices hasta cuándo', diseno: 'mes', alt: 'Calendario de doce meses con uno marcado en naranja y el texto «¿Hasta cuándo? Tú dices».',
    texto: '¿Un año de proyecto? ¿Seis meses mientras encuentras otra cosa? ¿Sin fecha?\n\nLa renta va mes a mes y sin plazo forzoso. En la app eliges hasta qué mes te quedas.\n\n$55,000 + IVA al mes, con todo incluido. Pre registro gratis en la liga del perfil.', tags: [D, 'RentaMesAMes', 'RentaEnMonterrey', 'DepartamentosEnRenta', S] },

  { titulo: 'Desde el jardín', foto: { de: 'ig-lavanda' }, alt: 'El edificio de ladrillo de día, visto desde el pasto, con lavandas y cielo azul.',
    texto: 'Pasto, lavanda, ladrillo y cielo.\n\nEl orden perfecto para llegar a tu casa.', tags: [D, 'Arquitectura', 'Jardín', V, S] },
  { titulo: 'El primero en entrar', foto: { de: 'ig-agua2', mapa: true }, alt: 'Alberca del rooftop con agua turquesa, reflejos de sol y la sierra al fondo.',
    texto: 'Siempre hay uno que se mete primero y grita «¡está buenísima!».\n\nEsta vez va a ser cierto: el agua está templada y tú eliges la temperatura.\n\nEtiqueta a quien siempre es el primero.', tags: [D, 'AlbercaEnRooftop', 'AlbercaConVista', S, 'Monterrey'] },
  { titulo: 'Todo en su lugar', foto: { de: 'ig-sala2' }, alt: 'Sala y cocina abiertas con sol de tarde, muebles de nogal, sillón verde y mesa de centro.',
    texto: 'Nogal, ladrillo, verde y el sol de la tarde.\n\nTodo lo que ves viene en la renta. Lo que falta en la foto eres tú.', tags: [D, 'DepartamentoAmueblado', 'Interiorismo', 'Sala', S] },

  { titulo: 'Estás en tu casa', diseno: 'casa', alt: 'Texto grande «Estás en tu casa» sobre naranja; el punto final es un sol.',
    texto: 'En México, cuando alguien llega, le decimos «estás en tu casa».\n\nEs una cortesía. Nosotros lo estamos construyendo en serio: 44 departamentos amueblados en Valle Oriente, con una sola renta y mes a mes.\n\nEl pre registro es gratis y no te compromete a nada. La liga está en el perfil.', tags: [D, 'DepartamentosEnRenta', 'VivirEnSanPedro', V, S] },
  { titulo: 'Arriba de todo', foto: { de: 'ig-corona', mapa: true }, alt: 'Lo alto del edificio de día: arcos del parque elevado y terrazas del rooftop con pérgolas.',
    texto: 'Un parque con arcos y cuatro terrazas encima.\n\nLo mejor del edificio lo pusimos donde nadie lo estorba, y es de todos los que viven aquí.', tags: [D, 'Rooftop', 'ParqueElevado', 'Arquitectura', S] },
  { titulo: 'Un columpio con vista', foto: { de: 'ig-columpio', mapa: true }, alt: 'Columpio de madera frente a un arco de ladrillo con la sierra al fondo y sol de mañana.',
    texto: '¿Hace cuánto que no te subes a un columpio?\n\nEste está en lo alto del edificio, es para dos y tiene la sierra enfrente.\n\nAquí te espera.', tags: [D, 'VistaALaMontaña', 'ParqueElevado', S, 'Monterrey'] },
].map((p, i) => ({ n: i + 1, id: String(i + 1).padStart(2, '0'), ...p }));
