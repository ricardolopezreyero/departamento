-- El tablero itera dos documentos: el fideicomiso y el contrato de renta de los residentes.
-- `doc` dice de cuál es cada cambio, cada observación y cada versión. Lo que ya había es del fideicomiso.
ALTER TABLE fid_cambios ADD COLUMN doc TEXT NOT NULL DEFAULT 'fideicomiso';
ALTER TABLE fid_observaciones ADD COLUMN doc TEXT NOT NULL DEFAULT 'fideicomiso';
ALTER TABLE fid_versiones ADD COLUMN doc TEXT NOT NULL DEFAULT 'fideicomiso';
