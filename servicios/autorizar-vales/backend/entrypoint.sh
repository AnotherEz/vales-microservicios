#!/bin/sh
# autorizar-vales solo lee su configuración de un archivo .env (no de variables de entorno).
# Aquí se arma ese archivo con las variables que define Railway; el código del servicio no cambia.
set -e
: "${VALES_DB_URL:?Falta VALES_DB_URL}" "${VALES_DB_PASSWORD:?Falta VALES_DB_PASSWORD}" "${VALES_DB_MIGRATION_PASSWORD:?Falta VALES_DB_MIGRATION_PASSWORD}"
umask 077
{
  echo "VALES_PORT=${PORT:-8080}"
  echo "VALES_DB_MODE=externa"
  echo "VALES_DB_URL=$VALES_DB_URL"
  echo "VALES_DB_USER=${VALES_DB_USER:-vales_v1_conexion}"
  echo "VALES_DB_PASSWORD=$VALES_DB_PASSWORD"
  echo "VALES_DB_MIGRATION_USER=${VALES_DB_MIGRATION_USER:-vales_v1_owner}"
  echo "VALES_DB_MIGRATION_PASSWORD=$VALES_DB_MIGRATION_PASSWORD"
} > .env
# El servicio escucha en 127.0.0.1 por defecto; en la nube debe aceptar conexiones externas.
export SERVER_ADDRESS="${SERVER_ADDRESS:-0.0.0.0}"
exec java -jar app.jar
