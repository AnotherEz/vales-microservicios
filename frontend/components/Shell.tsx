"use client";
import { Fuel, Menu, Moon, Search, Sun, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Toaster } from "sonner";
import { ResumenProvider, useResumen } from "@/lib/resumen";
import { NAV } from "./nav";
import { Palette } from "./Palette";
import { TicketProvider } from "./Ticket";

export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <ResumenProvider>
      <TicketProvider>
        <Marco>{children}</Marco>
      </TicketProvider>
    </ResumenProvider>
  );
}

function Marco({ children }: { children: React.ReactNode }) {
  const ruta = usePathname();
  const { porEstado, pendientesFactura } = useResumen();
  const [menu, setMenu] = useState(false);
  const [paleta, setPaleta] = useState(false);
  const [tema, setTema] = useState<"light" | "dark">("light");

  useEffect(() => {
    setTema((document.documentElement.dataset.theme as "light" | "dark") ?? "light");
  }, []);
  useEffect(() => setMenu(false), [ruta]);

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
    document.documentElement.dataset.theme = nuevo;
    try {
      localStorage.setItem("tema", nuevo);
    } catch {}
    setTema(nuevo);
  }, [tema]);

  const cuentas: Record<string, number | undefined> = {
    emitidos: porEstado?.[0]?.cantidad,
    autorizados: porEstado?.[1]?.cantidad,
    porFacturar: pendientesFactura,
  };

  const activo = (href: string) => (href === "/" ? ruta === "/" : ruta === href || ruta.startsWith(href + "/"));

  return (
    <div className="app">
      <header className="topbar">
        <Link href="/" className="brand" aria-label="Vales de combustible, inicio">
          <span className="brand-mark"><Fuel size={17} aria-hidden /></span>
          <b>Vales</b>
        </Link>
        <button className="icon-btn" onClick={() => setPaleta(true)} aria-label="Buscar"><Search size={18} /></button>
        <button className="icon-btn" onClick={() => setMenu((m) => !m)} aria-label={menu ? "Cerrar menú" : "Abrir menú"} aria-expanded={menu}>
          {menu ? <X size={19} /> : <Menu size={19} />}
        </button>
      </header>
      <div className="scrim" data-open={menu} onClick={() => setMenu(false)} aria-hidden />

      <aside className="side" data-open={menu} aria-label="Navegación principal">
        <Link href="/" className="brand">
          <span className="brand-mark"><Fuel size={18} aria-hidden /></span>
          <span>
            <b>Vales de combustible</b>
            <small>Un solo lugar, ocho servicios</small>
          </span>
        </Link>
        <button className="search-btn" onClick={() => setPaleta(true)}>
          <Search size={15} aria-hidden /> Buscar o ir a…
          <kbd>⌘K</kbd>
        </button>
        <nav className="nav">
          {NAV.map((g, i) => (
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
          <span className="who">Sistemas orientados a servicios</span>
          <button className="icon-btn" onClick={alternarTema} aria-label={tema === "dark" ? "Cambiar a tema claro" : "Cambiar a tema oscuro"}>
            {tema === "dark" ? <Sun size={17} /> : <Moon size={17} />}
          </button>
        </div>
      </aside>

      <main className="main" id="contenido">{children}</main>
      <Palette abierta={paleta} onCerrar={() => setPaleta(false)} />
      <Toaster position="bottom-right" theme={tema} closeButton toastOptions={{ style: { fontFamily: "var(--font-sans)" } }} />
    </div>
  );
}
