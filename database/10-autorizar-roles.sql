-- Cuentas que exige el servicio autorizar-vales (modo "externa"), dentro de la base unificada.
-- Las claves de aquí son solo para local; en producción cámbialas y ponlas en las variables del servicio.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'vales_v1_owner') THEN
    CREATE ROLE vales_v1_owner LOGIN PASSWORD 'local_owner';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'vales_v1_conexion') THEN
    CREATE ROLE vales_v1_conexion LOGIN PASSWORD 'local_conexion';
  END IF;
  EXECUTE format('GRANT CREATE, CONNECT ON DATABASE %I TO vales_v1_owner', current_database());
  EXECUTE format('GRANT CONNECT ON DATABASE %I TO vales_v1_conexion', current_database());
END $$;
GRANT USAGE, CREATE ON SCHEMA public TO vales_v1_owner;
GRANT USAGE ON SCHEMA public TO vales_v1_conexion;
