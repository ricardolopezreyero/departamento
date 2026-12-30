-- Luz (kWh), agua (m³) e internet (GB bajados y subidos) de cada departamento, por día. Los meses se suman de aquí.
CREATE TABLE consumos (depto TEXT NOT NULL, dia TEXT NOT NULL, cual TEXT NOT NULL, cantidad REAL NOT NULL, PRIMARY KEY (depto, dia, cual)) WITHOUT ROWID;
-- La última lectura de cada medidor. Un medidor solo dice cuánto lleva desde que se puso: lo que se gastó es la resta
CREATE TABLE medidores (depto TEXT NOT NULL, cual TEXT NOT NULL, valor REAL NOT NULL, cuando TEXT NOT NULL, PRIMARY KEY (depto, cual)) WITHOUT ROWID;
-- Cuánto incluye la renta y a cómo sale lo demás. Vale desde ese mes hasta que haya otra: los meses anteriores no cambian. Vacío = no tiene tope, o falta el precio
CREATE TABLE tarifas (edificio TEXT NOT NULL, mes TEXT NOT NULL, luz REAL, agua REAL, precio_luz REAL, precio_agua REAL, cuando TEXT NOT NULL, PRIMARY KEY (edificio, mes)) WITHOUT ROWID;
