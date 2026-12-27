-- La suscripción de cada departamento. Se cobra por mes, desde el día en que entró.
-- `hasta` es el primer día que ya no se cobra; vacío quiere decir que sigue. 'DEMO' es el departamento de muestra.
CREATE TABLE contratos (depto TEXT PRIMARY KEY, inicio TEXT NOT NULL, renta INTEGER NOT NULL, hasta TEXT, aviso TEXT);

-- Quién participa en el fideicomiso. lado: inversion · terreno · operador
-- De la constancia de situación fiscal solo se guardan los datos que van en el contrato: el PDF nunca sale del navegador.
-- `clave` es la huella de la liga que se le manda a cada quien; la liga misma no se guarda.
CREATE TABLE partes (
  id TEXT PRIMARY KEY, lado TEXT NOT NULL, alias TEXT NOT NULL, aporta INTEGER NOT NULL DEFAULT 0, orden INTEGER NOT NULL,
  clave TEXT UNIQUE, vence TEXT,
  rfc TEXT, curp TEXT, nombre TEXT, regimen TEXT, domicilio TEXT, cp TEXT, emitida TEXT, representante TEXT, correo TEXT, recibida TEXT
);
CREATE UNIQUE INDEX partes_rfc ON partes (lado, rfc) WHERE rfc IS NOT NULL;
