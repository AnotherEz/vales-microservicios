-- =====================================================================
-- Base unificada de vales de combustible
-- Se aplica DESPUES de restaurar database/original/backup_vales.dump
--
-- Cada grupo usó nombres distintos para las mismas tablas. Aquí queda una
-- sola tabla real por concepto y los otros nombres son VISTAS sobre ella,
-- así lo que escribe un servicio lo ven todos los demás.
--
--   tabla real             vistas de compatibilidad
--   ---------------------  -------------------------------------------
--   logis_vales            vales  (columnas renombradas, escribible)
--   contrato_vale          logis_contrato_vale
--   unidad_maquinaria      logis_unidad_maquinaria
--   zonal                  logis_zonal
--   localidad              logis_localidad
--   centro_costo           logis_centro_costo
--
-- Es idempotente: se puede ejecutar varias veces.
-- =====================================================================

-- 1) Quitar las copias VACÍAS que el respaldo trae como tablas.
--    Si alguna tuviera filas, se aborta para no perder datos.
DO $$
DECLARE t text; n bigint;
BEGIN
  FOREACH t IN ARRAY ARRAY['vales', 'logis_contrato_vale'] LOOP
    IF EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace s ON s.oid = c.relnamespace
               WHERE s.nspname = 'public' AND c.relname = t AND c.relkind = 'r') THEN
      EXECUTE format('SELECT count(*) FROM public.%I', t) INTO n;
      IF n > 0 THEN
        RAISE EXCEPTION 'La tabla % tiene % filas; fusiónala a mano antes de convertirla en vista', t, n;
      END IF;
      EXECUTE format('DROP TABLE public.%I', t);
    END IF;
  END LOOP;
END $$;

-- 2) Vistas simples (renombre de tabla, escribibles de forma automática)
CREATE OR REPLACE VIEW logis_contrato_vale     AS SELECT * FROM contrato_vale;
CREATE OR REPLACE VIEW logis_unidad_maquinaria AS SELECT * FROM unidad_maquinaria;
CREATE OR REPLACE VIEW logis_zonal             AS SELECT * FROM zonal;
CREATE OR REPLACE VIEW logis_localidad         AS SELECT * FROM localidad;
CREATE OR REPLACE VIEW logis_centro_costo      AS SELECT * FROM centro_costo;

-- 3) Vista "vales" sobre logis_vales (nombres de columna distintos)
CREATE OR REPLACE VIEW vales AS
SELECT codigo_vale,
       cod_zonal,
       cod_localidad,
       cod_proveedor,
       nrocontrato,
       cod_trabajador,
       fecha_emision,
       id_suministro,
       cantidad_emitida,
       precio                        AS precio_contrato,
       cod_centrocosto,
       codigo_unidad                 AS codigo_unidad_movil,
       estado_vale,
       observacion,
       fecha_consumo,
       cantidad_consumida,
       precio_real,
       importe,
       ticket,
       usuario,
       codigo_factura,
       observacion_anulacion,
       fecha_operacion_autorizacion  AS fecha_autorizacion,
       fecha_anulacion,
       CASE WHEN estado_comprobante THEN 1 ELSE 0 END AS estado_comprobante
FROM logis_vales;

ALTER VIEW vales ALTER COLUMN fecha_emision SET DEFAULT CURRENT_TIMESTAMP;
ALTER VIEW vales ALTER COLUMN estado_vale   SET DEFAULT 0;

CREATE OR REPLACE FUNCTION vales_vista_insert() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO logis_vales (codigo_vale, cod_zonal, cod_localidad, cod_proveedor, nrocontrato,
      cod_trabajador, fecha_emision, id_suministro, cantidad_emitida, precio, cod_centrocosto,
      codigo_unidad, estado_vale, observacion, fecha_consumo, cantidad_consumida, precio_real,
      importe, ticket, usuario, codigo_factura, observacion_anulacion,
      fecha_operacion_autorizacion, fecha_anulacion, estado_comprobante)
  VALUES (NEW.codigo_vale, NEW.cod_zonal, NEW.cod_localidad, NEW.cod_proveedor, NEW.nrocontrato,
      NEW.cod_trabajador, NEW.fecha_emision, NEW.id_suministro, NEW.cantidad_emitida, NEW.precio_contrato,
      NEW.cod_centrocosto, NEW.codigo_unidad_movil, NEW.estado_vale, NEW.observacion, NEW.fecha_consumo,
      NEW.cantidad_consumida, NEW.precio_real, NEW.importe, NEW.ticket, NEW.usuario, NEW.codigo_factura,
      NEW.observacion_anulacion, NEW.fecha_autorizacion, NEW.fecha_anulacion,
      COALESCE(NEW.estado_comprobante, 0) <> 0);
  RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION vales_vista_update() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  UPDATE logis_vales SET
      codigo_vale = NEW.codigo_vale, cod_zonal = NEW.cod_zonal, cod_localidad = NEW.cod_localidad,
      cod_proveedor = NEW.cod_proveedor, nrocontrato = NEW.nrocontrato, cod_trabajador = NEW.cod_trabajador,
      fecha_emision = NEW.fecha_emision, id_suministro = NEW.id_suministro,
      cantidad_emitida = NEW.cantidad_emitida, precio = NEW.precio_contrato,
      cod_centrocosto = NEW.cod_centrocosto, codigo_unidad = NEW.codigo_unidad_movil,
      estado_vale = NEW.estado_vale, observacion = NEW.observacion, fecha_consumo = NEW.fecha_consumo,
      cantidad_consumida = NEW.cantidad_consumida, precio_real = NEW.precio_real, importe = NEW.importe,
      ticket = NEW.ticket, usuario = NEW.usuario, codigo_factura = NEW.codigo_factura,
      observacion_anulacion = NEW.observacion_anulacion,
      fecha_operacion_autorizacion = NEW.fecha_autorizacion, fecha_anulacion = NEW.fecha_anulacion,
      estado_comprobante = COALESCE(NEW.estado_comprobante, 0) <> 0
  WHERE codigo_vale = OLD.codigo_vale;
  RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION vales_vista_delete() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  DELETE FROM logis_vales WHERE codigo_vale = OLD.codigo_vale;
  RETURN OLD;
END $$;

DROP TRIGGER IF EXISTS vales_ins ON vales;
DROP TRIGGER IF EXISTS vales_upd ON vales;
DROP TRIGGER IF EXISTS vales_del ON vales;
CREATE TRIGGER vales_ins INSTEAD OF INSERT ON vales FOR EACH ROW EXECUTE FUNCTION vales_vista_insert();
CREATE TRIGGER vales_upd INSTEAD OF UPDATE ON vales FOR EACH ROW EXECUTE FUNCTION vales_vista_update();
CREATE TRIGGER vales_del INSTEAD OF DELETE ON vales FOR EACH ROW EXECUTE FUNCTION vales_vista_delete();
