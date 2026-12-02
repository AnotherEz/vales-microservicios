SET LOCAL search_path = vales, pg_catalog;
SET LOCAL TIME ZONE 'America/Lima';

INSERT INTO zonal VALUES ('01', 'Piura'), ('02', 'Sullana');
INSERT INTO localidad (id_localidad, id_zona, nom_localidad)
VALUES ('01', '01', 'Castilla'), ('02', '02', 'Bellavista');
INSERT INTO unidad_organizativa (cod_uni_organizativa, descripcion) VALUES ('OPE', 'Operaciones');
INSERT INTO centro_costo (cod_centro_costo, descripcion, cod_localidad, ubicacion_referencia)
VALUES ('POZO-01', 'Pozo Los Cedros', '01', 'Sector Los Cedros'),
       ('POZO-02', 'Pozo Las Palmas', '02', 'Sector Las Palmas');
INSERT INTO asignacion_costo VALUES ('OPE', 'POZO-01'), ('OPE', 'POZO-02');

INSERT INTO persona (dni, nombre, ap_paterno, ap_materno) VALUES
    ('90001001', 'Mateo', 'Valle', 'Luna'), ('90001002', 'Luciana', 'Prado', 'Ríos'),
    ('90001003', 'Diego', 'León', 'Mora'), ('90001004', 'Daniela', 'Silva', 'Rojas'),
    ('90001005', 'César', 'Vega', 'Díaz'), ('90001006', 'Rocío', 'Soto', 'Vera');
INSERT INTO trabajador (dni, cargo, cod_zonal, cod_localidad, cod_uni_organizativa, cod_centro_costo)
SELECT dni, cargo, zona, zona, 'OPE', centro
FROM (VALUES
    ('90001001', 'Jefatura',  '01', 'POZO-01'), ('90001002', 'Jefatura',  '02', 'POZO-02'),
    ('90001003', 'Operativo', '01', 'POZO-01'), ('90001004', 'Operativo', '01', 'POZO-01'),
    ('90001005', 'Operativo', '02', 'POZO-02'), ('90001006', 'Operativo', '02', 'POZO-02')
) AS d(dni, cargo, zona, centro);

INSERT INTO usuario (login, id_trabajador, clave_hash)
SELECT d.login, t.id_trabajador, '{bcrypt}$2a$10$gXpzPqhp/pe.F41HIXEI/eifcbu8wanEmnjGdgXzdPUhTTPCwOrXe'
FROM (VALUES
    ('demo.jefe.piura', '90001001'), ('demo.jefe.sullana', '90001002'),
    ('demo.operativo.piura', '90001003'), ('demo.operativa.piura', '90001004'),
    ('demo.operativo.sullana', '90001005'), ('demo.operativa.sullana', '90001006')
) AS d(login, dni)
JOIN trabajador t USING (dni);
INSERT INTO usuario_rol (id_usuario, codigo_rol, cod_zonal)
SELECT u.id_usuario, CASE WHEN t.cargo = 'Jefatura' THEN 'JEFE' ELSE 'OPERATIVO' END, t.cod_zonal
FROM usuario u JOIN trabajador t USING (id_trabajador);

INSERT INTO unidad_maquinaria (descripcion, tipo_vehiculo, placa, cod_zonal)
VALUES ('Unidad de inspección', 'Camioneta', 'DEMO-101', '01'),
       ('Unidad de mantenimiento', 'Camión', 'DEMO-202', '02');
INSERT INTO proveedor VALUES ('20000000001', 'Estación Miraflores (demo)'),
                              ('20000000002', 'Grifo Valle Verde (demo)'),
                              ('20000000003', 'Estación Santa Elena (demo)');
INSERT INTO suministro (id_suministro, descripcion)
VALUES ('DIESEL', 'Diésel B5'), ('GASREG', 'Gasolina regular'), ('GLP', 'GLP');
INSERT INTO contrato_vale VALUES ('DEMO-PIU', '20000000001'), ('DEMO-SUL', '20000000003');
INSERT INTO tercero (documento, nombre) VALUES ('90001007', 'Álvaro Campos (demo)');

WITH ejemplos(zona, correlativo, login, proveedor, contrato, combustible, cantidad, precio, placa, es_tercero, nota) AS (
    VALUES
        ('01', '0001', 'demo.operativo.piura', '20000000001', 'DEMO-PIU', 'DIESEL', 18.50, 20.10, 'DEMO-101', false, 'Inspección de pozo'),
        ('01', '0002', 'demo.operativa.piura', '20000000001', 'DEMO-PIU', 'GASREG', 12.00, 17.50, 'DEMO-101', false, 'Traslado de cuadrilla'),
        ('01', '0003', 'demo.operativo.piura', '20000000002', NULL, 'GLP', 8.00, 8.20, NULL, true, 'Servicio externo'),
        ('01', '0004', 'demo.operativa.piura', '20000000002', NULL, 'GASREG', 7.00, 17.70, NULL, false, 'Trabajo de campo sin contrato'),
        ('02', '0001', 'demo.operativo.sullana', '20000000003', 'DEMO-SUL', 'DIESEL', 24.00, 20.30, 'DEMO-202', false, 'Mantenimiento preventivo'),
        ('02', '0002', 'demo.operativa.sullana', '20000000003', 'DEMO-SUL', 'GASREG', 10.00, 17.65, 'DEMO-202', false, 'Supervisión de campo'),
        ('02', '0003', 'demo.operativo.sullana', '20000000003', 'DEMO-SUL', 'GLP', 14.00, 8.55, NULL, false, 'Operación de equipo estacionario')
), nuevos AS (
    INSERT INTO vales (codigo_vale, cod_zonal, cod_localidad, cod_proveedor, nrocontrato,
                       id_trabajador, codigo_tercero, destino_tercero, fecha_emision,
                       id_suministro, cantidad_emitida, precio_referencial, cod_uni_organizativa,
                       cod_centrocosto, codigo_unidad_movil, observacion, registrado_por)
    SELECT to_char(CURRENT_DATE, 'YYYYMM') || e.correlativo, e.zona, t.cod_localidad, e.proveedor, e.contrato,
           t.id_trabajador, te.codigo_tercero, CASE WHEN e.es_tercero THEN 'Apoyo en mantenimiento' END,
           CURRENT_DATE, e.combustible, e.cantidad, e.precio, t.cod_uni_organizativa,
           t.cod_centro_costo, m.codigo, e.nota, u.id_usuario
    FROM ejemplos e
    JOIN usuario u USING (login)
    JOIN trabajador t USING (id_trabajador)
    LEFT JOIN unidad_maquinaria m ON m.placa = e.placa
    LEFT JOIN tercero te ON e.es_tercero AND te.documento = '90001007'
    RETURNING id_vale, registrado_por, registrado_en
)
INSERT INTO historial_vale (id_vale, id_usuario, accion, fecha)
SELECT id_vale, registrado_por, 'EMISION', registrado_en FROM nuevos;

SELECT count(*) FROM autorizar_vales(
    (SELECT id_usuario FROM usuario WHERE login = 'demo.jefe.piura'),
    ARRAY(SELECT id_vale FROM vales WHERE cod_zonal = '01' AND right(codigo_vale, 4) = '0004')
);
SELECT count(*) FROM autorizar_vales(
    (SELECT id_usuario FROM usuario WHERE login = 'demo.jefe.sullana'),
    ARRAY(SELECT id_vale FROM vales WHERE cod_zonal = '02' AND right(codigo_vale, 4) = '0003')
);
