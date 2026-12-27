-- La app del residente. `depto` es como '6A'. 'DEMO' es el departamento de muestra del administrador: nunca se mezcla con uno real.
CREATE TABLE residentes (correo TEXT PRIMARY KEY, depto TEXT NOT NULL, alta TEXT NOT NULL);
CREATE INDEX residentes_depto ON residentes (depto);

-- Códigos de 4 dígitos. tipo: casa (el de siempre) · visita (un día) · entrega (una vez, una hora) · rooftop (invitados, durante el turno)
CREATE TABLE codigos (
  id TEXT PRIMARY KEY, depto TEXT NOT NULL, tipo TEXT NOT NULL, nombre TEXT NOT NULL, codigo TEXT NOT NULL,
  desde TEXT NOT NULL, hasta TEXT NOT NULL, usos INTEGER NOT NULL DEFAULT 0, tope INTEGER, activo INTEGER NOT NULL DEFAULT 1, creado TEXT NOT NULL
);
CREATE UNIQUE INDEX codigos_unico ON codigos (codigo) WHERE activo = 1;      -- dos códigos vivos nunca son iguales
CREATE UNIQUE INDEX codigos_casa ON codigos (depto) WHERE activo = 1 AND tipo = 'casa';   -- uno de siempre por departamento
CREATE INDEX codigos_depto ON codigos (depto, activo);

-- Registro de visitas de cada departamento. Se borra solo a los 90 días
CREATE TABLE visitas (id TEXT PRIMARY KEY, depto TEXT NOT NULL, nombre TEXT NOT NULL, tipo TEXT NOT NULL, cuando TEXT NOT NULL);
CREATE INDEX visitas_depto ON visitas (depto, cuando);

CREATE TABLE gimnasio (dia TEXT NOT NULL, hora INTEGER NOT NULL, correo TEXT NOT NULL, depto TEXT NOT NULL, personas INTEGER NOT NULL, PRIMARY KEY (dia, hora, correo));

-- Turnos del rooftop: solo se guarda lo que alguien cambió. `depto` es de quién es el turno; `tomo`, quién se lo quedó
CREATE TABLE rooftop (dia TEXT NOT NULL, depto TEXT NOT NULL, estado TEXT NOT NULL, tomo TEXT, grados INTEGER, PRIMARY KEY (dia, depto));

CREATE TABLE elevadores (id INTEGER PRIMARY KEY, fuera INTEGER NOT NULL DEFAULT 0, fallas INTEGER NOT NULL DEFAULT 0, bloqueo TEXT);
INSERT INTO elevadores (id) VALUES (1), (2);
CREATE TABLE viajes (id TEXT PRIMARY KEY, depto TEXT NOT NULL, carro INTEGER NOT NULL, viene TEXT NOT NULL, de TEXT NOT NULL, a TEXT NOT NULL, origen TEXT NOT NULL, pedido INTEGER NOT NULL, llega INTEGER NOT NULL, sale INTEGER NOT NULL, fin INTEGER NOT NULL);
CREATE INDEX viajes_carro ON viajes (carro, fin);
