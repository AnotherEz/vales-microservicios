"use client";
import { createContext, useContext, useEffect, useState } from "react";
import { usePathname } from "next/navigation";

export interface Acceso { usuario: string; rol: string }
const Ctx = createContext<Acceso | undefined>(undefined);
export const useAcceso = () => useContext(Ctx);

export function AccesoProvider({ children }: { children: React.ReactNode }) {
  const [a, setA] = useState<Acceso>();
  const enLogin = usePathname() === "/login";
  useEffect(() => {
    if (enLogin) return;
    let vivo = true;
    fetch("/api/sesion", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: Acceso) => vivo && setA(d))
      .catch(() => vivo && (window.location.href = "/login"));
    return () => { vivo = false; };
  }, [enLogin]);
  return <Ctx.Provider value={a}>{children}</Ctx.Provider>;
}
