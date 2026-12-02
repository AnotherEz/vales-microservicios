import { NextRequest, NextResponse } from "next/server";
import { CODIGO, contenidoQr, leerQr } from "@/lib/acceso/qr";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** GET /api/qr?codigo=… → el contenido firmado que se imprime en el QR del vale. */
export async function GET(req: NextRequest) {
  const codigo = req.nextUrl.searchParams.get("codigo") ?? "";
  if (!CODIGO.test(codigo)) return NextResponse.json({ mensaje: "Código de vale no válido." }, { status: 400 });
  return NextResponse.json({ contenido: contenidoQr(codigo) }, { headers: { "Cache-Control": "private, max-age=3600" } });
}

/** POST /api/qr { texto } → comprueba la firma de lo escaneado y devuelve el código del vale. */
export async function POST(req: NextRequest) {
  const { texto } = (await req.json().catch(() => ({}))) as { texto?: unknown };
  if (typeof texto !== "string" || texto.length > 80) return NextResponse.json({ ok: false, mensaje: "No se leyó un código válido." });
  return NextResponse.json(leerQr(texto));
}
