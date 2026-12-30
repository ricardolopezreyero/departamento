-- La firma se simplifica: se dibuja o se escribe el nombre, una casilla y un botón, en la liga personal /firma#… (servidor/firma.js).
-- Ya no se piden iniciales. Cuando se aplicó esto no había ninguna firma guardada.
ALTER TABLE firmas DROP COLUMN iniciales;
ALTER TABLE firmas ADD COLUMN trazo TEXT;      -- la firma como imagen: PNG en data URL
ALTER TABLE firmas ADD COLUMN modo TEXT;       -- dibujada · escrita
ALTER TABLE firmas ADD COLUMN sesion TEXT;     -- la cuenta con la que había entrado al firmar, si había entrado
