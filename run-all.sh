#!/bin/bash
# Levanta los 8 servicios en local, cada uno en su puerto, contra UNA sola base (PostgreSQL 18, puerto 5440).
# Uso: ./run-all.sh [start|stop|status]      (start incluye el frontend unificado en :3100)
ROOT="$(cd "$(dirname "$0")" && pwd)"; S="$ROOT/servicios"; L="$ROOT/.logs"; mkdir -p "$L"
J17=/Library/Java/JavaVirtualMachines/temurin-17.jdk/Contents/Home
J21=$HOME/tools/jdk21/Contents/Home
J25=$HOME/tools/jdk25/Contents/Home
PGHOST_=localhost; PGPORT_=5440; PGDB_=vales; PGUSER_=postgres; PGPASS_=postgres
JDBC="jdbc:postgresql://$PGHOST_:$PGPORT_/$PGDB_"

# nombre|puerto|jdk|directorio donde se ejecuta|jar
SERVICIOS=(
 "anular|8101|$J17|anular-vale|target/vales.jar"
 "emision|8102|$J17|emision-vales/services/vales-service|target/vales-service-0.0.1-SNAPSHOT.jar"
 "autorizar|8103|$J17|autorizar-vales|backend/target/services-vales-v1.jar"
 "atencion|8104|$J21|atencion-vales|build/libs/vales-atencion-1.0.0.jar"
 "factura|8105|$J17|asociar-factura-vale|target/abastecimiento-servicios-0.0.1-SNAPSHOT.jar"
 "pdf|8106|$J25|generar-pdf|target/microservicio-generarPDF-0.0.1-SNAPSHOT.jar"
 "api|8107|$J21|vales-api|target/vales-api-1.0.0.jar"
 "consulta|8108|$J17|consulta-vales|backend/target/vales-consulta.jar"
)

arrancar() {
  IFS='|' read -r n port jdk dir jar <<<"$1"
  cd "$S/$dir" || return
  # variables de entorno por servicio (solo configuración, sin tocar su código)
  local E=("PATH=$PATH")
  case $n in
    anular)    E+=(PORT=$port DB_URL=$JDBC DB_USER=$PGUSER_ DB_PASSWORD=$PGPASS_) ;;
    emision)   E+=(SERVER_PORT=$port DB_HOST=$PGHOST_ DB_PORT=$PGPORT_ DB_NAME=$PGDB_ DB_USER=$PGUSER_ DB_PASSWORD=$PGPASS_) ;;
    autorizar) # modo "externa": usa la base unificada (lee su configuración del archivo .env, que es local y no se versiona)
               cat > .env <<ENV
VALES_PORT=$port
VALES_DB_MODE=externa
VALES_DB_URL=$JDBC
VALES_DB_USER=vales_v1_conexion
VALES_DB_PASSWORD=local_conexion
VALES_DB_MIGRATION_USER=vales_v1_owner
VALES_DB_MIGRATION_PASSWORD=local_owner
ENV
               ;;
    atencion)  E+=(PORT=$port SPRING_PROFILES_ACTIVE=postgres DB_URL=$JDBC DB_USER=$PGUSER_ DB_PASSWORD=$PGPASS_ OPERADOR_PASSWORD=demo1234 ADMIN_PASSWORD=demo1234 VALE_TABLE=vales) ;;
    factura)   E+=(SERVER_PORT=$port DB_URL=$JDBC DB_USERNAME=$PGUSER_ DB_PASSWORD=$PGPASS_) ;;
    pdf)       # QR_SECRETO firma el QR del vale: debe ser el mismo que usa el frontend (frontend/.env.local); sin él ambos usan el de desarrollo
               local QRS="${QR_SECRETO:-$(grep -E '^QR_SECRETO=' "$ROOT/frontend/.env.local" 2>/dev/null | head -1 | cut -d= -f2-)}"
               E+=(SERVER_PORT=$port DB_URL=$JDBC DB_USER=$PGUSER_ DB_PASSWORD=$PGPASS_ QR_SECRETO="$QRS") ;;
    api)       E+=(SERVER_PORT=$port DB_HOST=$PGHOST_ DB_PORT=$PGPORT_ DB_NAME=$PGDB_ DB_USER=$PGUSER_ DB_PASSWORD=$PGPASS_
                   SPRING_FLYWAY_BASELINE_ON_MIGRATE=true SPRING_FLYWAY_BASELINE_VERSION=3) ;;
    consulta)  E+=(PORT=$port DB_URL=$JDBC DB_USER=$PGUSER_ DB_PASSWORD=$PGPASS_) ;;
  esac
  nohup env "${E[@]}" "$jdk/bin/java" -jar "$jar" > "$L/$n.log" 2>&1 &
  echo $! > "$L/$n.pid"; echo "  $n -> :$port (pid $!)"
}

# Frontend unificado (Next.js). Habla con los 8 servicios a través de su propio proxy /svc/<servicio>.
FRONT_PORT=3100
front_start() {
  cd "$ROOT/frontend" || return
  [ -d node_modules ] || npm install --no-audit --no-fund
  nohup npx next dev -p $FRONT_PORT > "$L/front.log" 2>&1 &
  echo $! > "$L/front.pid"; echo "  front -> :$FRONT_PORT (pid $!)"
}

case "${1:-start}" in
  start)  for s in "${SERVICIOS[@]}"; do arrancar "$s"; done; front_start ;;
  stop)   for s in "${SERVICIOS[@]}" "front"; do n=${s%%|*}; [ -f "$L/$n.pid" ] && kill "$(cat "$L/$n.pid")" 2>/dev/null && rm "$L/$n.pid" && echo "  detenido $n"; done ;;
  status) for s in "${SERVICIOS[@]}"; do IFS='|' read -r n port _ <<<"$s"
            c=$(curl -s -o /dev/null -w '%{http_code}' --max-time 2 "http://localhost:$port/" 2>/dev/null); echo "  $n :$port  http=$c"; done
          c=$(curl -s -o /dev/null -w '%{http_code}' --max-time 2 "http://localhost:$FRONT_PORT/" 2>/dev/null); echo "  front :$FRONT_PORT  http=$c" ;;
  front-prod) # Modo producción: compila una vez y sirve rápido (sin compilar cada pantalla al abrirla). Sustituye al modo desarrollo.
          [ -f "$L/front.pid" ] && kill "$(cat "$L/front.pid")" 2>/dev/null; sleep 1
          cd "$ROOT/frontend" || exit 1; npx next build && { nohup npx next start -p $FRONT_PORT > "$L/front.log" 2>&1 & echo $! > "$L/front.pid"; echo "  front (producción) -> :$FRONT_PORT"; } ;;
  front)  front_start ;;
esac
