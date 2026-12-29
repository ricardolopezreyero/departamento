-- El contrato del fideicomiso se itera en el tablero. Nada se borra: cada cambio es un renglón más.
-- fid_cambios: un cambio al texto de un párrafo. `ancla` es sección/lugar (más +id si es un párrafo agregado);
--   `antes` es el texto de origen que se corrigió; `texto` vacío = se quitó; NULL = se regresó al original.
CREATE TABLE fid_cambios (id INTEGER PRIMARY KEY AUTOINCREMENT, ancla TEXT NOT NULL, antes TEXT, texto TEXT, nota TEXT, autor TEXT NOT NULL, hecho TEXT NOT NULL);
CREATE INDEX fid_cambios_ancla ON fid_cambios (ancla, id);
-- fid_observaciones: lo que alguien pide revisar. estado: abierta · aplicada · descartada. `toca` = quién tiene que resolverla.
CREATE TABLE fid_observaciones (id TEXT PRIMARY KEY, ancla TEXT, titulo TEXT NOT NULL, texto TEXT NOT NULL, toca TEXT, estado TEXT NOT NULL DEFAULT 'abierta', respuesta TEXT, autor TEXT NOT NULL, creada TEXT NOT NULL, movio TEXT, movida TEXT, orden INTEGER NOT NULL DEFAULT 0);
-- fid_versiones: el texto completo en un momento, para poder volver a leerlo.
CREATE TABLE fid_versiones (id INTEGER PRIMARY KEY AUTOINCREMENT, nombre TEXT NOT NULL, texto TEXT NOT NULL, cambios INTEGER NOT NULL DEFAULT 0, autor TEXT NOT NULL, hecha TEXT NOT NULL);
