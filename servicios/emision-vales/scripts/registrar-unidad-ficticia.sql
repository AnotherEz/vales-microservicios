-- Unidad ficticia de ejemplo; PostgreSQL asigna el código automáticamente.
INSERT INTO public.unidad_maquinaria (descripcion, tipo_vehiculo, placa)
VALUES ('UNIDAD FICTICIA DE PRUEBA', 'VEHICULO DE PRUEBA', 'FICT-01')
RETURNING codigo, descripcion, tipo_vehiculo, placa;
