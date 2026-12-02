SET LOCAL search_path = vales, pg_catalog;

CREATE FUNCTION tiene_rol(p_actor integer, p_rol text, p_zonal text)
RETURNS boolean LANGUAGE sql STABLE SET search_path = pg_catalog, vales, pg_temp AS $$
    SELECT EXISTS (
        SELECT 1 FROM usuario u JOIN usuario_rol ur USING (id_usuario)
        WHERE u.id_usuario = p_actor AND u.activo AND ur.codigo_rol = p_rol
          AND ur.cod_zonal = p_zonal
    );
$$;

CREATE FUNCTION bloquear_vales(p_ids bigint[])
RETURNS SETOF vales LANGUAGE plpgsql SET search_path = pg_catalog, vales, pg_temp AS $$
DECLARE
    cantidad integer;
BEGIN
    IF coalesce(cardinality(p_ids), 0) = 0 THEN
        RAISE EXCEPTION 'Selecciona al menos un vale.' USING ERRCODE = '22023';
    END IF;
    RETURN QUERY SELECT v.* FROM vales v WHERE v.id_vale = ANY(p_ids) ORDER BY v.id_vale FOR UPDATE;
    GET DIAGNOSTICS cantidad = ROW_COUNT;
    IF cantidad <> cardinality(p_ids) THEN
        RAISE EXCEPTION 'La selección contiene vales repetidos o inexistentes.' USING ERRCODE = '22023';
    END IF;
END;
$$;

CREATE FUNCTION autorizar_vales(p_actor integer, p_ids bigint[])
RETURNS SETOF vales LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, vales, pg_temp AS $$
DECLARE
    vale vales;
BEGIN
    FOR vale IN SELECT * FROM bloquear_vales(p_ids) LOOP
        IF NOT tiene_rol(p_actor, 'JEFE', vale.cod_zonal) OR p_actor = vale.registrado_por THEN
            RAISE EXCEPTION 'Debe autorizar otro usuario con rol de jefe de la zonal.' USING ERRCODE = '42501';
        END IF;
        IF vale.estado_vale <> 0 THEN
            RAISE EXCEPTION 'Solo se autorizan vales emitidos.' USING ERRCODE = 'P0001';
        END IF;
        UPDATE vales SET estado_vale = 1, autorizado_por = p_actor, fecha_autorizacion = clock_timestamp()
        WHERE id_vale = vale.id_vale RETURNING * INTO vale;
        INSERT INTO historial_vale (id_vale, id_usuario, accion, fecha)
        VALUES (vale.id_vale, p_actor, 'AUTORIZACION', vale.fecha_autorizacion);
        RETURN NEXT vale;
    END LOOP;
END;
$$;

CREATE FUNCTION contexto_aplicacion(p_actor integer)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, vales, pg_temp AS $$
    SELECT jsonb_build_object(
        'actor', u.id_usuario,
        'nombre', concat_ws(' ', p.nombre, p.ap_paterno, p.ap_materno),
        'roles', coalesce((
            SELECT jsonb_agg(jsonb_build_object('codigo_rol', ur.codigo_rol, 'cod_zonal', ur.cod_zonal))
            FROM usuario_rol ur WHERE ur.id_usuario = u.id_usuario
        ), '[]'::jsonb),
        'zonales', coalesce((
            SELECT jsonb_agg(to_jsonb(z) ORDER BY z.nom_zona) FROM zonal z
            WHERE tiene_rol(p_actor, 'JEFE', z.id_zona) OR tiene_rol(p_actor, 'OPERATIVO', z.id_zona)
        ), '[]'::jsonb)
    )
    FROM usuario u JOIN trabajador t USING (id_trabajador) JOIN persona p USING (dni)
    WHERE u.id_usuario = p_actor AND u.activo;
$$;

CREATE FUNCTION listar_documentos_aplicacion(p_actor integer)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, vales, pg_temp AS $$
    SELECT coalesce(jsonb_agg(
        to_jsonb(v) || jsonb_build_object(
            'id_vale', v.id_vale::text, 'zonal', z.nom_zona, 'localidad', l.nom_localidad,
            'grifo', g.razon_social, 'suministro', s.descripcion,
            'trabajador', concat_ws(' ', p.nombre, p.ap_paterno, p.ap_materno), 'dni_trabajador', p.dni,
            'placa', m.placa, 'zonal_base_unidad', zm.nom_zona,
            'centro_costo', c.descripcion, 'localidad_centro', lc.nom_localidad,
            'referencia_ubicacion_centro', c.ubicacion_referencia, 'unidad_organizativa', o.descripcion,
            'tercero', te.nombre, 'responsables', coalesce(eventos.responsables, '[]'::jsonb)
        ) ORDER BY v.fecha_emision DESC, v.id_vale DESC
    ), '[]'::jsonb)
    FROM vales v
    JOIN zonal z ON z.id_zona = v.cod_zonal
    JOIN localidad l ON l.id_localidad = v.cod_localidad
    JOIN proveedor g USING (cod_proveedor)
    JOIN suministro s USING (id_suministro)
    JOIN trabajador t USING (id_trabajador)
    JOIN persona p USING (dni)
    LEFT JOIN unidad_maquinaria m ON m.codigo = v.codigo_unidad_movil
    LEFT JOIN zonal zm ON zm.id_zona = m.cod_zonal
    LEFT JOIN centro_costo c ON c.cod_centro_costo = v.cod_centrocosto
    LEFT JOIN localidad lc ON lc.id_localidad = c.cod_localidad
    LEFT JOIN unidad_organizativa o ON o.cod_uni_organizativa = v.cod_uni_organizativa
    LEFT JOIN tercero te ON te.codigo_tercero = v.codigo_tercero
    LEFT JOIN LATERAL (
        SELECT jsonb_agg(jsonb_build_object(
            'accion', h.accion, 'fecha', h.fecha,
            'nombre', concat_ws(' ', pe.nombre, pe.ap_paterno, pe.ap_materno),
            'cargo', tr.cargo
        ) ORDER BY h.fecha) AS responsables
        FROM historial_vale h
        JOIN usuario u USING (id_usuario)
        JOIN trabajador tr USING (id_trabajador)
        JOIN persona pe USING (dni)
        WHERE h.id_vale = v.id_vale
    ) eventos ON true
    WHERE tiene_rol(p_actor, 'JEFE', v.cod_zonal);
$$;

REVOKE ALL ON ALL FUNCTIONS IN SCHEMA vales FROM PUBLIC;
GRANT USAGE ON SCHEMA vales TO @usuario_aplicacion@;
GRANT SELECT (id_usuario, login, clave_hash, activo) ON vales.usuario TO @usuario_aplicacion@;
GRANT EXECUTE ON FUNCTION vales.contexto_aplicacion(integer),
    vales.listar_documentos_aplicacion(integer), vales.autorizar_vales(integer, bigint[]) TO @usuario_aplicacion@;
