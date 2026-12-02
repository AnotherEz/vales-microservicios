# CombustiControl · Vales de combustible · frontend unificado

Una sola aplicación para todo el recorrido del vale: **emitir → autorizar → atender → facturar** (y **anular**), más consulta,
gastos y PDF. Cada pantalla usa el microservicio que le corresponde (ver tabla en el README de la raíz).

## Correrlo
```bash
cd ..            # raíz del proyecto
./run-all.sh start       # 8 servicios + este frontend
# o solo el frontend, con los servicios ya encendidos:
cd frontend && npm install && npm run dev      # http://localhost:3000 (con run-all: 3100)
```
Variables (`.env.example`): `SVC_ANULAR`, `SVC_EMISION`, `SVC_AUTORIZAR`, `SVC_ATENCION`, `SVC_FACTURA`, `SVC_PDF`, `SVC_API`, `SVC_CONSULTA`.
Se leen en cada petición, así que en el despliegue basta con apuntarlas a las URL públicas de cada servicio.

## Ingreso a la aplicación
- Con `SUPABASE_URL` + `SUPABASE_PUBLISHABLE_KEY` el ingreso es **correo + contraseña de Supabase Auth**; sin ellas, modo local (`ACCESO_USUARIO`/`ACCESO_CLAVE`).
- La sesión es una cookie firmada (`ACCESO_SECRETO`), `HttpOnly`, `SameSite=Lax`, 10 h. Cinco fallos seguidos bloquean 10 min.
- **Roles** (`app_metadata.rol` en Supabase; sin rol = administrador): `admin`, `emisor`, `jefatura`, `operador`, `facturacion`, `consulta`.
  El middleware bloquea páginas y escrituras `/svc/*` que el rol no puede usar, y rechaza escrituras con `Origin` ajeno.
- Cómo crear cuentas y desplegar: `../deploy/OPCIONES.md`.

Cuentas de demostración de cada servicio (su propio login): autorizar `demo.jefe.piura` (o `.chulucanas`, `.paita`, `.sullana`, `.talara`, `.sechura`) / `demo`; atender `operador` / `demo1234`.

## Cómo está armado
- `app/` — una carpeta por pantalla (App Router). `app/svc/[servicio]/[...ruta]/route.ts` es el proxy hacia los microservicios.
- `lib/api.ts` — un solo punto de salida (`http`), con mensajes de error en español. `lib/sesion.ts` — ingreso con sesión + CSRF para autorizar y atención.
- `lib/resumen.tsx` — contadores del menú; cualquier pantalla que cambia un vale llama a `avisarCambio()` y se actualizan.
- `components/Ticket.tsx` — la ficha del vale (se abre desde cualquier lista); `components/Palette.tsx` — ⌘K / Ctrl+K.
- `app/globals.css` — todo el sistema visual (tokens en OKLCH, tema claro/oscuro, componentes).

## Decisiones de diseño
- **Superficie de trabajo, no vitrina:** papel cálido, tinta oscura y un solo acento (naranja de surtidor) reservado a la acción principal y la selección.
- El estado del vale siempre es **color + etiqueta + punto**, nunca solo color.
- Acciones sin vuelta atrás (autorizar, registrar atención, anular) piden **confirmación en el mismo lugar**, con el importe a la vista.
- Movimiento corto (140–320 ms) con `cubic-bezier(0.23, 1, 0.32, 1)`; pulsar un botón lo hunde a `scale(.97)`; respeta `prefers-reduced-motion`;
  sin animación en lo que se hace con teclado (⌘K).
- Responsive: en pantallas angostas las tablas se vuelven tarjetas, la ficha sube desde abajo y el menú es un cajón.
