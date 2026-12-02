-- =====================================================================
-- Sincronización entre la tabla compartida (public.logis_vales) y el modelo
-- propio del servicio autorizar-vales (esquema "vales").
--
--   compartida -> autorizar : cada vale EMITIDO(0) o AUTORIZADO(1) se refleja ("espejo")
--                             para que la jefatura lo vea y lo autorice.
--   autorizar -> compartida : al autorizar (0 -> 1) se actualiza logis_vales
--                             (estado 1 + fecha de autorización).
--   Si el vale pasa a otro estado (2 usado, 3, 4 anulado...) el espejo se retira.
--
-- Una falla al reflejar NUNCA bloquea al servicio que escribe: solo emite un WARNING.
-- Se aplica después de 10, de las migraciones del servicio y de 11.
-- =====================================================================
CREATE SCHEMA IF NOT EXISTS integracion;

CREATE OR REPLACE FUNCTION integracion.espejar(p_codigo text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS $$
DECLARE
  v        public.logis_vales%ROWTYPE;
  m_id     bigint;
  m_estado smallint;
  p        record;
  id_trab  integer;
  u_reg    integer;
  u_sis    integer;
  id_nuevo bigint;
  contrato text;
BEGIN
  SELECT * INTO v FROM public.logis_vales WHERE codigo_vale = p_codigo;
  SELECT id_vale, estado_vale INTO m_id, m_estado FROM vales.vales WHERE codigo_vale = p_codigo LIMIT 1;

  -- 1) El vale ya no existe o salió de los estados que maneja autorizar: retirar el espejo.
  IF v.codigo_vale IS NULL OR v.estado_vale IS NULL OR v.estado_vale NOT IN (0, 1) THEN
    IF m_id IS NOT NULL THEN
      DELETE FROM vales.historial_vale WHERE id_vale = m_id;
      DELETE FROM vales.vales WHERE id_vale = m_id;
    END IF;
    RETURN;
  END IF;

  -- 2) Vales que el modelo de autorizar no puede representar: se ignoran.
  IF v.codigo_vale !~ '^[0-9]{10}$' OR coalesce(v.cantidad_emitida, 0) <= 0 OR coalesce(v.precio, 0) <= 0
     OR v.cod_trabajador IS NULL
     OR NOT EXISTS (SELECT 1 FROM public.localidad l WHERE l.id_localidad = v.cod_localidad AND l.id_zona = v.cod_zonal) THEN
    RETURN;
  END IF;

  -- 3) Espejo ya autorizado: no se toca. Espejo emitido: se rehace (por si el vale se editó).
  IF m_id IS NOT NULL THEN
    IF m_estado = 1 THEN RETURN; END IF;
    DELETE FROM vales.historial_vale WHERE id_vale = m_id;
    DELETE FROM vales.vales WHERE id_vale = m_id;
  END IF;

  -- 4) Catálogos que necesita el vale
  INSERT INTO vales.zonal SELECT id_zona, nom_zona FROM public.zonal WHERE id_zona = v.cod_zonal ON CONFLICT DO NOTHING;
  INSERT INTO vales.localidad (id_localidad, id_zona, nom_localidad)
    SELECT id_localidad, id_zona, nom_localidad FROM public.localidad WHERE id_localidad = v.cod_localidad ON CONFLICT DO NOTHING;
  INSERT INTO vales.proveedor SELECT cod_proveedor, razon_social FROM public.proveedor WHERE cod_proveedor = v.cod_proveedor
    ON CONFLICT DO NOTHING;
  IF NOT EXISTS (SELECT 1 FROM vales.proveedor WHERE cod_proveedor = v.cod_proveedor) THEN RETURN; END IF;

  contrato := NULL;
  IF v.nrocontrato IS NOT NULL THEN
    INSERT INTO vales.contrato_vale (cod_contrato, ruc)
      SELECT cod_contrato, ruc FROM public.contrato_vale WHERE cod_contrato = v.nrocontrato AND ruc = v.cod_proveedor
      ON CONFLICT DO NOTHING;
    SELECT cod_contrato INTO contrato FROM vales.contrato_vale WHERE cod_contrato = v.nrocontrato AND ruc = v.cod_proveedor;
  END IF;

  INSERT INTO vales.suministro (id_suministro, descripcion)
    VALUES (coalesce(v.id_suministro, 'SIN-SUMINISTRO'),
            CASE WHEN v.id_suministro IS NULL THEN 'Sin suministro' ELSE 'Suministro ' || v.id_suministro END)
    ON CONFLICT DO NOTHING;

  IF v.cod_centrocosto IS NOT NULL THEN
    INSERT INTO vales.centro_costo (cod_centro_costo, descripcion)
      SELECT cod_centro_costo, descripcion FROM public.centro_costo WHERE cod_centro_costo = v.cod_centrocosto ON CONFLICT DO NOTHING;
  END IF;

  IF v.codigo_unidad IS NOT NULL THEN
    INSERT INTO vales.unidad_maquinaria (codigo, descripcion, tipo_vehiculo, placa, cod_zonal) OVERRIDING SYSTEM VALUE
      SELECT codigo, descripcion, coalesce(tipo_vehiculo, 'N/D'), coalesce(placa, 'S/P-' || codigo), v.cod_zonal
      FROM public.unidad_maquinaria WHERE codigo = v.codigo_unidad ON CONFLICT DO NOTHING;
  END IF;

  -- 5) Trabajador y su usuario (inactivo: solo sirve como "registrado por")
  SELECT t.dni, pe.nombre, pe.ap_paterno, pe.ap_materno INTO p
  FROM public.trabajador t JOIN public.persona pe ON pe.codigo_persona = t.codigo_persona
  WHERE t.dni = v.cod_trabajador;
  IF NOT FOUND OR p.dni !~ '^[0-9]{8}$' THEN RETURN; END IF;

  INSERT INTO vales.persona (dni, nombre, ap_paterno, ap_materno) VALUES (p.dni, p.nombre, p.ap_paterno, p.ap_materno)
    ON CONFLICT DO NOTHING;
  INSERT INTO vales.trabajador (dni, cargo, cod_zonal, cod_localidad) VALUES (p.dni, 'Trabajador', v.cod_zonal, v.cod_localidad)
    ON CONFLICT DO NOTHING;
  SELECT id_trabajador INTO id_trab FROM vales.trabajador WHERE dni = p.dni;
  INSERT INTO vales.usuario (login, id_trabajador, clave_hash, activo)
    VALUES ('trab.' || p.dni, id_trab, '{noop}' || md5(random()::text), false) ON CONFLICT DO NOTHING;
  SELECT id_usuario INTO u_reg FROM vales.usuario WHERE id_trabajador = id_trab;
  SELECT u.id_usuario INTO u_sis FROM vales.usuario u WHERE u.login = 'sistema.externo';

  -- 6) El vale
  INSERT INTO vales.vales (codigo_vale, cod_zonal, cod_localidad, cod_proveedor, nrocontrato, id_trabajador,
                           fecha_emision, id_suministro, cantidad_emitida, precio_referencial,
                           cod_centrocosto, codigo_unidad_movil, estado_vale, observacion,
                           registrado_por, registrado_en, autorizado_por, fecha_autorizacion)
  VALUES (v.codigo_vale, v.cod_zonal, v.cod_localidad, v.cod_proveedor, contrato, id_trab,
          v.fecha_emision::date, coalesce(v.id_suministro, 'SIN-SUMINISTRO'), v.cantidad_emitida, v.precio,
          (SELECT cod_centro_costo FROM vales.centro_costo WHERE cod_centro_costo = v.cod_centrocosto),
          (SELECT codigo FROM vales.unidad_maquinaria WHERE codigo = v.codigo_unidad),
          v.estado_vale, v.observacion,
          u_reg, v.fecha_emision,
          CASE WHEN v.estado_vale = 1 THEN u_sis END,
          CASE WHEN v.estado_vale = 1 THEN coalesce(v.fecha_operacion_autorizacion, now()) END)
  RETURNING id_vale INTO id_nuevo;

  INSERT INTO vales.historial_vale (id_vale, id_usuario, accion, fecha) VALUES (id_nuevo, u_reg, 'EMISION', v.fecha_emision);
  IF v.estado_vale = 1 THEN
    INSERT INTO vales.historial_vale (id_vale, id_usuario, accion, fecha)
    VALUES (id_nuevo, u_sis, 'AUTORIZACION', coalesce(v.fecha_operacion_autorizacion, now()));
  END IF;
END $$;

-- compartida -> autorizar
CREATE OR REPLACE FUNCTION integracion.trg_compartida() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS $$
BEGIN
  IF coalesce(current_setting('integracion.sync', true), '') = '1' THEN
    RETURN NULL;                                   -- el cambio vino de autorizar: no volver a reflejarlo
  END IF;
  BEGIN
    IF TG_OP = 'DELETE' THEN
      PERFORM integracion.espejar(OLD.codigo_vale);
    ELSE
      IF TG_OP = 'UPDATE' AND OLD.codigo_vale <> NEW.codigo_vale THEN
        PERFORM integracion.espejar(OLD.codigo_vale);
      END IF;
      PERFORM integracion.espejar(NEW.codigo_vale);
    END IF;
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'integracion: no se pudo reflejar el vale en autorizar (%): %', coalesce(NEW.codigo_vale, OLD.codigo_vale), SQLERRM;
  END;
  RETURN NULL;
END $$;

DROP TRIGGER IF EXISTS espejo_autorizar ON public.logis_vales;
CREATE TRIGGER espejo_autorizar AFTER INSERT OR UPDATE OR DELETE ON public.logis_vales
  FOR EACH ROW EXECUTE FUNCTION integracion.trg_compartida();

-- autorizar -> compartida
CREATE OR REPLACE FUNCTION integracion.trg_autorizado() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS $$
BEGIN
  PERFORM set_config('integracion.sync', '1', true);
  UPDATE public.logis_vales
     SET estado_vale = 1,
         fecha_operacion_autorizacion = (NEW.fecha_autorizacion AT TIME ZONE 'America/Lima')
   WHERE codigo_vale = NEW.codigo_vale AND estado_vale = 0;
  PERFORM set_config('integracion.sync', '', true);
  RETURN NULL;
END $$;

DROP TRIGGER IF EXISTS autorizado_a_compartida ON vales.vales;
CREATE TRIGGER autorizado_a_compartida AFTER UPDATE OF estado_vale ON vales.vales
  FOR EACH ROW WHEN (OLD.estado_vale = 0 AND NEW.estado_vale = 1)
  EXECUTE FUNCTION integracion.trg_autorizado();

-- Carga inicial: reflejar lo que ya existe
SELECT count(*) AS vales_reflejados FROM (SELECT integracion.espejar(codigo_vale) FROM public.logis_vales WHERE estado_vale IN (0, 1)) x;
