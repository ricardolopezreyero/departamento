-- Todo lo que se aparta por hora vive en una sola tabla: gimnasio, work space, salas de juntas y cine.
-- `edificio` es el de la persona; lo que aparta el departamento de muestra lleva 'DEMO' y nunca le quita lugar a nadie.
-- Lo que se quita no se borra: queda con su hora en `quitado`, para que el registro esté completo. Todo se borra a los 90 días.
CREATE TABLE apartados (
  id TEXT PRIMARY KEY, edificio TEXT NOT NULL, lugar TEXT NOT NULL, dia TEXT NOT NULL, hora INTEGER NOT NULL,
  correo TEXT NOT NULL, depto TEXT NOT NULL, personas INTEGER NOT NULL, creado TEXT NOT NULL, quitado TEXT
);
CREATE UNIQUE INDEX apartados_uno ON apartados (edificio, lugar, dia, hora, correo) WHERE quitado IS NULL;
CREATE INDEX apartados_depto ON apartados (depto, dia);
CREATE INDEX apartados_creado ON apartados (creado);
INSERT INTO apartados (id, edificio, lugar, dia, hora, correo, depto, personas, creado)
  SELECT lower(hex(randomblob(16))), CASE WHEN depto = 'DEMO' THEN 'DEMO' ELSE substr(depto, 1, 4) END, 'gimnasio', dia, hora, correo, depto, personas, dia || 'T06:00:00.000Z' FROM gimnasio;
DROP TABLE gimnasio;

-- A qué celulares se les avisa. `ultimo` es el último aviso que se mandó: así ninguno llega dos veces
CREATE TABLE avisos (endpoint TEXT PRIMARY KEY, correo TEXT NOT NULL, p256dh TEXT NOT NULL, auth TEXT NOT NULL, creado TEXT NOT NULL, ultimo TEXT);
CREATE INDEX avisos_correo ON avisos (correo);
-- La liga personal del calendario de cada quien
CREATE TABLE calendarios (correo TEXT PRIMARY KEY, clave TEXT NOT NULL UNIQUE, creado TEXT NOT NULL);
-- La llave con la que la app firma sus avisos. La hace el servidor la primera vez; nunca sale de aquí
CREATE TABLE llaves (id TEXT PRIMARY KEY, valor TEXT NOT NULL);
