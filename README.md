# CombustiControl · Vales de combustible — microservicios del curso

Cada grupo construyó un microservicio. Aquí están todos juntos, **con su código original** (solo se cambió el
nombre de la carpeta y se quitó lo que se regenera: `.env`, jars, `node_modules`, cachés).
Los zips originales siguen en `~/Downloads/trabajos sos`.

| Carpeta | Origen | Qué hace | Java | Puerto local |
|---|---|---|---|---|
| `servicios/anular-vale` | nuestro | Anular vale | 17 | 8101 |
| `servicios/emision-vales` | `vales.rar` | Emitir / consultar / editar vales | 17 | 8102 |
| `servicios/autorizar-vales` | `services_autorizar_vales` | Autorizar vales (login por jefatura) | 17 | 8103 |
| `servicios/atencion-vales` | `servicio-atencion-vales` | Atender (consumir) vales (login operador) | 21 | 8104 |
| `servicios/asociar-factura-vale` | `Asociar factura con vale` | Asociar factura a vales usados | 17 | 8105 |
| `servicios/generar-pdf` | `microservicio-generarPDF-main` | Generar PDF del vale | 25 | 8106 |
| `servicios/vales-api` | `vales-api trabajo` | Consulta de solo lectura | 21 | 8107 |
| `servicios/consulta-vales` | `vales-consulta-main` | Reporte de gastos | 17 | 8108 |

**Cada servicio hace solo lo suyo.** Solo se recortó `asociar-factura-vale` (era un monolito con las 7 funciones).

## Base de datos unificada (un solo PostgreSQL)
Una sola base `vales`. Cada concepto tiene **una tabla real** y los demás nombres son **vistas** (`database/01-compatibilidad.sql`):

| Tabla real | Vistas de compatibilidad |
|---|---|
| `logis_vales` | `vales` (columnas renombradas; admite insertar/actualizar/borrar) |
| `contrato_vale` | `logis_contrato_vale` |
| `unidad_maquinaria` | `logis_unidad_maquinaria` |
| `zonal`, `localidad`, `centro_costo` | `logis_zonal`, `logis_localidad`, `logis_centro_costo` |

Así lo que escribe un servicio lo ven los demás sin tocar su código. Las configuraciones distintas se resuelven solo con
variables de entorno (`run-all.sh`): puerto, `VALE_TABLE=vales` para atención, y Flyway en modo *baseline* para `vales-api`.

## Cómo correrlo en local
```bash
# 1) PostgreSQL 18 en el puerto 5440 (binarios en ~/tools/pg18-edb) y la base unificada (incluye autorizar y su sincronización)
database/restaurar-local.sh
# 2) compilar los 8 (cada uno con su JDK: ~/tools/jdk21, ~/tools/jdk25 y el 17 del sistema)
./build-all.sh
# 3) levantar / ver / detener
./run-all.sh start ; ./run-all.sh status ; ./run-all.sh stop     # start también levanta el frontend (:3100)
```
Logs en `.logs/`. Contraseñas de demo: atención `operador` / `demo1234`; autorizar `demo.jefe.piura` (o `.chulucanas`, `.paita`, `.sullana`, `.talara`, `.sechura`) / `demo`.

## Verificado (23-nov)
- Los 8 compilan y arrancan sin errores contra la misma base.
- Lecturas OK en todos. PDF generado, vale anulado, vale emitido, factura asociada y vale atendido (con login/CSRF).
- **Sincronización:** un vale anulado en `anular-vale` aparece ANULADO en `vales-api`, `emision` y `factura`;
  la factura asociada y la atención se ven en `vales-api`.

## Flujo completo (verificado de punta a punta)
`emisión` (vale EMITIDO) → `autorizar` (jefatura lo ve y lo autoriza → AUTORIZADO) → `atención` (operador → CONSUMIDO) →
`factura` (asocia factura) → `consulta` (gasto) / `generar-pdf` / `vales-api` (lectura). `anular` funciona sobre EMITIDO o AUTORIZADO
y retira el vale de la lista de autorizar.

Los cambios al código original están en **[CAMBIOS.md](CAMBIOS.md)**.

## Frontend unificado (`frontend/`)
Una sola aplicación (Next.js 14, TypeScript) que usa los 8 servicios. Cada pantalla habla con el servicio que le corresponde:

| Pantalla | Servicio(s) |
|---|---|
| Panel, Vales (lista, filtros, ficha del vale), ⌘K | `vales-api` (+ `factura` para el contador de pendientes) |
| Emitir | `emision-vales` |
| Autorizar (con ingreso de jefatura) | `autorizar-vales` |
| Atender (con ingreso de operador) | `atencion-vales` |
| Facturar | `asociar-factura-vale` |
| Anular | `anular-vale` |
| Gastos | `consulta-vales` |
| Documentos (PDF) | `generar-pdf` |
| Servicios (estado de los 8) | todos |

El navegador solo habla con el frontend: `app/svc/[servicio]/[...ruta]/route.ts` reenvía `/svc/<servicio>/…` al microservicio
(URLs en variables `SVC_*`, ver `frontend/.env.example`). Así las sesiones de autorizar y atención quedan como cookies del mismo sitio
y no hace falta CORS. Detalles de diseño y cómo correrlo: [frontend/README.md](frontend/README.md).

```bash
./run-all.sh start      # los 8 servicios + el frontend en http://localhost:3100
```

## Despliegue
Supabase (base) + Railway (8 servicios en Docker) + Amplify (frontend). Guía paso a paso: **[deploy/DEPLOY.md](deploy/DEPLOY.md)**.
`python3 deploy/preparar.py "<URI de Supabase>"` deja listos el `supabase.sql` (uno solo) y las variables de cada servicio.
