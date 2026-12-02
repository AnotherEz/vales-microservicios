# vales-api

Microservicio **de solo lectura** para consultar vales (Spring Boot 3.5, Java 21, PostgreSQL).

## Requisitos
JDK 21 y PostgreSQL 17. La base `vales` debe existir; el esquema y los datos los crea Flyway al iniciar.

## Configuración (variables de entorno)
`DB_HOST=localhost DB_PORT=5432 DB_NAME=vales DB_USER=postgres DB_PASSWORD=postgres SERVER_PORT=8085`

Vista gráfica: <http://localhost:8085/> · Salud: <http://localhost:8085/actuator/health>

## Bruno
Abrir la carpeta `bruno/` desde Bruno (*Open Collection*) y elegir el entorno `local` o `remoto` (ver `bruno/README.md`).

## Endpoints (GET)
`/api/vales` (filtros: estado, zonal, localidad, proveedor, contrato, trabajador, centroCosto, unidad, ticket, suministro, desde, hasta, q, sort, dir, page, size) ·
`/api/vales/{codigo}` · `/api/vales/resumen` · `/api/trabajadores[?q=]` · `/api/trabajadores/{dni}/vales` · `/api/contratos[/{cod}]` · `/api/catalogos/{zonales|localidades|proveedores|centros-costo|unidades|estados|unidades-organizativas}`

## Datos
- `V1__esquema.sql`: esquema de la base de datos.
- `V2__catalogos.sql`: catálogos de referencia. `V3__datos_demo.sql`: **vales/trabajadores ficticios de demostración**; borrar antes de usar datos reales.

## Arquitectura
Paquetes por funcionalidad, cada uno con `Controller → Service → Repository` y DTOs `record`:
```
pe.vales.api
├── comun/        Pagina, PaginaSolicitud, CondicionesSql, Textos
│   └── error/    ManejadorErrores, ErrorRespuesta, NoEncontradoException
├── vale/         búsqueda paginada, detalle y resumen por estado
├── trabajador/   búsqueda y vales por DNI
├── contrato/     contratos con importe consumido
└── catalogo/     catálogos de referencia (sin servicio: no tienen lógica)
```
Los repositorios usan `NamedParameterJdbcTemplate` + `DataClassRowMapper`: los alias SQL (snake_case) se mapean solos a los campos del DTO.

## Desarrollo
`./mvnw spring-boot:run` (Linux/Mac) · `mvnw.cmd spring-boot:run` (Windows)
