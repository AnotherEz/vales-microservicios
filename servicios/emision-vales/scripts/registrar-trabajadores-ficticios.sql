-- Nueve registros ficticios para pruebas en la base de datos vales.
-- El script es transaccional: si un código o DNI ya existe, se revierte todo.
BEGIN;

INSERT INTO public.persona (codigo_persona, nombre, ap_paterno, ap_materno)
VALUES
    (-1000001, 'TRABAJADOR 01', 'FICTICIO', 'PRUEBA'),
    (-1000002, 'TRABAJADOR 02', 'FICTICIO', 'PRUEBA'),
    (-1000003, 'TRABAJADOR 03', 'FICTICIO', 'PRUEBA'),
    (-1000004, 'TRABAJADOR 04', 'FICTICIO', 'PRUEBA'),
    (-1000005, 'TRABAJADOR 05', 'FICTICIO', 'PRUEBA'),
    (-1000006, 'TRABAJADOR 06', 'FICTICIO', 'PRUEBA'),
    (-1000007, 'TRABAJADOR 07', 'FICTICIO', 'PRUEBA'),
    (-1000008, 'TRABAJADOR 08', 'FICTICIO', 'PRUEBA'),
    (-1000009, 'TRABAJADOR 09', 'FICTICIO', 'PRUEBA');

INSERT INTO public.trabajador (dni, codigo_persona)
VALUES
    ('99999981', -1000001),
    ('99999982', -1000002),
    ('99999983', -1000003),
    ('99999984', -1000004),
    ('99999985', -1000005),
    ('99999986', -1000006),
    ('99999987', -1000007),
    ('99999988', -1000008),
    ('99999989', -1000009);

COMMIT;
