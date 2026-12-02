-- DATOS DE DEMOSTRACIÓN (ficticios). Borrar esta migración o los registros antes de usar datos reales.
INSERT INTO persona (nombre, ap_paterno, ap_materno) VALUES
('JUAN CARLOS','PEREZ','RAMOS'),('MARIA ELENA','GARCIA','TORRES'),('LUIS ALBERTO','CHAVEZ','SILVA'),
('ROSA MARIA','FLORES','CASTRO'),('PEDRO ANTONIO','VEGA','LOPEZ'),('ANA LUCIA','MENDOZA','RIOS');
INSERT INTO trabajador (dni, codigo_persona, cod_estado, centro_costo, cod_uni_organizativa) VALUES
('40000001',1,true,'90211101','0810'),('40000002',2,true,'90211212','0800'),('40000003',3,true,'90214301','0840'),
('40000004',4,true,'90214101','0710'),('40000005',5,true,'90211213','0830'),('40000006',6,false,'90214201','0820');
INSERT INTO contrato_vale (cod_contrato, ruc, monto_total, fecha_inicio, fecha_fin, observacion, estado) VALUES
('CT-2026-01','20100032458',50000.00,'2026-01-01','2026-12-31','Combustible zonal Piura',true),
('CT-2026-02','20102931387',30000.00,'2026-01-01','2026-12-31','Combustible zonal Sullana',true),
('CT-2025-09','20172425632',20000.00,'2025-01-01','2025-12-31','Contrato vencido',false);
INSERT INTO unidad_maquinaria (descripcion, tipo_vehiculo, placa) VALUES
('CAMIONETA HILUX 4X4','CAMIONETA','ABC-123'),('CAMION CISTERNA','CAMION','XYZ-789'),
('MOTOBOMBA DIESEL','MAQUINARIA',NULL),('GRUPO ELECTROGENO','MAQUINARIA',NULL);
INSERT INTO vales (codigo_vale,cod_zonal,cod_localidad,cod_proveedor,nrocontrato,cod_trabajador,fecha_emision,id_suministro,
  cantidad_emitida,precio_contrato,cod_centrocosto,codigo_unidad_movil,estado_vale,observacion,fecha_consumo,cantidad_consumida,
  precio_real,importe,ticket,usuario,codigo_factura,observacion_anulacion,fecha_autorizacion,fecha_anulacion,estado_comprobante) VALUES
('V000000001','01','02','20100032458','CT-2026-01','40000001','2026-10-01 08:00','S-1001',20,16.50,'90211101',1,0,'Emitido pendiente de autorizar',NULL,NULL,NULL,NULL,NULL,'USR00001',NULL,NULL,NULL,NULL,0),
('V000000002','01','03','20100032458','CT-2026-01','40000002','2026-10-02 09:15','S-1002',15,16.50,'90211212',2,1,'Autorizado',NULL,NULL,NULL,NULL,NULL,'USR00001',NULL,NULL,'2026-10-02 10:00',NULL,0),
('V000000003','01','05','20100032458','CT-2026-01','40000001','2026-10-03 07:45','S-1003',25,16.50,'90211101',1,2,'Consumido',  '2026-10-03 11:30',24.50,16.80,411.60,'T-55001','USR00002',NULL,NULL,'2026-10-03 08:00',NULL,0),
('V000000004','04','28','20102931387','CT-2026-02','40000003','2026-10-04 10:00','S-2001',30,17.00,'90214301',3,3,'Usado y facturado','2026-10-04 15:00',30,17.20,516.00,'T-55002','USR00002',1001,NULL,'2026-10-04 10:30',NULL,1),
('V000000005','04','28','20102931387','CT-2026-02','40000003','2026-10-05 10:00','S-2002',10,17.00,'90214301',3,4,'Anulado por error',NULL,NULL,NULL,NULL,NULL,'USR00003',NULL,'Vale emitido por error','2026-10-05 10:30','2026-10-05 12:00',0),
('V000000006','05','37','20100075858',NULL,'40000004','2026-10-06 08:30','S-3001',40,16.90,'90214101',4,2,'Consumido sin contrato','2026-10-06 16:00',38,17.00,646.00,'T-55003','USR00002',NULL,NULL,'2026-10-06 09:00',NULL,0),
('V000000007','03','13','20102995946',NULL,'40000005','2026-10-07 07:00','S-4001',18,16.60,'90211213',2,0,NULL,NULL,NULL,NULL,NULL,NULL,'USR00001',NULL,NULL,NULL,NULL,0),
('V000000008','08','48','20172425632','CT-2025-09','40000006','2026-10-08 12:00','S-5001',22,16.40,'90214201',1,1,'Autorizado',NULL,NULL,NULL,NULL,NULL,'USR00003',NULL,NULL,'2026-10-08 12:30',NULL,0),
('V000000009','01','02','20100032458','CT-2026-01','40000002','2026-10-09 09:00','S-1004',12,16.50,'90211212',2,3,'Usado','2026-10-09 13:00',12,16.50,198.00,'T-55004','USR00002',1002,NULL,'2026-10-09 09:30',NULL,1),
('V000000010','01','04','20100032458','CT-2026-01','40000001','2026-10-10 08:10','S-1005',50,16.50,'90211101',2,2,'Consumido','2026-10-10 14:00',49,16.70,818.30,'T-55005','USR00002',NULL,NULL,'2026-10-10 08:40',NULL,0);
