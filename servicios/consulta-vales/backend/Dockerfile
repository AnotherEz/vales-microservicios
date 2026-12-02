# Construcción y ejecución para Railway. Raíz del servicio (Root Directory) = esta carpeta.
FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /app
COPY pom.xml .
RUN mvn -q -B dependency:go-offline
COPY src ./src
RUN mvn -q -B -DskipTests clean package

FROM eclipse-temurin:17-jre
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=70 -XX:+UseSerialGC -Xss512k -XX:TieredStopAtLevel=1"
# Railway define PORT; cada servicio lee su puerto de una variable distinta (SERVER_PORT o PORT).
ENTRYPOINT ["sh", "-c", "export SERVER_PORT=${SERVER_PORT:-$PORT}; exec java -jar app.jar"]
