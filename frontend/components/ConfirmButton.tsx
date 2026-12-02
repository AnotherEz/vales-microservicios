"use client";
import { useEffect, useState } from "react";

/** Botón de dos pasos: el primer clic pide confirmar y se arrepiente solo a los 4 s. */
export function ConfirmButton({ children, confirmar = "¿Seguro?", onConfirm, className = "btn sm danger", disabled }: {
  children: React.ReactNode; confirmar?: string; onConfirm: () => void; className?: string; disabled?: boolean;
}) {
  const [armado, setArmado] = useState(false);
  useEffect(() => {
    if (!armado) return;
    const t = setTimeout(() => setArmado(false), 4000);
    return () => clearTimeout(t);
  }, [armado]);
  return (
    <button
      type="button"
      className={armado ? className.replace("danger", "danger solid") : className}
      disabled={disabled}
      onClick={() => (armado ? (setArmado(false), onConfirm()) : setArmado(true))}
      onBlur={() => setArmado(false)}
    >
      {armado ? confirmar : children}
    </button>
  );
}
