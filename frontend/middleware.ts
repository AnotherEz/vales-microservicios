import { NextResponse, type NextRequest } from "next/server";
import { COOKIE, verificar } from "@/lib/acceso/token";
import { puedeEscribir, puedeVer } from "@/lib/acceso/permisos";

function destino(req: NextRequest, ruta: string) {
  // Detrás de un proxy (Railway, Amplify…) la URL interna no sirve: se usa el host que informa el proxy.
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? req.nextUrl.host;
  const proto = req.headers.get("x-forwarded-proto") ?? req.nextUrl.protocol.replace(":", "");
  return `${proto}://${host}${ruta}`;
}

/** Protección CSRF: una escritura solo vale si viene de esta misma página. */
function origenAjeno(req: NextRequest) {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return false;
  const origen = req.headers.get("origin");
  if (!origen) return false; // navegadores antiguos o llamadas del servidor
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  try {
    return new URL(origen).host !== host;
  } catch {
    return true;
  }
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const esApi = pathname.startsWith("/svc/") || pathname.startsWith("/api/");

  if (origenAjeno(req)) return NextResponse.json({ mensaje: "Origen no permitido." }, { status: 403 });

  const sesion = await verificar(req.cookies.get(COOKIE)?.value);
  if (!sesion) {
    if (esApi) return NextResponse.json({ mensaje: "Tu sesión no está iniciada o venció.", codigo: "SESION" }, { status: 401 });
    const res = NextResponse.redirect(destino(req, "/login" + (pathname !== "/" ? `?siguiente=${encodeURIComponent(pathname)}` : "")));
    if (req.cookies.has(COOKIE)) res.cookies.delete(COOKIE);
    return res;
  }

  if (pathname.startsWith("/svc/")) {
    const servicio = pathname.split("/")[2] ?? "";
    if (req.method !== "GET" && req.method !== "HEAD" && !puedeEscribir(sesion.r, servicio))
      return NextResponse.json({ mensaje: "Tu rol no permite esta operación." }, { status: 403 });
    return NextResponse.next();
  }
  if (!esApi && !puedeVer(sesion.r, pathname)) return NextResponse.redirect(destino(req, "/?sinpermiso=1"));
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!login|api/acceso|_next/|favicon.ico|.*\\..*).*)"],
};
