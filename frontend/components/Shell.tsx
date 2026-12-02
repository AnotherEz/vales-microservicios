"use client";
import { LogOut, Menu, Moon, Search, Sun, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Toaster } from "sonner";
import { usePorAutorizar } from "@/lib/conteos";
import { ResumenProvider, useResumen } from "@/lib/resumen";
import { AccesoProvider, useAcceso } from "@/lib/acceso/cliente";
import { ROLES, type Rol } from "@/lib/acceso/permisos";
import { navPara } from "./nav";
import dynamic from "next/dynamic";
const Palette = dynamic(() => import("./Palette").then((m) => m.Palette), { ssr: false });
import { TicketProvider } from "./Ticket";

export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <AccesoProvider>
      <ResumenProvider>
        <TicketProvider>
          <Marco>{children}</Marco>
        </TicketProvider>
      </ResumenProvider>
    </AccesoProvider>
  );
}

function Marco({ children }: { children: React.ReactNode }) {
  const ruta = usePathname();
  const { porEstado, pendientesFactura } = useResumen();
  const acceso = useAcceso();
  const porAutorizar = usePorAutorizar();
  const [menu, setMenu] = useState(false);
  const [paleta, setPaleta] = useState(false);
  const [tema, setTema] = useState<"light" | "dark">("light");
  const [movil, setMovil] = useState(false);

  useEffect(() => {
    setTema((document.documentElement.dataset.theme as "light" | "dark") ?? "light");
  }, []);
  useEffect(() => setMenu(false), [ruta]);
  useEffect(() => {
    const m = matchMedia("(max-width: 920px)");
    const f = () => setMovil(m.matches);
    f();
    m.addEventListener("change", f);
    return () => m.removeEventListener("change", f);
  }, []);

  // En desarrollo Next compila cada pantalla la primera vez que se abre (de ahí la demora al cambiar de módulo):
  // se calientan en segundo plano, de una en una, cuando el navegador está libre. En producción no hace falta.
  useEffect(() => {
    if (process.env.NODE_ENV !== "development" || !acceso) return;
    const rutas = navPara(acceso.rol).flatMap((g) => g.items.map((i) => i.href)).filter((h) => h !== ruta);
    let vivo = true;
    const idle = (f: () => void) => ("requestIdleCallback" in window ? window.requestIdleCallback(f, { timeout: 4000 }) : setTimeout(f, 1500));
    (async () => {
      for (const h of rutas) {
        if (!vivo) return;
        await new Promise<void>((ok) => idle(ok));
        await fetch(h, { priority: "low" } as RequestInit).catch(() => {});
      }
    })();
    return () => { vivo = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [acceso?.rol]);

  // ⌘K / Ctrl+K abre la paleta desde cualquier pantalla.
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaleta((p) => !p);
      }
      if (e.key === "Escape") setMenu(false);
    };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, []);

  const alternarTema = useCallback(() => {
    const nuevo = tema === "dark" ? "light" : "dark";
    const h = document.documentElement;
    h.classList.add("tema-anim");
    h.dataset.theme = nuevo;
    setTimeout(() => h.classList.remove("tema-anim"), 450);
    try {
      localStorage.setItem("tema", nuevo);
    } catch {}
    setTema(nuevo);
  }, [tema]);

  const cuentas: Record<string, number | undefined> = {
    emitidos: porAutorizar,
    autorizados: porEstado?.[1]?.cantidad,
    porFacturar: pendientesFactura,
  };

  // Barra inferior (móvil): Panel, Vales y los dos primeros pasos del recorrido que el rol puede usar; el resto, en «Más».
  const permitidos = navPara(acceso?.rol).flatMap((g) => g.items);
  const rapidos = [
    ...permitidos.filter((n) => n.href === "/" || n.href === "/vales"),
    ...permitidos.filter((n) => ["/emitir", "/autorizar", "/atender", "/facturar"].includes(n.href)).slice(0, 2),
  ];

  const activo = (href: string) => (href === "/" ? ruta === "/" : ruta === href || ruta.startsWith(href + "/"));

  if (ruta === "/login") return <>{children}</>;
  return (
    <div className="app">
      <header className="topbar">
        <Link href="/" className="brand" aria-label="CombustiControl, inicio">
          <span className="brand-mark"><img src="/logo-mark.svg" alt="" width={26} height={26} /></span>
          <b>Combusti<em>Control</em></b>
        </Link>
        <button className="icon-btn" onClick={() => setPaleta(true)} aria-label="Buscar"><Search size={18} /></button>
        <button className="icon-btn" onClick={() => setMenu((m) => !m)} aria-label={menu ? "Cerrar menú" : "Abrir menú"} aria-expanded={menu}>
          {menu ? <X size={19} /> : <Menu size={19} />}
        </button>
      </header>
      <div className="scrim" data-open={menu} onClick={() => setMenu(false)} aria-hidden />

      <aside className="side" data-open={menu} aria-label="Navegación principal">
        <Link href="/" className="brand">
          <span className="brand-mark"><img src="/logo-mark.svg" alt="" width={26} height={26} /></span>
          <span>
            <b>Combusti<em>Control</em></b>
            <small>Vales de combustible</small>
          </span>
        </Link>
        <button className="search-btn" onClick={() => setPaleta(true)}>
          <Search size={15} aria-hidden /> Buscar o ir a…
          <kbd>⌘K</kbd>
        </button>
        <nav className="nav">
          {navPara(acceso?.rol).map((g, i) => (
            <div key={i} style={{ display: "contents" }}>
              {g.titulo && <div className="nav-title">{g.titulo}</div>}
              {g.items.map((n) => {
                const c = n.cuenta ? cuentas[n.cuenta] : undefined;
                return (
                  <Link key={n.href} href={n.href} className="nav-link" aria-current={activo(n.href) ? "page" : undefined}>
                    <n.Icono size={18} aria-hidden />
                    {n.texto}
                    {c != null && c > 0 && <span className="count" aria-label={`${c} pendientes`}>{c}</span>}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
        <div className="side-foot">
          <div className="who" title={acceso?.usuario}>
            <b>{acceso?.usuario ?? "…"}</b>
            <small>{acceso ? ROLES[acceso.rol as Rol] ?? acceso.rol : ""}</small>
          </div>
          <a className="icon-btn" href="/api/acceso" aria-label="Cerrar sesión" title="Cerrar sesión"><LogOut size={17} /></a>
          <button className="icon-btn" onClick={alternarTema} aria-label={tema === "dark" ? "Cambiar a tema claro" : "Cambiar a tema oscuro"}>
            {tema === "dark" ? <Sun size={17} /> : <Moon size={17} />}
          </button>
        </div>
      </aside>

      <main className="main" id="contenido">{children}</main>
      <nav className="tabbar" aria-label="Acceso rápido">
        {rapidos.map((n) => {
          const c = n.cuenta ? cuentas[n.cuenta] : undefined;
          return (
            <Link key={n.href} href={n.href} className="tab" aria-current={activo(n.href) ? "page" : undefined}>
              <n.Icono size={20} aria-hidden />
              <span>{n.texto}</span>
              {c != null && c > 0 && <i className="tab-count" aria-label={`${c} pendientes`}>{c}</i>}
            </Link>
          );
        })}
        <button className="tab" onClick={() => setMenu(true)} aria-label="Abrir el menú completo"><Menu size={20} aria-hidden /><span>Más</span></button>
      </nav>
      {paleta && <Palette abierta={paleta} onCerrar={() => setPaleta(false)} />}
      <Toaster position={movil ? "bottom-center" : "bottom-right"} offset={movil ? 84 : 24} theme={tema} closeButton toastOptions={{ style: { fontFamily: "var(--font-sans)" } }} />
    </div>
  );
}
