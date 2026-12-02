/**
 * Proxy de mismo origen hacia los microservicios: el navegador solo habla con este sitio y cada
 * prefijo /svc/<servicio>/... se reenvía al servicio correspondiente.
 *
 *  - Las cookies de sesión de autorizar y atención quedan en este sitio (sin CORS).
 *  - Las rutas /api/vales que repiten varios servicios no chocan entre sí.
 *  - No se reenvían Origin ni Referer: los servicios son llamados servidor a servidor, y algunos
 *    (anular, por ejemplo) responden "Invalid CORS request" a cualquier origen que no conocen.
 *
 * Las URL de destino salen de variables de entorno SVC_* (ver .env.example) y se leen en cada
 * petición, así que se pueden cambiar sin recompilar.
 */
import type { NextRequest } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const DEFECTO: Record<string, [string, string]> = {
  anular: ["SVC_ANULAR", "http://127.0.0.1:8101"],
  emision: ["SVC_EMISION", "http://127.0.0.1:8102"],
  autorizar: ["SVC_AUTORIZAR", "http://127.0.0.1:8103"],
  atencion: ["SVC_ATENCION", "http://127.0.0.1:8104"],
  factura: ["SVC_FACTURA", "http://127.0.0.1:8105"],
  pdf: ["SVC_PDF", "http://127.0.0.1:8106"],
  api: ["SVC_API", "http://127.0.0.1:8107"],
  consulta: ["SVC_CONSULTA", "http://127.0.0.1:8108"],
};

const NO_REENVIAR_PETICION = ["host", "origin", "referer", "connection", "content-length", "accept-encoding", "transfer-encoding", "sec-fetch-site", "sec-fetch-mode", "sec-fetch-dest"];
const NO_REENVIAR_RESPUESTA = ["content-encoding", "content-length", "transfer-encoding", "connection", "keep-alive"];

type Ctx = { params: Promise<{ servicio: string; ruta: string[] }> };

async function reenviar(req: NextRequest, { params }: Ctx): Promise<Response> {
  const { servicio, ruta } = await params;
  const def = DEFECTO[servicio];
  if (!def) return Response.json({ mensaje: "Servicio desconocido." }, { status: 404 });
  const raiz = (process.env[def[0]] ?? def[1]).replace(/\/$/, "");
  const destino = `${raiz}/${ruta.map(encodeURIComponent).join("/")}${req.nextUrl.search}`;

  const cabeceras = new Headers(req.headers);
  NO_REENVIAR_PETICION.forEach((h) => cabeceras.delete(h));

  const tieneCuerpo = req.method !== "GET" && req.method !== "HEAD";
  let res: Response;
  try {
    res = await fetch(destino, {
      method: req.method,
      headers: cabeceras,
      body: tieneCuerpo ? await req.arrayBuffer() : undefined,
      redirect: "manual",
      cache: "no-store",
    });
  } catch {
    return Response.json({ mensaje: "No se pudo contactar con el servicio." }, { status: 502 });
  }

  const salida = new Headers(res.headers);
  NO_REENVIAR_RESPUESTA.forEach((h) => salida.delete(h));
  // Si un servicio redirige, que el navegador siga dentro de este mismo sitio.
  const loc = salida.get("location");
  if (loc?.startsWith(raiz)) salida.set("location", `/svc/${servicio}${loc.slice(raiz.length)}`);
  return new Response(res.status === 204 || res.status === 304 ? null : res.body, { status: res.status, headers: salida });
}

export { reenviar as GET, reenviar as POST, reenviar as PUT, reenviar as PATCH, reenviar as DELETE, reenviar as HEAD };
