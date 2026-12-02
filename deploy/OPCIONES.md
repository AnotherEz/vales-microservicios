# Opciones para desplegar (microservicios + frontend, con Supabase)

La base ya está en Supabase. Lo que falta decidir es **dónde corren los 8 servicios Java y el frontend**.
Cada servicio Java usa ~250–400 MB de RAM, así que 8 juntos necesitan ~3 GB: ese es el factor que decide el costo.

| | Opción | Costo aprox. | Esfuerzo | Para qué sirve |
|---|---|---|---|---|
| **A** | **Tu laptop + túnel** (Cloudflare Tunnel / ngrok) | Gratis | 10 min | Demo al profesor mientras tu compu esté encendida |
| **B** | **Una sola VM con Docker Compose** (Oracle Cloud Always Free, o un VPS de 4 GB) | Gratis – ~5 USD/mes | 1–2 h | Entrega estable y barata; todo en un lugar |
| **C** | **Railway** (8 servicios) + frontend en Vercel o Amplify | Plan Hobby de pago; el *Trial* solo admite 5 servicios | 1 h (ya hay archivos listos) | La opción "estándar" con GitHub; ya preparada en `deploy/generado/railway/` |
| **D** | **Fly.io** o **Render** | Fly: pago por máquina; Render gratis se duerme (la JVM tarda ~1 min en despertar) | 1–2 h | Alternativa a Railway |

**Frontend** (cualquiera funciona; solo es Next.js): **Vercel** (lo más simple: importar el repositorio, carpeta `frontend`),
**Amplify** (`amplify.yml` ya está listo) o el mismo servidor de la opción B.

## Recomendación
- **Si la expo es mañana y solo hay que mostrarlo:** **A** (todo ya corre en tu máquina; el túnel lo publica en 10 minutos).
- **Si debe quedar publicado y estable:** **B** (una VM) o **C** si aceptas pagar Railway Hobby. B es lo más barato; C es lo más fácil de mantener.

## Variables del frontend (todas las opciones)
| Variable | Valor |
|---|---|
| `SVC_ANULAR` … `SVC_CONSULTA` | URL pública (o interna) de cada servicio |
| `SUPABASE_URL` | `https://ygoynpvfrgauhdjntbax.supabase.co` |
| `SUPABASE_PUBLISHABLE_KEY` | la clave `sb_publishable_…` de *Project Settings › API* |
| `ACCESO_SECRETO` | cadena larga al azar (`openssl rand -hex 32`); **sin ella la sesión se firma con una clave de desarrollo** |
| `AUTORIZAR_USUARIO` / `AUTORIZAR_CLAVE` | cuenta de la jefatura en el servicio de autorización; el sistema la abre solo cuando alguien con rol jefatura/admin entra a Autorizar (no hay segundo login). Obligatoria en producción |
| `ATENCION_USUARIO` / `ATENCION_CLAVE` | cuenta del operador del grifo en el servicio de atención; igual que la anterior. Obligatoria en producción |

## Crear las cuentas de ingreso (Supabase Auth)
1. Supabase › **Authentication › Users › Add user › Create new user**: correo + contraseña, marca **Auto Confirm User**.
2. Sin más pasos, esa cuenta entra como **administrador**. Para otro rol (`emisor`, `jefatura`, `operador`, `facturacion`, `consulta`), en el *SQL Editor*:
   ```sql
   update auth.users set raw_app_meta_data = raw_app_meta_data || '{"rol":"jefatura"}'::jsonb where email = 'correo@ejemplo.com';
   ```
3. En Authentication › Sign In / Providers, deja desactivado el registro público (*Allow new users to sign up*) para que solo entren las cuentas que tú crees.

## A · Laptop + túnel (lo más rápido)
```bash
./run-all.sh start                       # los 8 servicios y el frontend (:3100)
brew install cloudflared                 # una vez
cloudflared tunnel --url http://localhost:3100    # imprime una URL https://….trycloudflare.com para el profesor
```
Los servicios no se exponen: solo el frontend, que ya hace de proxy. Si pruebas con Supabase en el login, pon las variables en `frontend/.env.local`.

## B · Una VM con Docker Compose
1. Crea la VM (Ubuntu, ≥4 GB RAM; en Oracle Always Free sirve la ARM de hasta 24 GB) e instala Docker.
2. Clona el repositorio y crea un `docker-compose.yml` con los 8 servicios (cada uno con su `Dockerfile`; ya existen para 5 de ellos), el frontend y **Caddy** delante para HTTPS.
3. Cada servicio recibe sus variables de base de datos desde `deploy/generado/railway/<servicio>.env` (son las mismas que en Railway).
*(Aún no está escrito el `docker-compose.yml`: dime si vas por B y lo preparo y lo pruebo.)*

## C · Railway + Vercel/Amplify
Sigue `deploy/DEPLOY.md` (pasos 3 y 4) con los `.env` de `deploy/generado/railway/`. Ya hay 5 de los 8 servicios creados en el proyecto *authentic-joy*; faltan `pdf`, `api` y `consulta`, y el plan Hobby para que no se detengan.
