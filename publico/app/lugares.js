// ─────────────────────────────────────────────────────────────────────────────
//  LUGARES · lo que se aparta por hora. Lo usan la app, el tablero y el servidor: la lista es la misma en los tres.
//  `cupo` sale de los lugares que tiene cada cuarto en el modelo. `juntos`: caben varios vecinos a la vez; si no, es de quien lo aparta.
// ─────────────────────────────────────────────────────────────────────────────
export const LUGARES = [
  { id: 'gimnasio', grupo: 'gimnasio', nombre: 'Gimnasio', cupo: 12, juntos: true },
  { id: 'workspace', grupo: 'oficina', nombre: 'Work space', cupo: 18, juntos: true },          // 3 mesas de 6
  { id: 'sala1', grupo: 'oficina', nombre: 'Sala de juntas 1', cupo: 6 },
  { id: 'sala2', grupo: 'oficina', nombre: 'Sala de juntas 2', cupo: 6 },
  { id: 'sala3', grupo: 'oficina', nombre: 'Sala de juntas 3', cupo: 6 },
  { id: 'cine', grupo: 'cine', nombre: 'Sala de cine', cupo: 8 },
];
export const lugarDe = (id) => LUGARES.find((x) => x.id === id);
export const DIAS = 15, MAX_HORAS = 3, MAX_PERSONAS = 4;                            // con cuántos días de anticipación, contando hoy · horas al día · lugares por persona
