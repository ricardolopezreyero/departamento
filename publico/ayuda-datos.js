// ─────────────────────────────────────────────────────────────────────────────
//  AYUDA Y MUDANZAS · las palabras y las reglas que comparten la app, el tablero del personal y el servidor
// ─────────────────────────────────────────────────────────────────────────────
// Qué se puede pedir: [clave, nombre, dibujo, renglón de ayuda]
export const QUE = [
  ['refrigerador', 'Refrigerador', '<rect x="6" y="3" width="12" height="18" rx="2"/><path d="M6 10h12M9 6v1.500M9 13v3"/>'],
  ['lavadora', 'Lavadora o secadora', '<rect x="4" y="3" width="16" height="18" rx="2"/><circle cx="12" cy="13.500" r="4.500"/><path d="M7.500 6h.01M10.500 6h.01"/>'],
  ['caliente', 'No sale agua caliente', '<path d="M12 3s6 6.500 6 11a6 6 0 0 1-12 0c0-4.500 6-11 6-11z"/><path d="M12 17.500a2.500 2.500 0 0 1-2.500-2.500c0-1.500 2.500-3.500 2.500-3.500s2.500 2 2.500 3.500a2.500 2.500 0 0 1-2.500 2.500z"/>'],
  ['fuga', 'Fuga de agua', '<path d="M4 7h9a4 4 0 0 1 4 4v1h-4v-1H4zM7 7V4M15 15.500s2.500 2.600 2.500 4a2.500 2.500 0 0 1-5 0c0-1.400 2.500-4 2.500-4z"/>'],
  ['luz', 'Luz o contactos', '<path d="M9 18h6M10 21h4M8.500 15a6.500 6.500 0 1 1 7 0c-.6.500-.9 1-1 3h-5c-.1-2-.4-2.500-1-3z"/>'],
  ['clima', 'Clima', '<rect x="3" y="5" width="18" height="7" rx="2"/><path d="M6.500 9h7M7 15.500c0 1.500-1.500 1.500-1.500 3M12 15.500c0 1.500-1.500 1.500-1.500 3M17 15.500c0 1.500-1.500 1.500-1.500 3"/>'],
  ['cocina', 'Estufa, horno o campana', '<rect x="4" y="4" width="16" height="17" rx="2"/><path d="M4 9h16M8 6.500h.01M12 6.500h.01M16 6.500h.01M7.500 13h9v5h-9z"/>'],
  ['bano', 'Baño o drenaje', '<path d="M6 4v9M4 12.500h16c0 3-2 5-4.500 5.500V21h-7v-3C6 17.500 4 15.500 4 12.500zM6 4h4v4H6"/>'],
  ['internet', 'Internet', '<path d="M3 9.500c5-4.700 13-4.700 18 0M6 13c3.400-3.200 8.600-3.200 12 0M9 16.500c1.700-1.600 4.300-1.600 6 0M12 20h.01"/>'],
  ['puerta', 'Puerta, chapa o ventana', '<path d="M6 21V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17M3.500 21h17M14.500 12h.01"/>'],
  ['ajuste', 'Ajustar tornillos', '<path d="M14.500 6.500a4 4 0 0 1 5-3.800l-2.700 2.700 1.800 1.800 2.700-2.700a4 4 0 0 1-5.300 4.900L8 17.500a2.500 2.500 0 1 1-3.500-3.500L12.600 6"/>'],
  ['otro', 'Otra cosa', '<circle cx="5" cy="12" r="1.500"/><circle cx="12" cy="12" r="1.500"/><circle cx="19" cy="12" r="1.500"/>'],
];
export const queDe = (k) => QUE.find((x) => x[0] === k) || QUE.at(-1);
export const NIVELES = ['', 'Normal', 'Medio', 'Alto', 'Urgente'];
export const nivel = (n) => (n > 1 ? `<i class="nivel n${n}">${NIVELES[n]}</i>` : '');      // lo normal no lleva etiqueta: así lo urgente salta a la vista
// Los seis cuadros: [clave, nombre, qué quiere decir, a dónde pasa con un toque]
export const ESTADOS = [
  ['nuevo', 'Nuevo', 'Nadie lo ha visto', 'fila'], ['fila', 'En fila', 'Ya lo vimos', 'hoy'], ['hoy', 'Este día', 'Se hace hoy', 'haciendo'],
  ['haciendo', 'Haciéndolo', 'Alguien está en eso', 'terminado'], ['terminado', 'Terminado', 'Falta que la persona diga si quedó', 'listo'], ['listo', 'Listo', 'Cerrado', null],
];
export const estadoDe = (k) => ESTADOS.find((x) => x[0] === k);
// Lo mismo, dicho a quien vive ahí
export const DICE = { nuevo: 'Ya lo recibimos', fila: 'Está en la fila', hoy: 'Vamos hoy', haciendo: 'Lo estamos haciendo', terminado: 'Ya quedó', listo: 'Listo' };
export const AREAS = ['Lobby', 'Elevador', 'Pasillo o escalera', 'Estacionamiento', 'Gimnasio', 'Oficina o salas', 'Cine', 'Baños comunes', 'Parque', 'Rooftop'];
export const ABIERTOS = 10, CALLA = 3;                                               // tickets abiertos por departamento · días sin respuesta para darlo por listo

// ── Mudanzas ────────────────────────────────────────────────────────────────
// Fuera de las horas de más gente en el elevador, y sin tocar el descanso (22:00 a 7:00)
export const TRAMOS = [10, 13, 16], DURA = 3, LEJOS = 400;                           // empieza a esas horas · horas de cada una · con cuántos días se puede agendar
export const NECESITA = [['diablito', 'Un diablito'], ['manos', 'Alguien que me ayude a cargar'], ['camioneta', 'Lugar para la camioneta']];
export const PASOS = {
  sale: [['cabina', 'Forrar la cabina del elevador'], ['lugar', 'Apartar el lugar de carga en el sótano 1'], ['pidio', 'Tener listo lo que pidió'], ['revisa', 'Revisar el departamento con su inventario'], ['retira', 'Quitar el forro y revisar cabina y pasillos']],
  llega: [['cabina', 'Forrar la cabina del elevador'], ['lugar', 'Apartar el lugar de carga en el sótano 1'], ['pidio', 'Tener listo lo que pidió'], ['depa', 'Departamento limpio y todo funcionando'], ['recorre', 'Recorrerlo con la persona y su inventario'], ['retira', 'Quitar el forro y revisar cabina y pasillos']],
};
export const hora = (h) => `${h % 12 || 12} ${h % 24 < 12 ? 'a.m.' : 'p.m.'}`;
export const punto = (t) => (t.endsWith('.') ? t : t + '.');                          // «1 p.m.» ya trae el suyo
export const tramo = (h) => `de ${hora(h)} a ${hora(h + DURA)}`;
