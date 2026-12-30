-- Varios edificios. Todos son iguales por dentro: 11 pisos de 4 departamentos y dos elevadores (publico/src/datos/edificio.js).
-- Un departamento se llama por su edificio y su lugar: «SL01-6A». Esa es la llave de residentes, contratos, códigos, visitas, gimnasio, rooftop y viajes.
-- El nombre y la dirección de cada edificio se escriben en el tablero, en «Edificios»: no van en este repositorio.
CREATE TABLE edificios (
  clave TEXT PRIMARY KEY, nombre TEXT NOT NULL, zona TEXT NOT NULL, zona_clave TEXT NOT NULL, ciudad TEXT NOT NULL,
  direccion TEXT,                      -- como va en la Carátula del contrato
  entrega TEXT,                        -- cuándo se puede entrar, con palabras; vacío = todavía no hay fecha
  renta INTEGER,                       -- vacío = la de la corrida
  ofrece INTEGER NOT NULL DEFAULT 0,   -- 1: quien solicita lo puede elegir al precalificar
  creado TEXT NOT NULL
);
CREATE TABLE departamentos (clave TEXT PRIMARY KEY, edificio TEXT NOT NULL, depto TEXT NOT NULL, piso INTEGER NOT NULL, letra TEXT NOT NULL);
CREATE UNIQUE INDEX departamentos_uno ON departamentos (edificio, depto);

INSERT INTO edificios (clave, nombre, zona, zona_clave, ciudad, ofrece, creado) VALUES ('SL01', 'Departamento Ideal SL01', 'Valle Oriente', 'valle oriente', 'San Pedro Garza García, Nuevo León', 1, '2026-12-29T00:00:00.000Z');
WITH RECURSIVE p(n) AS (SELECT 1 UNION ALL SELECT n + 1 FROM p WHERE n < 11), l(x) AS (VALUES ('A'), ('B'), ('C'), ('D'))
INSERT INTO departamentos (clave, edificio, depto, piso, letra) SELECT 'SL01-' || n || x, 'SL01', n || x, n, x FROM p, l;

-- Lo que ya había es del primer edificio. 'DEMO' sigue siendo el departamento de muestra
UPDATE residentes SET depto = 'SL01-' || depto;
UPDATE contratos SET depto = 'SL01-' || depto WHERE depto <> 'DEMO';
UPDATE codigos SET depto = 'SL01-' || depto WHERE depto <> 'DEMO';
UPDATE visitas SET depto = 'SL01-' || depto WHERE depto <> 'DEMO';
UPDATE gimnasio SET depto = 'SL01-' || depto WHERE depto <> 'DEMO';
UPDATE viajes SET depto = 'SL01-' || depto WHERE depto <> 'DEMO';
UPDATE rooftop SET depto = 'SL01-' || depto WHERE depto <> 'DEMO';
UPDATE rooftop SET tomo = 'SL01-' || tomo WHERE tomo IS NOT NULL;

-- Cada edificio tiene su elevador 1 y su elevador 2, y sus propios códigos de 4 dígitos
ALTER TABLE elevadores ADD COLUMN edificio TEXT NOT NULL DEFAULT 'SL01';
ALTER TABLE elevadores ADD COLUMN carro INTEGER NOT NULL DEFAULT 1;
UPDATE elevadores SET carro = id;
CREATE UNIQUE INDEX elevadores_uno ON elevadores (edificio, carro);
ALTER TABLE viajes ADD COLUMN edificio TEXT NOT NULL DEFAULT 'SL01';
DROP INDEX viajes_carro;
CREATE INDEX viajes_carro ON viajes (edificio, carro, fin);
ALTER TABLE codigos ADD COLUMN edificio TEXT NOT NULL DEFAULT 'SL01';
DROP INDEX codigos_unico;
CREATE UNIQUE INDEX codigos_unico ON codigos (edificio, codigo) WHERE activo = 1;      -- en un edificio, dos códigos vivos nunca son iguales

-- Los departamentos abiertos son de un edificio; la fila sigue siendo por zona
ALTER TABLE vacantes ADD COLUMN edificio TEXT NOT NULL DEFAULT 'SL01';
DROP INDEX vacantes_una;
CREATE UNIQUE INDEX vacantes_una ON vacantes (edificio, depto) WHERE estado = 'abierta';

-- Lista de salida: lo que solo una persona puede confirmar (servidor/salida.js)
CREATE TABLE salida (id TEXT PRIMARY KEY, quien TEXT NOT NULL, cuando TEXT NOT NULL);
