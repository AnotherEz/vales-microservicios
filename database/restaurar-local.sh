#!/bin/bash
# Crea la base unificada local: respaldo del grupo + vistas de compatibilidad (+ datos de ejemplo opcionales).
# Requiere PostgreSQL 18 (pg_restore 18) en ~/tools/pg18-edb y el servidor corriendo en el puerto 5440.
set -e
BIN=$HOME/tools/pg18-edb/pgsql/bin; D="$(cd "$(dirname "$0")" && pwd)"; P="-p ${PGPORT:-5440} -U postgres"
$BIN/dropdb $P --if-exists vales; $BIN/createdb $P vales
$BIN/pg_restore $P -d vales --no-owner "$D/original/backup_vales.dump" 2>&1 | grep -v 'schema "public" already exists' | grep -v "^Command was" | grep -v '^$' || true
$BIN/psql $P -d vales -v ON_ERROR_STOP=1 -q -f "$D/01-compatibilidad.sql"
[ -f "$D/02-datos-ejemplo.sql" ] && $BIN/psql $P -d vales -v ON_ERROR_STOP=1 -q -f "$D/02-datos-ejemplo.sql"
[ -x "$D/aplicar-autorizar.sh" ] && "$D/aplicar-autorizar.sh"
echo "Base 'vales' lista."
