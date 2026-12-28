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
];
