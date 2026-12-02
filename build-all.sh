#!/bin/bash
# Compila los 8 servicios, cada uno con el JDK que pide (17, 21 o 25).
# JDKs en ~/tools (jdk21, jdk25) y el 17 del sistema.
ROOT="$(cd "$(dirname "$0")" && pwd)"
J17=/Library/Java/JavaVirtualMachines/temurin-17.jdk/Contents/Home
J21=$HOME/tools/jdk21/Contents/Home
J25=$HOME/tools/jdk25/Contents/Home
export PATH=/usr/local/bin:$PATH
build() { # nombre jdk dir comando...
  local n=$1 jdk=$2 dir=$3; shift 3
  echo ">>> $n (JDK ${jdk##*/})"
  ( cd "$ROOT/servicios/$dir" && JAVA_HOME=${!jdk} "$@" ) > "$ROOT/.logs/build-$n.log" 2>&1 \
    && echo "    OK" || { echo "    FALLÓ (ver .logs/build-$n.log)"; tail -15 "$ROOT/.logs/build-$n.log"; }
}
mkdir -p "$ROOT/.logs"
build anular     J17 anular-vale            mvn -q -DskipTests package
build emision    J17 emision-vales/services/vales-service mvn -q -DskipTests package
build autorizar  J17 autorizar-vales        mvn -q -DskipTests -f backend/pom.xml package
build atencion   J21 atencion-vales         ./gradlew -q bootJar -x test --no-daemon
build factura    J17 asociar-factura-vale   mvn -q -DskipTests package
build pdf        J25 generar-pdf            mvn -q -DskipTests package
build api        J21 vales-api              mvn -q -DskipTests package
build consulta   J17 consulta-vales         mvn -q -DskipTests -f backend/pom.xml package
