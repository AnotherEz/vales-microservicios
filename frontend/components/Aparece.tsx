import { Fragment } from "react";

interface Props {
  texto: string;
  /** Cuántas palabras del final llevan el subrayado que se dibuja. */
  subrayar?: number;
  /** Espera antes de la primera palabra (ms). */
  inicio?: number;
  /** Retraso entre palabras (ms). */
  paso?: number;
}

/**
 * Título que aparece palabra por palabra: cada una sube, se enfoca y se aclara. Es texto normal en el DOM
 * (un lector de pantalla lo lee tal cual) y con «reducir movimiento» se ve completo sin animar.
 */
export function Aparece({ texto, subrayar = 0, inicio = 150, paso = 90 }: Props) {
  const palabras = texto.split(" ");
  const corte = palabras.length - subrayar;
  const pal = (p: string, i: number) => (
    <span className="pal" style={{ "--i": i } as React.CSSProperties}>{p}</span>
  );
  const lista = (desde: number, hasta: number) =>
    palabras.slice(desde, hasta).map((p, k) => (
      <Fragment key={desde + k}>
        {k > 0 && " "}
        {pal(p, desde + k)}
      </Fragment>
    ));
  return (
    <span className="aparece" style={{ "--ini": `${inicio}ms`, "--paso": `${paso}ms`, "--sub": `${inicio + palabras.length * paso + 250}ms` } as React.CSSProperties}>
      {lista(0, corte)}
      {subrayar > 0 && (
        <>
          {" "}
          <span className="resalta">{lista(corte, palabras.length)}</span>
        </>
      )}
    </span>
  );
}
