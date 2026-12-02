"use client";
import { CornerDownLeft, FileText, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { base, http, qs } from "@/lib/api";
import { useRetraso } from "@/lib/hooks";
import { camposVale, coincide, useIndiceVales } from "@/lib/indice";
import { estadoLabel } from "@/lib/estados";
import { titulo } from "@/lib/format";
import type { Pagina, Vale } from "@/lib/types";
import { useAcceso } from "@/lib/acceso/cliente";
import { navPara } from "./nav";
import { useTicket } from "./Ticket";

interface Item {
  id: string;
  texto: string;
  detalle?: string;
  icono: React.ReactNode;
  accion: () => void;
}

export function Palette({ abierta, onCerrar }: { abierta: boolean; onCerrar: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const { abrir } = useTicket();
  const acceso = useAcceso();
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const consulta = useRetraso(q.trim(), 220);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (abierta && !d.open) {
      setQ("");
      setSel(0);
      d.showModal();
    }
    if (!abierta && d.open) d.close();
  }, [abierta]);

  // Con el índice local las coincidencias salen en cada tecla; si hubiera demasiados vales, se consulta al servidor.
  const indice = useIndiceVales();
  const [remotos, setRemotos] = useState<Vale[]>([]);
  useEffect(() => {
    if (indice.completo || consulta.length < 2) {
      setRemotos([]);
      return;
    }
    let vivo = true;
    http<Pagina<Vale>>(`${base("api")}/api/vales${qs({ q: consulta, size: 6 })}`)
      .then((p) => vivo && setRemotos(p.content))
      .catch(() => vivo && setRemotos([]));
    return () => {
      vivo = false;
    };
  }, [consulta, indice.completo]);
  const vales = useMemo(() => {
    const t = q.trim();
    if (!t) return [];
    return indice.completo ? indice.vales.filter((v) => coincide(camposVale(v), t)).slice(0, 6) : remotos;
  }, [q, indice.completo, indice.vales, remotos]);

  const items = useMemo<Item[]>(() => {
    const t = q.trim().toLowerCase();
    const paginas = navPara(acceso?.rol).flatMap((g) => g.items)
      .filter((n) => !t || n.texto.toLowerCase().includes(t) || n.clave.includes(t))
      .map<Item>((n) => ({
        id: n.href,
        texto: n.texto,
        detalle: n.detalle,
        icono: <n.Icono size={17} aria-hidden />,
        accion: () => router.push(n.href),
      }));
    const porCodigo = vales.map<Item>((v) => ({
      id: `v-${v.codigoVale}`,
      texto: v.codigoVale,
      detalle: `${titulo(v.trabajador)} · ${estadoLabel(v.estadoVale)}`,
      icono: <FileText size={17} aria-hidden />,
      accion: () => abrir(v.codigoVale),
    }));
    return [...porCodigo, ...paginas];
  }, [q, vales, router, abrir, acceso?.rol]);

  useEffect(() => setSel(0), [q, vales.length]);

  const elegir = (i: Item | undefined) => {
    if (!i) return;
    onCerrar();
    // Deja que el diálogo de la paleta se cierre antes de abrir otro modal.
    setTimeout(i.accion, 0);
  };

  return (
    <dialog
      ref={ref}
      className="palette"
      aria-label="Buscar o ir a"
      onClose={onCerrar}
      onClick={(e) => e.target === ref.current && onCerrar()}
      onKeyDown={(e) => {
        if (e.key === "ArrowDown") (e.preventDefault(), setSel((s) => Math.min(s + 1, items.length - 1)));
        if (e.key === "ArrowUp") (e.preventDefault(), setSel((s) => Math.max(s - 1, 0)));
        if (e.key === "Enter") (e.preventDefault(), elegir(items[sel]));
      }}
    >
      <input
        autoFocus
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Buscar un vale por código o trabajador, o ir a…"
        aria-label="Buscar"
        role="combobox"
        aria-expanded="true"
        aria-controls="paleta-lista"
        aria-activedescendant={items[sel] ? `p-${sel}` : undefined}
        autoComplete="off"
        spellCheck={false}
      />
      <ul id="paleta-lista" role="listbox">
        {items.length === 0 && <li style={{ padding: "18px 14px", color: "var(--ink-3)" }}>Nada coincide con «{q}».</li>}
        {items.map((it, i) => (
          <li key={it.id} role="presentation">
            <button id={`p-${i}`} role="option" aria-selected={i === sel} onMouseMove={() => setSel(i)} onClick={() => elegir(it)}>
              {it.icono}
              <span className={it.id.startsWith("v-") ? "mono" : undefined}>{it.texto}</span>
              {it.detalle && <span className="r">{it.detalle}</span>}
            </button>
          </li>
        ))}
      </ul>
      <div className="foot">
        <span><kbd>↑</kbd> <kbd>↓</kbd> moverse</span>
        <span><kbd><CornerDownLeft size={10} aria-hidden /></kbd> abrir</span>
        <span><kbd>esc</kbd> cerrar</span>
        <Search size={13} aria-hidden style={{ marginLeft: "auto" }} />
      </div>
    </dialog>
  );
}
