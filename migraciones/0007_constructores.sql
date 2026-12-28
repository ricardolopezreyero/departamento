-- En qué paso vamos con cada constructora. `id` es la clave de su ficha; las fichas viven en KV (llave «proyecto»), no aquí.
-- Las notas son de 1 a 5. `cuando` también sirve de candado: si alguien más guardó después de que abriste la página, no se encima.
CREATE TABLE constructores (id TEXT PRIMARY KEY, paso TEXT NOT NULL, acabados INTEGER, estructura INTEGER, gente INTEGER, respaldo INTEGER, persona TEXT, sigue TEXT, dia TEXT, notas TEXT, quien TEXT NOT NULL, cuando TEXT NOT NULL);
