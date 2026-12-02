# Emisión de vales

Aplicación con un único servicio para emitir, consultar y editar vales en `public.logis_vales`. La pantalla consulta las referencias existentes y registra el vale; no incluye eliminación, autenticación, anulación, consumo ni migraciones automáticas.

## Requisitos

- JDK 17 y Maven 3.6.3 o posterior. Compruebe la versión de Java usada por Maven con `mvn -version`.
- Node.js compatible con Angular 21: 20.19+, 22.12+ o 24; npm.
- PostgreSQL accesible con la base y tablas existentes. Acceso a Maven Central y npm para la instalación inicial.

## Estructura

```text
services/vales-service/  Spring Boot 4.1: emisión, acceso a datos y salud
frontend/                Angular 21: pantalla de emisión
.env.example             Variables de referencia sin credenciales
```

El controlador recibe la solicitud, el servicio valida las relaciones y coordina la operación, y el repositorio consulta y actualiza la tabla existente. El catálogo es de solo lectura. No se crean ni modifican tablas al arrancar; la consulta y edición forman parte del mismo servicio, sin introducir nuevos microservicios.

## Base de datos y datos de prueba

Con autorización expresa se amplió una vez `logis_vales.codigo_vale` de `varchar(10)` a `varchar(15)` para guardar el formato solicitado. La tabla estaba vacía al aplicar el cambio. No hay migraciones automáticas; si se utiliza otra base con el esquema original, un administrador debe aplicar previamente el mismo cambio de forma controlada:

```sql
ALTER TABLE public.logis_vales ALTER COLUMN codigo_vale TYPE varchar(15);
```

En la base local se añadieron datos ficticios identificables: proveedor `00000000000`, trabajador `99999990`, persona `-1000000` y contrato `PRUEBA0001`. Se emitieron tres vales ficticios identificados en su observación (`0001-09-11-2026`, `0002-09-11-2026` y `0003-09-11-2026`). Permanecen en la base y cuentan para el correlativo mensual. No deben confundirse con registros reales.

Para agregar manualmente una unidad ficticia, revise y ejecute `scripts/registrar-unidad-ficticia.sql` en la base `vales`. Los códigos de estado y sus descripciones están en `public.estado_vale`; `logis_vales.estado_vale` guarda el código. Actualmente 0 es emitido, 1 autorizado, 2 consumido, 3 usado y 4 anulado.

## Compilar el proyecto

Abra PowerShell en la raíz del proyecto. Para compilar el backend y ejecutar sus pruebas:

```powershell
cd services/vales-service
mvn clean package
```

El archivo ejecutable generado es `services/vales-service/target/vales-service-0.0.1-SNAPSHOT.jar`. Maven necesita acceso al repositorio de dependencias la primera vez.

En Windows, detenga el backend antes de compilar si el JAR está en uso. Si necesita mantenerlo activo durante la compilación, use `mvn package '-Dnombre.jar=vales-service-actualizado'`; el nuevo archivo será `target/vales-service-actualizado.jar`. Detenga el proceso anterior antes de iniciar el nuevo en el mismo puerto.

En otra terminal abierta en la raíz, instale las dependencias y compile el frontend:

```powershell
cd frontend
npm install
npm run build
npm test
```

La compilación de Angular queda en `frontend/dist/vales/`; los archivos estáticos del navegador están en `frontend/dist/vales/browser/`. Para instalar las dependencias por primera vez, npm debe poder acceder al registro configurado y no estar en modo sin conexión.

## Configuración y arranque

El backend lee `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER` y `DB_PASSWORD`; las cuatro primeras tienen como valores por defecto `localhost`, `5432`, `vales` y `postgres`. La contraseña predeterminada está vacía. `.env.example` es solo una referencia y no se carga automáticamente. En PowerShell, por ejemplo:

```powershell
$env:DB_HOST = 'localhost'
$env:DB_PORT = '5432'
$env:DB_NAME = 'vales'
$env:DB_USER = 'postgres'
$env:DB_PASSWORD = Read-Host 'Contraseña PostgreSQL'
cd services/vales-service
java -jar target/vales-service-0.0.1-SNAPSHOT.jar
```

En otra terminal:

```powershell
cd frontend
npm start
```

Con las dependencias instaladas, `npm start` permite ver la pantalla en `http://localhost:4200`; el backend escucha en el puerto 8080. El proxy de Angular dirige `/api` al backend local. Para servir la compilación de producción, use un servidor web que entregue los archivos de `frontend/dist/vales/browser/` y dirija `/api` al backend; el proxy de desarrollo no se incluye en esa compilación.

En la lista, use **Nuevo vale** para emitir o **Editar** para modificar un registro. La flecha superior vuelve a la lista sin guardar. Al completar la emisión o la edición, la aplicación vuelve automáticamente a la lista y la actualiza; si ocurre un error, conserva el formulario para corregirlo o reintentar.

## Contrato y reglas

- `GET /api/emision/catalogos`: devuelve zonales, localidades, proveedores, trabajadores, contratos, centros de costo y unidades. Localidades incluyen `codigoZonal` y contratos `codigoProveedor`.
- `GET /api/vales`: lista los vales con sus datos de emisión y la descripción de su estado. `PUT /api/vales/{codigo}` actualiza los mismos campos editables de la emisión; devuelve 204 si existe y 404 si no. Preserva código, fecha, estado y campos de consumo o anulación. No hay operación de eliminación.
- `POST /api/vales`: recibe JSON. Son obligatorios `codigoZonal`, `codigoLocalidad`, `codigoProveedor` y `codigoTrabajador`; los demás campos son opcionales: `contrato`, `suministro`, `cantidad`, `precio`, `centroCosto`, `unidad`, `observacion` y `usuario`. Cantidad y precio admiten hasta 12 dígitos enteros y dos decimales. La localidad debe pertenecer a la zonal y, cuando se indica, el contrato al proveedor. Las demás referencias se validan mediante las claves foráneas existentes.
- Respuesta de creación: HTTP 201, por ejemplo `{"codigo":"0001-15-10-2026","fechaEmision":"2026-10-15T10:30:00"}`. Los errores de validación devuelven 400; conflictos de integridad o agotamiento del correlativo, 409; problemas de acceso a datos, 503. Los mensajes no incluyen detalles internos.
- El código tiene formato `NNNN-DD-MM-AAAA`. El primer número de cada mes es `0001` y se incrementa hasta `9999`; el día y el mes corresponden a la fecha de PostgreSQL. Un bloqueo transaccional coordina las solicitudes concurrentes de este servicio. Otros programas que escriban directamente en la tabla deben respetar la misma regla y bloqueo para evitar colisiones; la clave primaria también impide duplicados. No se garantiza continuidad si se eliminan registros. Reintentar un envío cuya respuesta se perdió puede emitir otro vale.
- `GET /health` devuelve 200 `{"status":"UP"}` si PostgreSQL responde o 503 `{"status":"DOWN"}` si no. No expone credenciales ni detalles del fallo.

Ejemplo de emisión (reemplace los códigos por referencias válidas):

```json
{"codigoZonal":"01","codigoLocalidad":"01","codigoProveedor":"00000000000","codigoTrabajador":"99999990","contrato":"PRUEBA0001","observacion":"VALE FICTICIO DE PRUEBA"}
```

La zonal y localidad del ejemplo deben existir y estar relacionadas; utilice los valores de los catálogos. La fecha y los valores por defecto de estado son asignados por PostgreSQL. La aplicación no implementa autenticación: limite el acceso al servicio mediante la infraestructura correspondiente antes de exponerlo.

## Pruebas y problemas frecuentes

Ejecute `mvn test` desde el servicio y `npm test` desde `frontend`. Se probaron el formato y límite del código y la salud con pruebas unitarias; además, contra PostgreSQL se comprobó la emisión, la validación y la asignación de códigos distintos a dos solicitudes simultáneas.

Si la emisión no carga referencias, revise que PostgreSQL esté activo y las variables `DB_*` sean correctas. Para un 409 compruebe que existan las referencias seleccionadas y que la columna admita 15 caracteres. Si npm o Maven no descargan dependencias, revise la conexión, el proxy y el modo sin conexión. Si un puerto está ocupado, cambie el del backend con `--server.port=8081` y actualice el destino en `frontend/proxy.conf.json`.
