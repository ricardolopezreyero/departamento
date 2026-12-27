-- En qué serie entra cada inversionista: preferente (cobra primero y sale) o patrimonial (se queda con el edificio).
-- Los dueños del terreno siempre son patrimoniales.
ALTER TABLE partes ADD COLUMN serie TEXT NOT NULL DEFAULT 'patrimonial';
