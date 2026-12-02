import { puedeVer } from "@/lib/acceso/permisos";
import { Ban, BarChart3, FilePlus2, FileText, Fuel, LayoutDashboard, type LucideIcon, Receipt, Server, ShieldCheck, Table2, Users } from "lucide-react";

export interface NavItem {
  href: string;
  texto: string;
  clave: string;
  detalle: string;
  Icono: LucideIcon;
  /** Qué contador mostrar a la derecha. */
  cuenta?: "emitidos" | "autorizados" | "porFacturar";
}

export const NAV: { titulo?: string; items: NavItem[] }[] = [
  {
    items: [
      { href: "/", texto: "Panel", clave: "inicio resumen", detalle: "Dónde está cada vale", Icono: LayoutDashboard },
      { href: "/vales", texto: "Vales", clave: "buscar consultar lista", detalle: "Buscar y filtrar", Icono: Table2 },
    ],
  },
  {
    titulo: "Recorrido del vale",
    items: [
      { href: "/emitir", texto: "Emitir", clave: "crear nuevo emision", detalle: "Crear un vale", Icono: FilePlus2 },
      { href: "/autorizar", texto: "Autorizar", clave: "jefatura aprobar", detalle: "Jefatura", Icono: ShieldCheck, cuenta: "emitidos" },
      { href: "/atender", texto: "Atender", clave: "grifo consumir operador", detalle: "Grifo", Icono: Fuel, cuenta: "autorizados" },
      { href: "/facturar", texto: "Facturar", clave: "factura asociar", detalle: "Asociar factura", Icono: Receipt, cuenta: "porFacturar" },
      { href: "/anular", texto: "Anular", clave: "baja cancelar", detalle: "Dar de baja", Icono: Ban },
    ],
  },
  {
    titulo: "Reportes",
    items: [
      { href: "/gastos", texto: "Gastos", clave: "reporte consumo mes", detalle: "Por mes y localidad", Icono: BarChart3 },
      { href: "/documentos", texto: "Documentos", clave: "pdf imprimir", detalle: "PDF del vale", Icono: FileText },
    ],
  },
  {
    titulo: "Sistema",
    items: [
      { href: "/usuarios", texto: "Usuarios", clave: "roles permisos cuentas jefatura", detalle: "Cuentas y roles", Icono: Users },
      { href: "/servicios", texto: "Servicios", clave: "estado salud microservicios", detalle: "Estado de los 8 servicios", Icono: Server },
    ],
  },
];

/** El menú solo muestra lo que el rol puede abrir. */
export const navPara = (rol: string | undefined) =>
  NAV.map((g) => ({ ...g, items: g.items.filter((i) => !!rol && puedeVer(rol, i.href)) })).filter((g) => g.items.length > 0);
