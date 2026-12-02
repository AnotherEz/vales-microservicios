# Services Vales v1

Proyecto independiente de **Autorizar vales**. La jefatura revisa los vales emitidos de su zonal, abre sus detalles y confirma la autorización de uno o varios a la vez.

## Ejecutar en Windows

1. Instalar **JDK 17 o superior** y **PostgreSQL** con sus herramientas de servidor (`initdb` y `pg_ctl`). El proyecto detecta una instalación estándar. Para una ruta personalizada, la variable `VALES_PG_BIN` debe apuntar a la carpeta `bin` de PostgreSQL.
2. Abrir la carpeta raíz en VS Code e instalar **Extension Pack for Java** cuando VS Code lo sugiera.
3. En **Ejecutar y depurar**, seleccionar **Ejecutar Autorizar vales** y pulsar ▶. Maven Wrapper compila la aplicación y VS Code abre [Autorizar vales](http://127.0.0.1:8081).
4. Ingresar con una de las cuentas ficticias de la tabla. Todas usan la contraseña `demo`.

| Usuario | Perfil | Resultado esperado |
| --- | --- | --- |
| `demo.jefe.piura` | Jefatura de Piura | Tres vales pendientes de Piura |
| `demo.jefe.sullana` | Jefatura de Sullana | Dos vales pendientes de Sullana |
| `demo.operativo.piura` | Operativo de Piura | Sin permiso de autorización |

La primera compilación puede requerir Internet para descargar dependencias. Si el puerto web está ocupado, se puede cambiar `VALES_PORT` en `.env` y volver a ejecutar.

## Probar la autorización

1. Ingresar con `demo.jefe.piura` y abrir el detalle de un vale con el icono del ojo.
2. Marcar dos vales y pulsar **Autorizar**. El diálogo muestra los vales seleccionados y permite revisar su detalle antes de confirmar.
3. Confirmar **Autorizar**. Los vales salen de la lista de pendientes y se guardan como autorizados con la jefatura, fecha e historial.
4. Cerrar sesión e ingresar con `demo.jefe.sullana` para comprobar que la lista corresponde a Sullana.

## Base de datos

El modo **local** es el predeterminado. El primer arranque copia la plantilla a `.env` y crea una instancia privada de PostgreSQL en `.local/postgres/` con credenciales generadas. Los tres [scripts SQL](backend/src/main/resources/db/) crean el esquema, las reglas de autorización y siete vales ficticios de Piura y Sullana. Cada script se aplica una vez y las autorizaciones se conservan al reiniciar.

### Usar PostgreSQL en el puerto 5432

1. En el servidor local, abrir `psql` como administrador. Por ejemplo, desde PowerShell si `psql` está en el PATH.

   ```powershell
   psql -h 127.0.0.1 -p 5432 -U postgres -d postgres
   ```

2. Crear las dos cuentas y la base. Ejecutar los siguientes comandos en `psql`. Cada `\password` pide una contraseña nueva.

   ```sql
   CREATE ROLE vales_v1_owner LOGIN;
   \password vales_v1_owner
   CREATE ROLE vales_v1_conexion LOGIN;
   \password vales_v1_conexion
   CREATE DATABASE services_vales_v1 OWNER vales_v1_owner;
   REVOKE CONNECT, TEMPORARY ON DATABASE services_vales_v1 FROM PUBLIC;
   GRANT CONNECT ON DATABASE services_vales_v1 TO vales_v1_conexion;
   ```

3. Copiar [`.env.example`](.env.example) a `.env` si el archivo privado aún no existe. Seleccionar `VALES_DB_MODE=externa` y completar `VALES_DB_PASSWORD` y `VALES_DB_MIGRATION_PASSWORD` con las contraseñas de `vales_v1_conexion` y `vales_v1_owner`, respectivamente.
4. Ejecutar **Ejecutar Autorizar vales** en VS Code. El primer arranque aplica los scripts. En pgAdmin, actualizar **Databases** y abrir **services_vales_v1 → Schemas → vales → Tables**.

El frontend usa HTML, CSS y JavaScript. Spring Boot y Spring Security sirven la interfaz y administran la sesión. La autorización pasa del controlador al servicio y al repositorio JDBC, que invoca la operación transaccional de PostgreSQL.

### Arranque alternativo desde PowerShell

Ejecutar ambos comandos desde la raíz del proyecto.

```powershell
.\mvnw.cmd -f backend/pom.xml clean package
java -jar backend/target/services-vales-v1.jar
```
