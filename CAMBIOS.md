# Cambios al código original de cada grupo

Todo lo demás es el código tal como lo entregó cada grupo. Cada cambio en Java está marcado en el fuente con el comentario `INTEGRACIÓN`.
Los originales siguen intactos en `~/Downloads/trabajos sos`.

| Servicio | Archivo | Qué cambió | Por qué |
|---|---|---|---|
| asociar-factura-vale | controladores, servicios, DTO, repositorios, páginas, `pom.xml` | Se quitó todo lo que no es de factura (registrar, autorizar, atender, anular, PDF, gastos, catálogos) | Era un monolito con las 7 funciones; cada servicio debe tener solo lo suyo |
| asociar-factura-vale | `ValesFacturaService.java` | Acepta vales en estado 2 (CONSUMIDO) y 3 (USADO), y los pendientes incluyen ambos | Atención deja los vales en 2 y nadie pasa de 2 a 3 |
| consulta-vales | `ReporteGastosService.java` | `estado_vale IN (2, 3)` en lugar de `= 3` | Mismo motivo: el gasto existe desde que se atiende el vale |
| emision-vales | `ServicioEmision.java` + su prueba | Código `AAAAMM` + correlativo de 4 dígitos (`2026110006`) en lugar de `0005-23-11-2026` | Atención, factura, autorizar y la base usan 10 dígitos; con el formato viejo un vale emitido no podía atenderse ni facturarse |
| autorizar-vales | `EntornoLocal.java`, `MigradorPostgres.java` | Se acepta cualquier URL PostgreSQL y cualquier nombre de base (antes fijos: `127.0.0.1:5432/services_vales_v1`) | Para usar la base unificada, local y en la nube |
| autorizar-vales | `EntornoLocal.java` | El usuario de conexión puede venir como `rol.proyecto` (`vales_v1_conexion.abcd1234`); la validación y los `GRANT` usan el nombre base | El pooler de Supabase exige ese formato de usuario |

## Lo que se hizo sin tocar código
- **Puertos y conexión a la base**: solo variables de entorno (`run-all.sh`).
- **Nombres de tablas distintos** (`vales`/`logis_vales`, `contrato_vale`/`logis_contrato_vale`, …): vistas en `database/01-compatibilidad.sql`.
- **`vales-api`** (Flyway): modo *baseline* por variable de entorno, para que no recree las tablas.
- **`autorizar-vales`** usa su propio esquema `vales` dentro de la misma base. Sus migraciones se aplican con sus mismos scripts
  (`database/aplicar-autorizar.sh`); su `03-datos-prueba.sql` se reemplaza por `11-autorizar-catalogos-usuarios.sql`
  (zonales compartidas y una jefatura demo por zonal).
- **Sincronización autorizar ↔ tabla compartida**: `database/12-sincronizacion-autorizar.sql` (disparadores en la base).
  Una falla al reflejar nunca bloquea al servicio que escribe.

## Frontend unificado
No cambia el código de ningún servicio. Dos detalles de integración que conviene saber:
- **El proxy no reenvía `Origin`/`Referer`.** `anular-vale` responde `403 Invalid CORS request` a cualquier origen que no conoce; como el navegador solo
  habla con el frontend y este llama a los servicios de servidor a servidor, no hace falta que ningún servicio conozca el origen del frontend.
- **Código del vale:** el servicio de emisión solo devuelve `{codigo, fechaEmision}`; la pantalla de emitir muestra el resto con los datos que ya tiene del formulario.

## Despliegue (Railway + Supabase + Amplify)
Sin cambios de código aparte del de `EntornoLocal.java` (arriba). Todo lo demás es añadido:
- **`Dockerfile` + `railway.json`** en la carpeta de cada servicio (construye con Maven/Gradle y arranca el jar; define el *healthcheck*).
  Cada servicio lee su puerto de `SERVER_PORT` o `PORT`: el `ENTRYPOINT` copia el `PORT` de Railway donde haga falta.
- **`autorizar-vales/backend/entrypoint.sh`**: ese servicio solo lee su configuración de un archivo `.env` y escucha en `127.0.0.1`;
  el script escribe el `.env` desde las variables de Railway y fija `SERVER_ADDRESS=0.0.0.0`.
- **`amplify.yml`** (raíz): construye `frontend/` y escribe las `SVC_*` en `.env.production`.
- **`deploy/preparar.py`**: genera `deploy/generado/` (un solo `supabase.sql`, variables de cada servicio y del frontend).
- **`database/original/backup_vales.plain.sql`**: el respaldo del grupo en SQL plano (`INSERT`), porque el editor de Supabase no admite `COPY`.
- Conexiones: el *session pooler* de Supabase admite pocas; cada servicio usa `SPRING_DATASOURCE_HIKARI_MAXIMUM_POOL_SIZE=3` y `MINIMUM_IDLE=0`.
