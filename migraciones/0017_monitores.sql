-- Los tres monitores del administrador del edificio.
-- `sensores`: lo último que dijo cada sensor. `sensor_horas`: un valor por hora, para dibujar el día; se guardan ocho días.
CREATE TABLE sensores (edificio TEXT NOT NULL, id TEXT NOT NULL, valor REAL NOT NULL, cuando TEXT NOT NULL, PRIMARY KEY (edificio, id));
CREATE TABLE sensor_horas (edificio TEXT NOT NULL, id TEXT NOT NULL, hora TEXT NOT NULL, valor REAL NOT NULL, PRIMARY KEY (edificio, id, hora));
-- Lo cobrado y lo gastado de cada mes. Solo lo captura y lo ve en pesos el dueño: con eso se mide a quien administra
CREATE TABLE resultados (edificio TEXT NOT NULL, mes TEXT NOT NULL, ingreso REAL NOT NULL, gasto REAL NOT NULL, cuando TEXT NOT NULL, PRIMARY KEY (edificio, mes));
-- Fracciones: 0.95 = 95 %
CREATE TABLE metas (edificio TEXT PRIMARY KEY, ocupacion REAL, margen REAL);
-- Cada pantalla de pared entra con su propia liga y solo ve su tablero. `clave` es la huella, nunca la clave
CREATE TABLE pantallas (id TEXT PRIMARY KEY, edificio TEXT NOT NULL, tablero TEXT NOT NULL, nombre TEXT NOT NULL, clave TEXT NOT NULL UNIQUE, creada TEXT NOT NULL, vista TEXT);
