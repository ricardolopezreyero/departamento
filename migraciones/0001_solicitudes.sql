-- Pre registros. Un correo, una solicitud.
CREATE TABLE solicitudes (
  id TEXT PRIMARY KEY,
  folio TEXT NOT NULL,
  creada TEXT NOT NULL,
  actualizada TEXT NOT NULL,
  correo TEXT NOT NULL UNIQUE,      -- el que escribió
  cuenta TEXT,                      -- con el que entró, si es otro
  clave TEXT,                       -- huella de la llave que se queda en su navegador, para ligar las dos cosas
  nombre TEXT NOT NULL,
  telefono TEXT NOT NULL,
  ciudad TEXT NOT NULL,
  personas TEXT,
  mudanza TEXT,
  mensaje TEXT,
  estado TEXT NOT NULL DEFAULT 'recibida',   -- recibida · revision · espera · invitada · cerrada
  nota TEXT,                        -- solo la ve el administrador
  origen TEXT, medio TEXT, campana TEXT, anuncio TEXT,
  aviso TEXT NOT NULL               -- versión del aviso de privacidad que aceptó
);
CREATE INDEX solicitudes_cuenta ON solicitudes (cuenta);
CREATE INDEX solicitudes_creada ON solicitudes (creada);
