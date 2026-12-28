-- A quién se le mandó un brochure y qué contestó. tipo: accionista · terreno · comercializador
-- `clave` es la huella de la liga; la liga misma no se guarda. `valor` y `duenos` son solo del terreno; `comision`, solo del comercializador.
CREATE TABLE invitaciones (
  id TEXT PRIMARY KEY, tipo TEXT NOT NULL, alias TEXT NOT NULL, creada TEXT NOT NULL,
  valor INTEGER, duenos INTEGER, comision TEXT,
  clave TEXT UNIQUE, vence TEXT, abierta TEXT, veces INTEGER NOT NULL DEFAULT 0,
  respuesta TEXT, mensaje TEXT, contacto TEXT, inauguracion INTEGER NOT NULL DEFAULT 0, respondida TEXT
);
CREATE INDEX invitaciones_tipo ON invitaciones (tipo, creada);
