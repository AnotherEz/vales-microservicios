import { NextRequest } from "next/server";
import { COOKIE, verificar } from "@/lib/acceso/token";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const s = await verificar(req.cookies.get(COOKIE)?.value);
  if (!s) return Response.json({ mensaje: "Sin sesión." }, { status: 401 });
  return Response.json({ usuario: s.u, rol: s.r }, { headers: { "Cache-Control": "no-store" } });
}
