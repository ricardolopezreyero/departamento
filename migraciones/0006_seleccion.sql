-- El proceso para vivir aquí. `estado`: recibida · revision · preaprobada · autorizar · autorizada · espera · invitada · acepta · vive · cerrada
-- (qué sigue de qué está en servidor/seleccion.js). Las fotos y los currículums viven en R2, privados; aquí solo está su nombre.
ALTER TABLE solicitudes ADD COLUMN desde TEXT;          -- cuándo entró a su estado de hoy
ALTER TABLE solicitudes ADD COLUMN zona TEXT;           -- en qué lista se forma
ALTER TABLE solicitudes ADD COLUMN zona_clave TEXT;     -- la misma, sin acentos ni mayúsculas
ALTER TABLE solicitudes ADD COLUMN prec TEXT;           -- lo que contestó al precalificar (JSON)
ALTER TABLE solicitudes ADD COLUMN expediente TEXT;     -- cada adulto: nombre, redes y liga a su currículum (JSON)
ALTER TABLE solicitudes ADD COLUMN pide TEXT;           -- lo que le pedimos corregir o completar; lo ve
ALTER TABLE solicitudes ADD COLUMN motivo TEXT;         -- por qué se cerró; solo lo ve el administrador
ALTER TABLE solicitudes ADD COLUMN autorizada TEXT;     -- cuándo se autorizó: de aquí se cuentan los 12 meses de sus archivos
ALTER TABLE solicitudes ADD COLUMN lugar TEXT;          -- cuándo se formó. No cambia aunque deje pasar una oferta
ALTER TABLE solicitudes ADD COLUMN avisada TEXT;        -- cuándo se le avisó de su estado de hoy
CREATE INDEX solicitudes_fila ON solicitudes (zona_clave, estado, lugar);

CREATE TABLE archivos (id TEXT PRIMARY KEY, solicitud TEXT NOT NULL, persona INTEGER NOT NULL, tipo TEXT NOT NULL, peso INTEGER NOT NULL, subido TEXT NOT NULL);   -- tipo: foto · cv
CREATE INDEX archivos_solicitud ON archivos (solicitud);

-- estado: pendiente · pagado · devolver · devuelto. `folio` se queda aunque la solicitud se borre: el dinero siempre se puede rastrear
CREATE TABLE pagos (id TEXT PRIMARY KEY, solicitud TEXT NOT NULL, folio TEXT NOT NULL, proveedor TEXT NOT NULL, referencia TEXT, centavos INTEGER NOT NULL, estado TEXT NOT NULL, creado TEXT NOT NULL, pagado TEXT);
CREATE INDEX pagos_solicitud ON pagos (solicitud, estado);
CREATE UNIQUE INDEX pagos_uno ON pagos (solicitud, proveedor) WHERE estado = 'pagado';

-- Un departamento que se desocupa, y a quién se le va ofreciendo, en orden
CREATE TABLE vacantes (id TEXT PRIMARY KEY, zona TEXT NOT NULL, zona_clave TEXT NOT NULL, depto TEXT NOT NULL, creada TEXT NOT NULL, estado TEXT NOT NULL DEFAULT 'abierta');   -- abierta · entregada · cerrada
CREATE UNIQUE INDEX vacantes_una ON vacantes (zona_clave, depto) WHERE estado = 'abierta';
CREATE TABLE ofertas (id TEXT PRIMARY KEY, vacante TEXT NOT NULL, solicitud TEXT NOT NULL, creada TEXT NOT NULL, vence TEXT, estado TEXT NOT NULL DEFAULT 'abierta', UNIQUE (vacante, solicitud));   -- abierta · aceptada · paso · vencio · retirada · entregada
CREATE UNIQUE INDEX ofertas_viva ON ofertas (vacante) WHERE estado IN ('abierta', 'aceptada');
CREATE INDEX ofertas_solicitud ON ofertas (solicitud, estado);

CREATE TABLE historial (id INTEGER PRIMARY KEY, solicitud TEXT NOT NULL, cuando TEXT NOT NULL, quien TEXT NOT NULL, estado TEXT NOT NULL, detalle TEXT);
CREATE INDEX historial_solicitud ON historial (solicitud, id);
