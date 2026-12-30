-- El contrato de renta se publica en la aplicación y cada residente lo firma una sola vez (servidor/firma.js).
-- Una versión publicada no se cambia ni se borra: es el texto exacto que alguien firmó. `bloques` es el mismo texto con su formato, para leerlo en la app.
CREATE TABLE renta_publicadas (id INTEGER PRIMARY KEY, nombre TEXT NOT NULL, texto TEXT NOT NULL, bloques TEXT NOT NULL, huella TEXT NOT NULL, renta INTEGER NOT NULL, autor TEXT NOT NULL, hecha TEXT NOT NULL);

-- Una firma por persona y por versión. `correo` es la cuenta con la que entró: la firma es de la persona, no de su solicitud,
-- así que sirve para todas sus estancias y se queda aunque borre su solicitud. `huella` es la del texto que firmó; `sello`, la de la firma completa.
CREATE TABLE firmas (
  id TEXT PRIMARY KEY, correo TEXT NOT NULL, version INTEGER NOT NULL, huella TEXT NOT NULL, nombre TEXT NOT NULL, iniciales TEXT NOT NULL,
  folio TEXT, caratula TEXT NOT NULL, cuando TEXT NOT NULL, ip TEXT, agente TEXT, sello TEXT NOT NULL, UNIQUE (correo, version)
);
CREATE INDEX firmas_cuando ON firmas (cuando);
