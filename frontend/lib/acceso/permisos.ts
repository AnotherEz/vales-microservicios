/** Qué puede hacer cada rol. Lo usan el middleware (bloquea) y el menú (oculta). */
export type Rol = "admin" | "emisor" | "jefatura" | "operador" | "facturacion" | "consulta";

export const ROLES: Record<Rol, string> = {
  admin: "Administrador",
  emisor: "Emisión",
  jefatura: "Jefatura",
  operador: "Operador de grifo",
  facturacion: "Facturación",
  consulta: "Solo consulta",
};

const LECTURA = ["/", "/vales", "/documentos", "/gastos"];
const PAGINAS: Record<Rol, string[]> = {
  admin: ["*"],
  emisor: [...LECTURA, "/emitir"],
  jefatura: [...LECTURA, "/autorizar", "/anular"],
  operador: ["/", "/vales", "/atender"],
  facturacion: [...LECTURA, "/facturar"],
  consulta: LECTURA,
};

/** Servicios cuyas operaciones de escritura (POST/PUT/PATCH/DELETE) exige cada rol. */
const ESCRITURA: Record<string, Rol[]> = {
  emision: ["emisor"],
  autorizar: ["jefatura"],
  atencion: ["operador"],
  factura: ["facturacion"],
  anular: ["jefatura"],
};

/** Qué hace cada rol, en palabras de quien lo asigna. `zonal`: la jefatura trabaja una zonal concreta. */
export const DETALLE_ROL: Record<Rol, { resumen: string; zonal?: boolean }> = {
  admin: { resumen: "Todo: emite, autoriza en todas las zonales, atiende en todos los grifos, factura, anula y administra usuarios." },
  emisor: { resumen: "Crea vales nuevos y consulta vales, documentos y gastos." },
  jefatura: { resumen: "Autoriza y anula los vales de su zonal; consulta vales, documentos y gastos.", zonal: true },
  operador: { resumen: "Atiende en el grifo: registra el combustible entregado contra cada vale autorizado." },
  facturacion: { resumen: "Asocia facturas a los vales ya atendidos y consulta vales, documentos y gastos." },
  consulta: { resumen: "Solo lectura: vales, documentos y gastos." },
};

/** Pantallas del sistema para la matriz de permisos: la ruta decide quién la ve y el servicio, quién escribe en ella. */
export const MODULOS: { ruta: string; nombre: string; servicio?: string }[] = [
  { ruta: "/", nombre: "Panel" },
  { ruta: "/vales", nombre: "Vales (consultar)" },
  { ruta: "/documentos", nombre: "Documentos PDF" },
  { ruta: "/gastos", nombre: "Gastos" },
  { ruta: "/emitir", nombre: "Emitir vales", servicio: "emision" },
  { ruta: "/autorizar", nombre: "Autorizar vales", servicio: "autorizar" },
  { ruta: "/atender", nombre: "Atender en el grifo", servicio: "atencion" },
  { ruta: "/facturar", nombre: "Facturar", servicio: "factura" },
  { ruta: "/anular", nombre: "Anular vales", servicio: "anular" },
  { ruta: "/servicios", nombre: "Estado de los servicios" },
  { ruta: "/usuarios", nombre: "Usuarios y roles" },
];

/** "actua": abre la pantalla y puede hacer cambios; "ve": solo la abre; null: no la ve. */
export function permisoEn(rol: Rol, m: (typeof MODULOS)[number]): "actua" | "ve" | null {
  if (!puedeVer(rol, m.ruta)) return null;
  if (!m.servicio) return rol === "admin" && (m.ruta === "/usuarios") ? "actua" : "ve";
  return puedeEscribir(rol, m.servicio) ? "actua" : "ve";
}

export const rolValido = (r: unknown): r is Rol => typeof r === "string" && r in PAGINAS;

export function puedeVer(rol: string, ruta: string): boolean {
  if (!rolValido(rol)) return false;
  const p = PAGINAS[rol];
  return p.includes("*") || p.some((x) => (x === "/" ? ruta === "/" : ruta === x || ruta.startsWith(x + "/")));
}

export function puedeEscribir(rol: string, servicio: string): boolean {
  if (!rolValido(rol)) return false;
  if (rol === "admin") return true;
  return (ESCRITURA[servicio] ?? []).includes(rol);
}
