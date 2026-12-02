#!/bin/bash
# Instala en la base unificada el esquema de autorizar-vales + su sincronización con logis_vales.
# Usa los mismos scripts SQL del servicio (sin modificarlos) y deja registradas sus migraciones,
# así el servicio al arrancar no las repite.
set -e
BIN=$HOME/tools/pg18-edb/pgsql/bin; D="$(cd "$(dirname "$0")" && pwd)"
SQL="$D/../servicios/autorizar-vales/backend/src/main/resources/db"
PORT=${PGPORT:-5440}; DB=${PGDATABASE_UNIFICADA:-vales}
adm() { $BIN/psql -p $PORT -U postgres -d $DB -v ON_ERROR_STOP=1 -q "$@"; }
own() { $BIN/psql -p $PORT -U vales_v1_owner -d $DB -v ON_ERROR_STOP=1 -q "$@"; }

adm -f "$D/10-autorizar-roles.sql"
own -c "CREATE TABLE IF NOT EXISTS public.vales_migracion (archivo text PRIMARY KEY, aplicado_en timestamptz NOT NULL DEFAULT now())"
for f in 01-esquema.sql 02-autorizacion.sql; do
  if [ "$(own -Atc "SELECT count(*) FROM public.vales_migracion WHERE archivo='$f'")" = "0" ]; then
    sed -e 's/@usuario_aplicacion@/vales_v1_conexion/g' -e '/^BEGIN;[[:space:]]*$/d' -e '/^COMMIT;[[:space:]]*$/d' "$SQL/$f" > /tmp/_mig_$f
    own --single-transaction -f /tmp/_mig_$f
    own -c "INSERT INTO public.vales_migracion (archivo) VALUES ('$f')"; rm -f /tmp/_mig_$f
    echo "  migración $f aplicada"
  fi
done
# 03-datos-prueba.sql se sustituye por 11 (catálogos compartidos + jefaturas); se marca como aplicada
own -c "INSERT INTO public.vales_migracion (archivo) VALUES ('03-datos-prueba.sql') ON CONFLICT DO NOTHING"
adm -f "$D/11-autorizar-catalogos-usuarios.sql" >/dev/null
adm -f "$D/12-sincronizacion-autorizar.sql"
adm -f "$D/13-autorizar-admin.sql" >/dev/null
echo "Autorizar integrado."
