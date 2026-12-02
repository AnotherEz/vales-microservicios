import type { NextRequest } from "next/server";
import { exigirAdmin, respuestaError, validar } from "@/lib/acceso/guardia";
import { adminConfigurado, crearUsuario, listarUsuarios } from "@/lib/acceso/supabase-admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const SIN_CACHE = { "Cache-Control": "no-store" };

export async function GET(req: NextRequest) {
  try {
    const yo = await exigirAdmin(req);
    if (!adminConfigurado()) return Response.json({ configurado: false, yo: yo.u, usuarios: [] }, { headers: SIN_CACHE });
    return Response.json({ configurado: true, yo: yo.u, usuarios: await listarUsuarios() }, { headers: SIN_CACHE });
  } catch (e) {
    return respuestaError(e);
  }
}

export async function POST(req: NextRequest) {
  try {
    await exigirAdmin(req);
    const cuerpo = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const { errores, datos } = validar(cuerpo, true);
    if (Object.keys(errores).length) return Response.json({ mensaje: "Revisa los datos.", errores }, { status: 422 });
    const u = await crearUsuario({ correo: datos.correo!, nombre: datos.nombre ?? "", rol: datos.rol!, zonal: datos.zonal ?? undefined, clave: datos.clave! });
    return Response.json({ usuario: u }, { status: 201, headers: SIN_CACHE });
  } catch (e) {
    return respuestaError(e);
  }
}
