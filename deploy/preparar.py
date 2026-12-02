#!/usr/bin/env python3
"""
Prepara todo lo que hay que pegar en Supabase, Railway y Amplify.

    python3 deploy/preparar.py "postgresql://postgres.REF:CLAVE@aws-0-REGION.pooler.supabase.com:5432/postgres"

Sin argumento deja marcadores (TU_REF, TU_CLAVE...) para completar a mano.
Se puede ejecutar las veces que haga falta: las claves de los roles se generan una vez (deploy/generado/claves.env).

Genera en deploy/generado/ (carpeta ignorada por git, porque lleva contraseñas):
  supabase.sql        UN solo archivo: pegarlo entero en el SQL Editor de Supabase y ejecutar.
  railway/<svc>.env   variables de cada servicio (Railway > servicio > Variables > Raw Editor).
  amplify.env         variables del frontend (Amplify > Hosting > Environment variables).
  dominios.env        los 8 dominios públicos de Railway; se completa y se vuelve a ejecutar este script.
"""
import re
import secrets
import string
import sys
from pathlib import Path
from urllib.parse import unquote, urlsplit

RAIZ = Path(__file__).resolve().parent.parent
BD = RAIZ / "database"
DB_AUTORIZAR = RAIZ / "servicios/autorizar-vales/backend/src/main/resources/db"
SALIDA = Path(__file__).resolve().parent / "generado"

# ---------------------------------------------------------------- conexión
uri = sys.argv[1] if len(sys.argv) > 1 else ""
if uri:
    u = urlsplit(uri)
    if u.scheme not in ("postgresql", "postgres") or not u.hostname or not u.username:
        sys.exit("La URI debe ser postgresql://usuario:clave@host:5432/postgres")
    HOST, PORT, BASE = u.hostname, u.port or 5432, (u.path or "/postgres").lstrip("/") or "postgres"
    USUARIO, CLAVE = unquote(u.username), unquote(u.password or "")
    if "." not in USUARIO:
        sys.exit("El usuario del pooler de Supabase tiene la forma postgres.<REF>. ¿Copiaste la URI del 'Session pooler'?")
    if PORT == 6543:
        sys.exit("Usa el puerto 5432 (Session pooler). El 6543 (Transaction pooler) no sirve para autorizar-vales (bloqueos de sesión).")
else:
    HOST, PORT, BASE = "aws-0-TU_REGION.pooler.supabase.com", 5432, "postgres"
    USUARIO, CLAVE = "postgres.TU_REF", "TU_CLAVE_DE_SUPABASE"
REF = USUARIO.split(".", 1)[1]

# ---------------------------------------------------------------- claves propias (se generan una sola vez)
SALIDA.mkdir(exist_ok=True)
(SALIDA / "railway").mkdir(exist_ok=True)
arch_claves = SALIDA / "claves.env"
claves = {}
if arch_claves.exists():
    for l in arch_claves.read_text().splitlines():
        if "=" in l and not l.startswith("#"):
            k, v = l.split("=", 1)
            claves[k] = v
alfabeto = string.ascii_letters + string.digits
for k in ("CLAVE_ROL_OWNER", "CLAVE_ROL_CONEXION", "CLAVE_OPERADOR", "CLAVE_ADMIN", "QR_SECRETO"):
    claves.setdefault(k, "".join(secrets.choice(alfabeto) for _ in range(24)))
arch_claves.write_text(
    "# Claves generadas por deploy/preparar.py (no se suben a git).\n"
    "# CLAVE_ROL_OWNER / CLAVE_ROL_CONEXION: cuentas del servicio autorizar-vales dentro de la base.\n"
    "# CLAVE_OPERADOR / CLAVE_ADMIN: contraseñas de los usuarios 'operador' y 'admin' de atencion-vales.\n"
    "# QR_SECRETO: firma de los QR; el mismo valor en generar-pdf y en el frontend.\n"
    + "".join(f"{k}={v}\n" for k, v in claves.items())
)
OWNER, CONEXION, OPERADOR = claves["CLAVE_ROL_OWNER"], claves["CLAVE_ROL_CONEXION"], claves["CLAVE_OPERADOR"]
ADMIN, QR = claves["CLAVE_ADMIN"], claves["QR_SECRETO"]


# ---------------------------------------------------------------- supabase.sql
def leer(p: Path) -> str:
    return p.read_text(encoding="utf-8")


def sin_transaccion(sql: str) -> str:
    """El archivo final es una sola ejecución: quita BEGIN;/COMMIT; propios de cada pieza."""
    return re.sub(r"(?m)^(BEGIN|COMMIT);[ \t]*\r?\n", "", sql)


def bloque(titulo: str, sql: str) -> str:
    return f"\n-- {'=' * 70}\n-- {titulo}\n-- {'=' * 70}\n{sql.strip()}\n"


migraciones = ""
for f in ("01-esquema.sql", "02-autorizacion.sql"):
    sql = sin_transaccion(leer(DB_AUTORIZAR / f)).replace("@usuario_aplicacion@", "vales_v1_conexion")
    # SET LOCAL solo vale dentro de una transacción; aquí se usa SET normal y se restablece al terminar.
    sql = sql.replace("SET LOCAL search_path", "SET search_path")
    if f == "01-esquema.sql":
        # el esquema ya se creó arriba (a nombre del propietario), así el rol no necesita CREATE sobre la base
        sql = sql.replace("CREATE SCHEMA vales;", "CREATE SCHEMA IF NOT EXISTS vales;", 1)
    migraciones += f"\n-- ---- {f} (tal cual lo trae el servicio) ----\n{sql.strip()}\n"
    migraciones += f"INSERT INTO public.vales_migracion (archivo) VALUES ('{f}') ON CONFLICT DO NOTHING;\n"
migraciones += "INSERT INTO public.vales_migracion (archivo) VALUES ('03-datos-prueba.sql') ON CONFLICT DO NOTHING;\n"

sql = f"""-- #####################################################################
--  BASE UNIFICADA DE VALES DE COMBUSTIBLE  -  UN SOLO ARCHIVO PARA SUPABASE
--
--  Cómo usarlo: Supabase > SQL Editor > New query > pegar TODO este archivo > Run.
--  Es una sola ejecución (todo o nada). PRIMERO BORRA lo que haya en public, vales e integracion (paso 1b) y luego
--  crea todo de nuevo, así se puede ejecutar las veces que quieras. Si falla a la mitad no queda nada aplicado.
--  (Para no borrar nada, cambia limpiar := true por false en el paso 1b; en una base ya usada fallará al crear.)
--  Al final muestra un resumen; todas las cifras de la fila deben salir > 0.
-- #####################################################################
SET search_path TO public;

-- ====================================================================
-- 1) Cuentas que exige autorizar-vales (propietario del esquema y cuenta de conexión)
-- ====================================================================
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'vales_v1_owner') THEN
    CREATE ROLE vales_v1_owner LOGIN;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'vales_v1_conexion') THEN
    CREATE ROLE vales_v1_conexion LOGIN;
  END IF;
END $$;
ALTER ROLE vales_v1_owner PASSWORD '{OWNER}';
ALTER ROLE vales_v1_conexion PASSWORD '{CONEXION}';
-- En Supabase "postgres" no es superusuario: necesita ser miembro de las cuentas para actuar en su nombre.
GRANT vales_v1_owner TO CURRENT_USER;
GRANT vales_v1_conexion TO CURRENT_USER;
GRANT USAGE, CREATE ON SCHEMA public TO vales_v1_owner;
GRANT USAGE ON SCHEMA public TO vales_v1_conexion;
-- Puede que Supabase no permita esto sobre la base; no hace falta para que todo funcione.
DO $$
BEGIN
  EXECUTE format('GRANT CREATE, CONNECT ON DATABASE %I TO vales_v1_owner', current_database());
  EXECUTE format('GRANT CONNECT ON DATABASE %I TO vales_v1_conexion', current_database());
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'GRANT sobre la base omitido: %', SQLERRM;
END $$;

-- ====================================================================
-- 1b) LIMPIEZA: borra lo que haya en las tablas del proyecto para dejar solo lo nuevo.
--     Quita los esquemas "vales" e "integracion" y todo lo que haya en "public" (vistas, tablas, secuencias,
--     funciones, tipos), salvo lo que instalan las extensiones. No toca auth, storage, realtime ni demás
--     esquemas de Supabase, ni los usuarios de Supabase Auth.
--     ¡Esto BORRA DATOS! Si NO quieres borrar, cambia  true  por  false  en la línea "limpiar".
-- ====================================================================
DO $$
DECLARE
  limpiar constant boolean := true;
  o record;
BEGIN
  IF NOT limpiar THEN RETURN; END IF;
  DROP SCHEMA IF EXISTS vales CASCADE;
  DROP SCHEMA IF EXISTS integracion CASCADE;
  FOR o IN SELECT c.relname, c.relkind FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
           WHERE n.nspname = 'public' AND c.relkind IN ('v', 'm')
             AND NOT EXISTS (SELECT 1 FROM pg_depend d WHERE d.objid = c.oid AND d.deptype = 'e') LOOP
    EXECUTE format('DROP %s IF EXISTS public.%I CASCADE', CASE o.relkind WHEN 'm' THEN 'MATERIALIZED VIEW' ELSE 'VIEW' END, o.relname);
  END LOOP;
  FOR o IN SELECT c.relname FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
           WHERE n.nspname = 'public' AND c.relkind IN ('r', 'p', 'f')
             AND NOT EXISTS (SELECT 1 FROM pg_depend d WHERE d.objid = c.oid AND d.deptype = 'e') LOOP
    EXECUTE format('DROP TABLE IF EXISTS public.%I CASCADE', o.relname);
  END LOOP;
  FOR o IN SELECT c.relname FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
           WHERE n.nspname = 'public' AND c.relkind = 'S'
             AND NOT EXISTS (SELECT 1 FROM pg_depend d WHERE d.objid = c.oid AND d.deptype = 'e') LOOP
    EXECUTE format('DROP SEQUENCE IF EXISTS public.%I CASCADE', o.relname);
  END LOOP;
  FOR o IN SELECT p.oid::regprocedure AS firma, p.prokind FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
           WHERE n.nspname = 'public' AND p.prokind IN ('f', 'p')
             AND NOT EXISTS (SELECT 1 FROM pg_depend d WHERE d.objid = p.oid AND d.deptype = 'e') LOOP
    EXECUTE format('DROP %s IF EXISTS %s CASCADE', CASE o.prokind WHEN 'p' THEN 'PROCEDURE' ELSE 'FUNCTION' END, o.firma);
  END LOOP;
  FOR o IN SELECT t.typname FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace
           WHERE n.nspname = 'public' AND t.typtype IN ('e', 'd')
             AND NOT EXISTS (SELECT 1 FROM pg_depend d WHERE d.objid = t.oid AND d.deptype = 'e') LOOP
    EXECUTE format('DROP TYPE IF EXISTS public.%I CASCADE', o.typname);
  END LOOP;
  RAISE NOTICE 'Limpieza hecha: public, vales e integracion quedaron vacíos.';
END $$;

CREATE SCHEMA IF NOT EXISTS vales AUTHORIZATION vales_v1_owner;
{bloque("2) Tablas y datos originales del grupo (database/original/backup_vales.dump)", leer(BD / "original/backup_vales.plain.sql"))}
SET search_path TO public;
{bloque("3) Vistas de compatibilidad: una tabla real por concepto (database/01-compatibilidad.sql)", sin_transaccion(leer(BD / "01-compatibilidad.sql")))}
SET search_path TO public;
{bloque("4) Datos de ejemplo: 30 trabajadores, 9 unidades, 4 contratos, 30 vales (database/02-datos-ejemplo.sql)", sin_transaccion(leer(BD / "02-datos-ejemplo.sql")))}
SET search_path TO public;

-- ====================================================================
-- 5) Esquema propio de autorizar-vales (sus migraciones, ejecutadas como su propietario)
--    y registro en public.vales_migracion para que el servicio no las repita al arrancar
-- ====================================================================
SET ROLE vales_v1_owner;
CREATE TABLE IF NOT EXISTS public.vales_migracion (archivo text PRIMARY KEY, aplicado_en timestamptz NOT NULL DEFAULT now());
{migraciones}
RESET ROLE;
SET search_path TO public;
{bloque("6) Catálogos y jefaturas demo de autorizar (database/11-autorizar-catalogos-usuarios.sql)", sin_transaccion(leer(BD / "11-autorizar-catalogos-usuarios.sql")))}
SET search_path TO public;
{bloque("7) Sincronización compartida <-> autorizar (database/12-sincronizacion-autorizar.sql)", sin_transaccion(leer(BD / "12-sincronizacion-autorizar.sql")))}

-- ====================================================================
-- 8) Seguridad: Supabase publica por API REST lo que haya en "public" para los roles anon/authenticated.
--    Aquí solo se entra con las cuentas de los servicios, así que se les quita todo.
-- ====================================================================
DO $$
DECLARE r text; s text; t record;
BEGIN
  FOREACH r IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = r) THEN
      FOREACH s IN ARRAY ARRAY['public', 'vales', 'integracion'] LOOP
        EXECUTE format('REVOKE ALL ON ALL TABLES IN SCHEMA %I FROM %I', s, r);
        EXECUTE format('REVOKE ALL ON ALL SEQUENCES IN SCHEMA %I FROM %I', s, r);
        EXECUTE format('REVOKE ALL ON ALL FUNCTIONS IN SCHEMA %I FROM %I', s, r);
      END LOOP;
      REVOKE USAGE ON SCHEMA vales, integracion FROM anon, authenticated;
      ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon, authenticated;
      ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM anon, authenticated;
      ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON FUNCTIONS FROM anon, authenticated;
    END IF;
  END LOOP;
  -- RLS sin políticas en las tablas del propietario postgres: la API REST no ve nada y los servicios (postgres) siguen igual.
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tableowner = current_user
           AND tablename <> 'vales_migracion' LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t.tablename);
  END LOOP;
END $$;

-- ====================================================================
-- Resumen (todo debe ser > 0)
-- ====================================================================
SELECT (SELECT count(*) FROM public.logis_vales)          AS vales,
       (SELECT count(*) FROM public.trabajador)           AS trabajadores,
       (SELECT count(*) FROM public.contrato_vale)        AS contratos,
       (SELECT count(*) FROM vales.usuario)               AS usuarios_autorizar,
       (SELECT count(*) FROM vales.vales)                 AS vales_en_autorizar,
       (SELECT count(*) FROM public.vales_migracion)      AS migraciones_registradas;
RESET search_path;
"""
(SALIDA / "supabase.sql").write_text(sql, encoding="utf-8")

# ---------------------------------------------------------------- variables de Railway
JDBC = f"jdbc:postgresql://{HOST}:{PORT}/{BASE}"
# Supavisor (session pooler) admite ~15 conexiones por proyecto y hay 8 servicios: pocas y que se liberen.
POOL = [
    "SPRING_DATASOURCE_HIKARI_MAXIMUM_POOL_SIZE=3",
    "SPRING_DATASOURCE_HIKARI_MINIMUM_IDLE=0",
    "SPRING_DATASOURCE_HIKARI_IDLE_TIMEOUT=30000",
]
host_port_base = [f"DB_HOST={HOST}", f"DB_PORT={PORT}", f"DB_NAME={BASE}", f"DB_USER={USUARIO}", "DB_PASSWORD=${{shared.SUPABASE_PASSWORD}}"]
url_user = [f"DB_URL={JDBC}", f"DB_USER={USUARIO}", "DB_PASSWORD=${{shared.SUPABASE_PASSWORD}}"]

SERVICIOS = {
    # clave: (carpeta en el repo [Root Directory en Railway], variables)
    "anular": ("servicios/anular-vale", url_user),
    "emision": ("servicios/emision-vales/services/vales-service", host_port_base),
    "autorizar": ("servicios/autorizar-vales/backend", [
        f"VALES_DB_URL={JDBC}",
        f"VALES_DB_USER=vales_v1_conexion.{REF}",
        "VALES_DB_PASSWORD=${{shared.CLAVE_ROL_CONEXION}}",
        f"VALES_DB_MIGRATION_USER=vales_v1_owner.{REF}",
        "VALES_DB_MIGRATION_PASSWORD=${{shared.CLAVE_ROL_OWNER}}",
    ]),
    "atencion": ("servicios/atencion-vales", [
        "SPRING_PROFILES_ACTIVE=postgres", f"DB_URL={JDBC}", f"DB_USER={USUARIO}", "DB_PASSWORD=${{shared.SUPABASE_PASSWORD}}",
        "OPERADOR_PASSWORD=${{shared.CLAVE_OPERADOR}}", "VALE_TABLE=vales",
        "ADMIN_PASSWORD=${{shared.CLAVE_ADMIN}}",
        "SERVER_ADDRESS=0.0.0.0",  # sin esto solo escucha dentro del contenedor y Railway responde 502
    ]),
    "factura": ("servicios/asociar-factura-vale", [f"DB_URL={JDBC}", f"DB_USERNAME={USUARIO}", "DB_PASSWORD=${{shared.SUPABASE_PASSWORD}}"]),
    "pdf": ("servicios/generar-pdf", url_user + ["QR_SECRETO=${{shared.QR_SECRETO}}"]),
    "api": ("servicios/vales-api", host_port_base + ["SPRING_FLYWAY_BASELINE_ON_MIGRATE=true", "SPRING_FLYWAY_BASELINE_VERSION=3"]),
    "consulta": ("servicios/consulta-vales/backend", url_user),
}
# Secretos: se pegan UNA vez en Railway > proyecto > Shared Variables; los servicios los leen con ${{shared.X}}.
(SALIDA / "railway" / "_compartidas.env").write_text(
    f"SUPABASE_PASSWORD={CLAVE}\nCLAVE_ROL_OWNER={OWNER}\nCLAVE_ROL_CONEXION={CONEXION}\nCLAVE_OPERADOR={OPERADOR}\nCLAVE_ADMIN={ADMIN}\nQR_SECRETO={QR}\n")
for nombre, (_carpeta, vars_) in SERVICIOS.items():
    (SALIDA / "railway" / f"{nombre}.env").write_text("\n".join(vars_ + POOL) + "\n")

# ---------------------------------------------------------------- variables de Amplify
arch_dom = SALIDA / "dominios.env"
dominios = {}
if arch_dom.exists():
    for l in arch_dom.read_text().splitlines():
        if "=" in l and not l.startswith("#"):
            k, v = l.split("=", 1)
            dominios[k.strip()] = v.strip().rstrip("/")
else:
    arch_dom.write_text(
        "# Dominio público de cada servicio en Railway (Settings > Networking > Generate Domain).\n"
        "# Pega aquí cada dirección completa (https://...) y vuelve a ejecutar deploy/preparar.py.\n"
        + "".join(f"{n.upper()}=\n" for n in SERVICIOS)
    )
sin_dominio = [n for n in SERVICIOS if not dominios.get(n.upper())]
amplify = "".join(
    f"SVC_{n.upper()}={dominios.get(n.upper()) or f'https://CAMBIAR-{n}.up.railway.app'}\n" for n in SERVICIOS
) + "AMPLIFY_MONOREPO_APP_ROOT=frontend\n"
# Cuentas de servicio (en producción son obligatorias) y firma de los QR. Las de autorizar son las demo del SQL.
amplify += (
    f"QR_SECRETO={QR}\n"
    f"ATENCION_USUARIO=operador\nATENCION_CLAVE={OPERADOR}\n"
    f"ATENCION_ADMIN_USUARIO=admin\nATENCION_ADMIN_CLAVE={ADMIN}\n"
    "AUTORIZAR_USUARIO=demo.jefe.piura\nAUTORIZAR_CLAVE=demo\n"
    "AUTORIZAR_ADMIN_USUARIO=demo.admin\nAUTORIZAR_ADMIN_CLAVE=demo\n"
)
(SALIDA / "amplify.env").write_text(amplify)

# ---------------------------------------------------------------- resumen
print(f"Listo. Archivos en {SALIDA.relative_to(RAIZ)}/")
print(f"  supabase.sql ({len(sql.splitlines())} líneas)   <- pegar entero en el SQL Editor de Supabase")
print("  railway/*.env (8)   <- Variables > Raw Editor de cada servicio")
print("  amplify.env         <- Variables de entorno de Amplify" + (f"  (faltan dominios: {', '.join(sin_dominio)})" if sin_dominio else ""))
print("  claves.env          <- claves generadas (operador de atención, cuentas de autorizar)")
if not uri:
    print("\nNo diste la URI de Supabase: los archivos llevan TU_REF / TU_CLAVE_DE_SUPABASE.")
    print('Cuando la tengas: python3 deploy/preparar.py "postgresql://postgres.REF:CLAVE@aws-0-REGION.pooler.supabase.com:5432/postgres"')
print("\nRoot Directory de cada servicio en Railway:")
for n, (c, _) in SERVICIOS.items():
    print(f"  {n:10s} {c}")
