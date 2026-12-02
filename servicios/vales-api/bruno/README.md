# Colección Bruno - Vales API

Colección de peticiones HTTP para `vales-api` en formato `.bru` de [Bruno](https://www.usebruno.com/).

## Uso
1. En Bruno, elegir **Open Collection** y seleccionar esta carpeta (`bruno/`).
2. Elegir el entorno `local` o `remoto` en el selector de entornos.

## Entornos
- `local`: `baseUrl` = `http://localhost:8085`
- `remoto`: `baseUrl` = `http://IP-DEL-SERVIDOR:8085` (reemplazar por la IP o dominio del servidor en `environments/remoto.bru`)

## Estructura
- `01-Salud`: `GET /actuator/health`
- `02-Vales`: listado con filtros, paginación, detalle y resumen
- `03-Trabajadores`: búsqueda y vales por DNI
- `04-Contratos`: listado y detalle
- `05-Catalogos`: catálogos de referencia

Todas las peticiones verifican `res.status: eq 200`; los parámetros opcionales están deshabilitados con el prefijo `~`.
