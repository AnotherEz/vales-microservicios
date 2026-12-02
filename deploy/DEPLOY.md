# Despliegue paso a paso

```
Amplify (frontend Next.js)  ──https──►  Railway (8 servicios Docker, cada uno con dominio público)  ──►  Supabase (una sola base)
```
Tú haces las cuentas, subes el repositorio y pegas las claves; todo lo demás sale ya armado de `deploy/preparar.py`.

## 0. Antes de empezar
- Cuentas: [GitHub](https://github.com), [Supabase](https://supabase.com), [Railway](https://railway.app), [AWS Amplify](https://aws.amazon.com/amplify/).
- Al crear el proyecto de Supabase usa una **contraseña solo con letras y números** (así no se estropea en las URL ni en las variables).
- Railway cobra por uso (8 servicios Java ≈ 0,5 GB cada uno: el plan gratuito/Trial no alcanza para tenerlos todos; calcula unos USD 5–15/mes).

## 1. Supabase (la base)
1. *Connect* → pestaña **Session pooler** (puerto **5432**; no el Transaction pooler 6543, ni Direct connection, que es solo IPv6).
   Copia la URI: `postgresql://postgres.<REF>:<CLAVE>@aws-0-<región>.pooler.supabase.com:5432/postgres`.
2. En la raíz del repo:
   ```bash
   python3 deploy/preparar.py "postgresql://postgres.<REF>:<CLAVE>@aws-0-<región>.pooler.supabase.com:5432/postgres"
   ```
   Crea `deploy/generado/` (ignorada por git: lleva contraseñas).
3. **SQL Editor → New query → pega TODO `deploy/generado/supabase.sql` → Run.** Es un solo archivo.
   - Primero **borra** lo que hubiera en `public`, `vales` e `integracion` (tablas, vistas, funciones…) y luego crea todo de nuevo con los datos de ejemplo.
     No toca `auth`, `storage` ni demás esquemas de Supabase. Se puede volver a ejecutar para dejarlo como nuevo.
   - Al final devuelve una fila de resumen; todas las cifras deben ser mayores que 0 (esperado: 34 vales, 40 trabajadores, 6 contratos, 16 usuarios…).
   - Si el editor avisa de que es una consulta destructiva, confirma.
4. Pasos de seguridad ya incluidos en el SQL: se quita todo a `anon`/`authenticated` y se activa RLS, para que la API REST de Supabase no exponga las tablas.

## 2. GitHub
Sube esta carpeta (`vales-microservicios`) como un repositorio:
```bash
cd vales-microservicios
git init && git add -A && git commit -m "Vales de combustible: 8 microservicios + frontend"
git branch -M main
git remote add origin https://github.com/<usuario>/<repositorio>.git && git push -u origin main
```
El `.gitignore` ya excluye `deploy/generado/`, `.env`, `node_modules`, `target/`.

## 3. Railway (8 servicios)
Un proyecto de Railway con **8 servicios**, todos desde el mismo repositorio de GitHub. Para cada uno:

| Servicio | Root Directory | Variables (pegar en *Variables → Raw Editor*) |
|---|---|---|
| anular | `servicios/anular-vale` | `deploy/generado/railway/anular.env` |
| emision | `servicios/emision-vales/services/vales-service` | `…/emision.env` |
| autorizar | `servicios/autorizar-vales/backend` | `…/autorizar.env` |
| atencion | `servicios/atencion-vales` | `…/atencion.env` |
| factura | `servicios/asociar-factura-vale` | `…/factura.env` |
| pdf | `servicios/generar-pdf` | `…/pdf.env` |
| api | `servicios/vales-api` | `…/api.env` |
| consulta | `servicios/consulta-vales/backend` | `…/consulta.env` |

Para cada servicio: **New → GitHub Repo →** *Settings → Root Directory* = la de la tabla → pegar las variables → *Settings → Networking → Generate Domain*.
Railway detecta el `Dockerfile` y el `railway.json` de esa carpeta (con su *healthcheck*). No definas `PORT`: lo pone Railway.

- Orden recomendado: **autorizar primero** (al arrancar comprueba que sus cuentas y migraciones están; si ya corriste el SQL, solo lo verifica), luego el resto.
- Cuando un servicio esté en verde, abre `https://<su-dominio>/<healthcheck>` para comprobar: anular `/api/health`, emision `/health`, autorizar `/api/csrf`,
  atencion `/actuator/health`, factura `/api/vales/pendientes-factura`, pdf `/api/vales?tamano=1`, api `/actuator/health`, consulta `/api/reportes/gastos/total`.
- Apunta los 8 dominios `https://…up.railway.app` en `deploy/generado/dominios.env` (una línea por servicio, ya creado) y **vuelve a ejecutar** `python3 deploy/preparar.py "<la misma URI>"`: reescribe `amplify.env` con ellos. Las claves no cambian.
- Tarda: cada servicio compila con Maven/Gradle en la nube (3–6 min el primero).

## 4. Amplify (frontend)
1. **Create new app → GitHub →** el repositorio y la rama `main`. Amplify detecta el monorepo; marca la app `frontend` (usa el `amplify.yml` de la raíz).
2. *Hosting → Environment variables → Manage variables → Add* y copia lo que hay en `deploy/generado/amplify.env`:
   las 8 `SVC_*` (con los dominios de Railway, sin `/` final) y `AMPLIFY_MONOREPO_APP_ROOT=frontend`.
3. Deploy. La URL `https://main.<id>.amplifyapp.com` es la del sistema.
   - Si cambias un dominio, edita la variable y **vuelve a desplegar** (las `SVC_*` se leen al construir).

## 5. Comprobación final
Abre la URL de Amplify: *Servicios* debe mostrar los 8 en verde. Prueba el flujo: emitir → autorizar (`demo.jefe.piura` / `demo`) → atender (`operador` / la clave de `claves.env`, variable `CLAVE_OPERADOR`) → facturar.

## Cosas que conviene saber
- **Los servicios quedan públicos** (Amplify no llega a la red privada de Railway). Algunos no tienen login propio (emisión, anular, factura…). Sirve para el curso; para producción real habría que protegerlos.
- Las jefaturas demo usan la clave `demo` (están en la base). Cámbiala o bórralas si el sistema va a quedar abierto.
- Supabase (plan gratuito) admite pocas conexiones al pooler; cada servicio usa 3 como máximo y las suelta al estar inactivo.
- Los Dockerfiles no se pudieron probar en la máquina de desarrollo (no hay Docker); el comando de arranque y el `jar` sí se verificaron en local. Si un build falla, el log de Railway indica la línea.
- Para volver a dejar la base como nueva: ejecuta de nuevo el `supabase.sql` (borra y recrea).
