import type { NextRequest } from "next/server";
import { esAdminEfectivo, exigirAdmin, respuestaError, validar } from "@/lib/acceso/guardia";
import { actualizarUsuario, eliminarUsuario, ErrorAdmin, listarUsuarios, obtenerUsuario } from "@/lib/acceso/supabase-admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const SIN_CACHE = { "Cache-Control": "no-store" };
const ID = /^[0-9a-f-]{36}$/i;

/** Evita quedarse sin administradores: ni a uno mismo ni al último se le puede quitar el acceso. */
async function protegerAdmin(id: string, yo: string, quitaAdmin: boolean, objetivoCorreo: string, esAdmin: boolean) {
  if (!quitaAdmin) return;
  if (objetivoCorreo.toLowerCase() === yo.toLowerCase()) throw new ErrorAdmin("No puedes quitarte el acceso de administrador a ti mismo. Pídeselo a otro administrador.", 409);
  if (esAdmin) {
    const otros = (await listarUsuarios()).filter((u) => u.id !== id && esAdminEfectivo(u));
    if (otros.length === 0) throw new ErrorAdmin("Es el único administrador activo; antes crea o promueve a otro.", 409);
  }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const yo = await exigirAdmin(req);
    const { id } = await params;
    if (!ID.test(id)) throw new ErrorAdmin("Cuenta no válida.", 400);
    const cuerpo = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const { errores, datos } = validar(cuerpo, false);
    if (Object.keys(errores).length) return Response.json({ mensaje: "Revisa los datos.", errores }, { status: 422 });
    const actual = await obtenerUsuario(id);
    const dejaDeSerAdmin = (datos.rol !== undefined && datos.rol !== "admin") || datos.activo === false;
    await protegerAdmin(id, yo.u, dejaDeSerAdmin, actual.correo, esAdminEfectivo(actual));
    const u = await actualizarUsuario(id, datos);
    return Response.json({ usuario: u }, { headers: SIN_CACHE });
  } catch (e) {
    return respuestaError(e);
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const yo = await exigirAdmin(req);
    const { id } = await params;
    if (!ID.test(id)) throw new ErrorAdmin("Cuenta no válida.", 400);
    const actual = await obtenerUsuario(id);
    await protegerAdmin(id, yo.u, true, actual.correo, esAdminEfectivo(actual));
    await eliminarUsuario(id);
    return Response.json({ ok: true }, { headers: SIN_CACHE });
  } catch (e) {
    return respuestaError(e);
  }
}
