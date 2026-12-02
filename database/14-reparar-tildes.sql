-- 14-reparar-tildes.sql
-- Repara las tildes que se danaron al copiar el SQL al portapapeles (UTF-8 leido como MacRoman).
-- Solo cambia las secuencias danadas: no borra ni recarga nada. Se puede ejecutar mas de una vez.
-- El archivo esta escrito sin tildes a proposito, para que copiarlo no pueda danarlo.

BEGIN;

CREATE TEMP TABLE _mapa (malo text, bueno text);
INSERT INTO _mapa VALUES
  (chr(8218) || chr(196) || chr(236), chr(8211)),
  (chr(8218) || chr(196) || chr(238), chr(8212)),
  (chr(8218) || chr(196) || chr(242), chr(8216)),
  (chr(8218) || chr(196) || chr(244), chr(8217)),
  (chr(8218) || chr(196) || chr(250), chr(8220)),
  (chr(8218) || chr(196) || chr(249), chr(8221)),
  (chr(8218) || chr(196) || chr(182), chr(8230)),
  (chr(8218) || chr(199) || chr(168), chr(8364)),
  (chr(172) || chr(176), chr(161)),
  (chr(172) || chr(8482), chr(170)),
  (chr(172) || chr(180), chr(171)),
  (chr(172) || chr(8734), chr(176)),
  (chr(172) || chr(8721), chr(183)),
  (chr(172) || chr(8747), chr(186)),
  (chr(172) || chr(170), chr(187)),
  (chr(172) || chr(248), chr(191)),
  (chr(8730) || chr(197), chr(193)),
  (chr(8730) || chr(226), chr(201)),
  (chr(8730) || chr(231), chr(205)),
  (chr(8730) || chr(235), chr(209)),
  (chr(8730) || chr(236), chr(211)),
  (chr(8730) || chr(243), chr(215)),
  (chr(8730) || chr(246), chr(218)),
  (chr(8730) || chr(250), chr(220)),
  (chr(8730) || chr(176), chr(225)),
  (chr(8730) || chr(169), chr(233)),
  (chr(8730) || chr(8800), chr(237)),
  (chr(8730) || chr(177), chr(241)),
  (chr(8730) || chr(8805), chr(243)),
  (chr(8730) || chr(8747), chr(250)),
  (chr(8730) || chr(186), chr(252));

CREATE FUNCTION pg_temp.arreglar(t text) RETURNS text LANGUAGE plpgsql AS $f$
DECLARE r record;
BEGIN
  FOR r IN SELECT malo, bueno FROM _mapa LOOP
    t := replace(t, r.malo, r.bueno);
  END LOOP;
  RETURN t;
END $f$;

CREATE TEMP TABLE _resumen (tipo text, nombre text, cambios bigint);

-- 1) Datos de las tablas. Los disparadores propios se apagan mientras se corrige cada tabla,
--    para que corregir una letra no dispare sincronizaciones ni reglas de estado.
DO $d$
DECLARE c record; n bigint; hay boolean;
BEGIN
  FOR c IN
    SELECT col.table_schema AS esquema, col.table_name AS tabla, col.column_name AS columna, col.udt_name AS tipo
    FROM information_schema.columns col
    JOIN information_schema.tables t USING (table_schema, table_name)
    WHERE col.table_schema IN ('public', 'vales', 'integracion')
      AND t.table_type = 'BASE TABLE'
      AND col.udt_name IN ('text', 'varchar', 'bpchar', 'json', 'jsonb')
      AND col.is_generated = 'NEVER'
    ORDER BY 1, 2, 3
  LOOP
    EXECUTE format('SELECT EXISTS (SELECT 1 FROM %I.%I WHERE %I::text IS DISTINCT FROM pg_temp.arreglar(%I::text))',
                   c.esquema, c.tabla, c.columna, c.columna) INTO hay;
    CONTINUE WHEN NOT hay;
    EXECUTE format('ALTER TABLE %I.%I DISABLE TRIGGER USER', c.esquema, c.tabla);
    EXECUTE format('UPDATE %I.%I SET %I = pg_temp.arreglar(%I::text)%s WHERE %I::text IS DISTINCT FROM pg_temp.arreglar(%I::text)',
                   c.esquema, c.tabla, c.columna, c.columna,
                   CASE WHEN c.tipo IN ('json', 'jsonb') THEN '::' || c.tipo ELSE '' END,
                   c.columna, c.columna);
    GET DIAGNOSTICS n = ROW_COUNT;
    EXECUTE format('ALTER TABLE %I.%I ENABLE TRIGGER USER', c.esquema, c.tabla);
    INSERT INTO _resumen VALUES ('datos', c.esquema || '.' || c.tabla || '.' || c.columna, n);
  END LOOP;
END $d$;

-- 2) Mensajes dentro de las funciones.
DO $d$
DECLARE f record;
BEGIN
  FOR f IN
    SELECT p.oid, n.nspname || '.' || p.proname AS nombre, pg_get_functiondef(p.oid) AS def
    FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname IN ('public', 'vales', 'integracion') AND p.prokind IN ('f', 'p')
      AND NOT EXISTS (SELECT 1 FROM pg_depend dep WHERE dep.objid = p.oid AND dep.deptype = 'e')
  LOOP
    CONTINUE WHEN f.def = pg_temp.arreglar(f.def);
    EXECUTE pg_temp.arreglar(f.def);
    INSERT INTO _resumen VALUES ('funcion', f.nombre, 1);
  END LOOP;
END $d$;

COMMIT;

SELECT tipo, nombre, cambios FROM _resumen
UNION ALL SELECT 'TOTAL', 'celdas y funciones corregidas', coalesce(sum(cambios), 0) FROM _resumen
ORDER BY 1 DESC, 2;
