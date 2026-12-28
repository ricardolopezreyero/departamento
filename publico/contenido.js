// ─────────────────────────────────────────────────────────────────────────────
//  CONTENIDO · lo que dicen el home, el portal y el brochure. Se cambia aquí y cambia en los tres.
//  `foto` es el nombre del archivo en /fotos (hay uno grande y uno -800).
// ─────────────────────────────────────────────────────────────────────────────
export const PRECIO = '$55,000', ZONA = 'Valle Oriente, San Pedro Garza García';   // la calle y el lote no se publican: van en el tablero
export const INCLUYE = ['Luz, hasta 700 kWh al mes', 'Agua', 'Internet', 'Mantenimiento', 'Muebles', 'Gimnasio 24/7', 'Work space y salas de juntas', 'Parque elevado', 'Rooftop privado cada 11 días', 'Seguridad 24/7', 'Lugar de estacionamiento', 'Todo se factura'];

export const AMENIDADES = [
  { piso: 'Rooftop', lista: [
    { foto: 'alberca', nombre: 'Tu terraza con alberca', texto: 'Tres terrazas con alberca propia y agua templada. La orilla es una barra: quien está dentro y quien está afuera platican a la misma altura.', datos: ['18 horas para ti', 'Cada 11 días', 'Alberca de 5.60 × 2.80 m, 1.20 de hondo', 'Tú eliges la temperatura', 'Barra, comedor y pérgola'] },
    { foto: 'terraza-atardecer', nombre: 'Terraza del atardecer', texto: 'La cuarta terraza cambia la alberca por columpios y una mesa larga, de frente a la puesta de sol.', datos: ['También entra en tu turno', 'Mesa larga', 'Columpios'] },
  ] },
  { piso: 'Parque elevado', lista: [
    { foto: 'amanecer', nombre: 'Mirador del amanecer', texto: 'Bancas de respaldo recostado y columpios, todos viendo hacia donde sale el sol.', datos: ['Gradas en dos niveles', 'Columpios para dos', 'Barra para el café'] },
    { foto: 'atardecer', nombre: 'Mirador del atardecer', texto: 'El mismo mirador, al otro lado del edificio, para ver caer la tarde.', datos: ['36 bancas entre los dos', '4 columpios'] },
    { foto: 'jardin', nombre: 'Jardín', texto: 'Árboles, mesas a la sombra y bebederos para tu mascota.', datos: ['Pet friendly', 'Mesas con sombra', 'Contactos para trabajar afuera'] },
  ] },
  { piso: 'Amenidades', lista: [
    { foto: 'gym', nombre: 'Gimnasio', texto: 'Abierto a toda hora, a un elevador de tu puerta.', datos: ['24/7', '18 estaciones', 'Pista de trineo', 'Baños y vestidores'] },
    { foto: 'bicicletas', nombre: 'Bicicletas', texto: 'Una sala aparte para pedalear.', datos: ['3 fijas', '3 de aire, sin motor'] },
    { foto: 'yoga', nombre: 'Yoga', texto: 'Dos zonas de duela con tapetes. Una tiene espejo y ventanal de piso a techo.', datos: ['2 zonas', 'Yoga y meditación con cita'] },
    { foto: 'workspace', nombre: 'Work space', texto: 'Mesas largas con pantallas y contactos en cada lugar. Tu oficina, sin salir de casa.', datos: ['3 mesas de trabajo', 'Contactos al piso', 'Librero'] },
    { foto: 'juntas', nombre: 'Salas de juntas', texto: 'Para cerrar un trato o una videollamada sin ruido.', datos: ['3 salas', 'Puerta cerrada'] },
    { foto: 'cine', nombre: 'Sala de cine', texto: 'Pantalla grande y butacas para ver la película o el partido con los tuyos.', datos: ['Privada', 'Pantalla de pared a pared'] },
  ] },
  { piso: 'Lobby', lista: [
    { foto: 'recepcion', nombre: 'Recepción', texto: 'Alguien te recibe a ti y a tus visitas.', datos: ['Junto a la entrada'] },
    { foto: 'elevador-banca', nombre: 'Elevadores', texto: 'Lo pides desde tu departamento y abre en tu propio lobby. Adentro hay banca, espejo, ganchos para tus bolsas y uno alto para el vestido.', datos: ['2 elevadores', 'Entras con tu celular o 4 dígitos', 'Tus visitas, con su propio código'] },
    { foto: 'lobby', nombre: 'Lobby', texto: 'Salas para esperar, platicar o ver a alguien sin subir a tu departamento.', datos: ['2 salas'] },
    { foto: 'cafe', nombre: 'Café', texto: 'Mesas con vista al jardín para el primer café del día.', datos: ['8 mesas', 'Vista al jardín'] },
    { foto: 'tienda', nombre: 'Tienda de básicos', texto: 'Lo que se te acabó, sin salir a la calle.', datos: ['En planta baja'] },
    { foto: 'farmacia', nombre: 'Enfermería y farmacia', texto: 'Para lo que no puede esperar.', datos: ['En planta baja'] },
    { foto: 'repartidores', nombre: 'Área de repartidores', texto: 'Tu pedido se queda aquí, o le das un código de una sola vez y lo sube a tu lobby. La pantalla no le dice tu piso.', datos: ['Entrada propia', 'Refrigerador para tu comida'] },
  ] },
];

export const DEPARTAMENTO = [
  { foto: 'real-sala', nombre: 'Sala y cocina' }, { foto: 'real-cocina', nombre: 'La cocina, con su isla' }, { foto: 'real-recamara', nombre: 'Recámara principal' },
  { foto: 'real-vista', nombre: 'La vista desde la cama' }, { foto: 'real-multiusos', nombre: 'Segunda recámara, con escritorio' },
  { foto: 'closet', nombre: 'Clóset de piso a techo' },
  { foto: 'llegada', nombre: 'Tu lobby privado' }, { foto: 'sala-noche', nombre: 'Sala de noche' }, { foto: 'departamento-noche', nombre: 'El departamento desde arriba' },
];
export const EDIFICIO = [
  { foto: 'real-frente', nombre: 'El edificio' }, { foto: 'real-calle', nombre: 'Desde la calle' }, { foto: 'real-llegada', nombre: 'Llegando a tu casa' }, { foto: 'real-noche', nombre: 'Al anochecer' }, { foto: 'real-terraza', nombre: 'Tu terraza del rooftop' }, { foto: 'real-alberca', nombre: 'La alberca y la sierra' },
  { foto: 'terrazas', nombre: 'Las terrazas' }, { foto: 'corona', nombre: 'El rooftop y el parque' }, { foto: 'julietas', nombre: 'Las cortinas de plantas' }, { foto: 'rooftop-aereo', nombre: 'El rooftop desde arriba' }, { foto: 'alberca-dentro', nombre: 'Desde el agua' }, { foto: 'alberca-noche', nombre: 'La alberca de noche' },
];
export const LEYENDA = 'Imágenes ilustrativas de un proyecto en diseño. Medidas, acabados, servicios, ubicación y precio pueden cambiar.';
