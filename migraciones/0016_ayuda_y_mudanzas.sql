-- Tickets de ayuda. `depto` es la llave del departamento; lo de muestra lleva edificio 'DEMO' y no se mezcla con lo real.
-- `donde` vacío: es en su departamento. `nivel`: 1 normal, 2 medio, 3 alto, 4 urgente. `previo`: el ticket que no quedó bien y por el que se levantó este.
-- Cuando el departamento se desocupa se borran el correo, el nombre y lo que escribió; queda qué se descompuso, que es la historia del departamento.
CREATE TABLE tickets (
  id TEXT PRIMARY KEY, edificio TEXT NOT NULL, folio INTEGER NOT NULL, depto TEXT NOT NULL, correo TEXT NOT NULL, nombre TEXT NOT NULL,
  que TEXT NOT NULL, detalle TEXT NOT NULL DEFAULT '', donde TEXT NOT NULL DEFAULT '', pasar INTEGER NOT NULL DEFAULT 0,
  nivel INTEGER NOT NULL DEFAULT 1, estado TEXT NOT NULL DEFAULT 'nuevo', quien TEXT NOT NULL DEFAULT '', previo TEXT, cierre TEXT NOT NULL DEFAULT '',
  creado TEXT NOT NULL, movido TEXT NOT NULL
);
CREATE UNIQUE INDEX tickets_folio ON tickets (edificio, folio);
CREATE UNIQUE INDEX tickets_previo ON tickets (previo) WHERE previo IS NOT NULL;      -- de un ticket sale solo uno nuevo
CREATE INDEX tickets_estado ON tickets (edificio, estado);
CREATE INDEX tickets_depto ON tickets (depto, creado);
-- Quién movió cada ticket y cuándo
CREATE TABLE ticket_pasos (ticket TEXT NOT NULL, estado TEXT NOT NULL, quien TEXT NOT NULL, cuando TEXT NOT NULL);
CREATE INDEX ticket_pasos_ticket ON ticket_pasos (ticket, cuando);

-- Mudanzas. tipo: llega o sale. estado: pendiente, curso (ese elevador queda para ellos) o lista. `hecho`: lo que el personal ya palomeó
CREATE TABLE mudanzas (
  id TEXT PRIMARY KEY, edificio TEXT NOT NULL, depto TEXT NOT NULL, tipo TEXT NOT NULL, dia TEXT NOT NULL, hora INTEGER NOT NULL,
  correo TEXT NOT NULL, nombre TEXT NOT NULL, necesita TEXT NOT NULL DEFAULT '[]', nota TEXT NOT NULL DEFAULT '', estado TEXT NOT NULL DEFAULT 'pendiente',
  carro INTEGER NOT NULL DEFAULT 0, hecho TEXT NOT NULL DEFAULT '[]', creado TEXT NOT NULL, empezo INTEGER, termino INTEGER, avisado TEXT
);
CREATE UNIQUE INDEX mudanzas_hora ON mudanzas (edificio, dia, hora) WHERE estado <> 'lista';      -- una a la vez en cada edificio
CREATE UNIQUE INDEX mudanzas_una ON mudanzas (depto, tipo) WHERE estado <> 'lista';
CREATE INDEX mudanzas_dia ON mudanzas (edificio, dia);

-- 1: ese celular también recibe los avisos del personal (tickets nuevos y mudanzas)
ALTER TABLE avisos ADD COLUMN equipo INTEGER NOT NULL DEFAULT 0;
