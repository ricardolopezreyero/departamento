-- Códigos de 4 dígitos para quien vive ahí: `casa` (el de siempre, uno) y `persona` (hasta tres más). Los de visita son de 6: `visita`, `familiar` (hasta que se quite), `entrega` y `rooftop`
-- La bitácora dice con qué código entraron, en qué elevador, y si hay foto. La foto vive en R2, en visitas/<depto>/<id>
ALTER TABLE visitas ADD COLUMN codigo TEXT;
ALTER TABLE visitas ADD COLUMN carro INTEGER;
ALTER TABLE visitas ADD COLUMN foto INTEGER NOT NULL DEFAULT 0;
UPDATE codigos SET nombre = 'El de siempre' WHERE tipo = 'casa';
-- Cuántas veces al día un departamento propone un código. Sin este límite, probando se podría averiguar cuáles ya son de alguien
CREATE TABLE intentos (depto TEXT NOT NULL, dia TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (depto, dia));
