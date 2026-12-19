import { Fragment } from "react";
import { cx } from "./estilos";
import { bloques, type Trozo } from "./formatoDelTexto";

function Linea({ trozos }: { trozos: Trozo[] }) {
  return trozos.map((t, i) =>
    t.tipo === "negrita" ? (
      <strong key={i} className="font-semibold text-texto">
        {t.texto}
      </strong>
    ) : t.tipo === "cursiva" ? (
      <em key={i}>{t.texto}</em>
    ) : (
      <Fragment key={i}>{t.texto}</Fragment>
    ),
  );
}

/** Lo que escribe el agente, con párrafos, listas y negritas. Todo se muestra como texto: sin HTML. */
export function TextoConFormato({ texto, className }: { texto: string; className?: string }) {
  return (
    <div className={cx("space-y-1.5 [overflow-wrap:anywhere]", className)}>
      {bloques(texto).map((b, i) =>
        b.tipo === "titulo" ? (
          <p key={i} className="font-medium text-texto">
            <Linea trozos={b.trozos} />
          </p>
        ) : b.tipo === "lista" ? (
          (() => {
            const Lista = b.numerada ? "ol" : "ul";
            return (
              <Lista key={i} className={cx("space-y-0.5 pl-5", b.numerada ? "list-decimal" : "list-disc")}>
                {b.items.map((item, j) => (
                  <li key={j}>
                    <Linea trozos={item} />
                  </li>
                ))}
              </Lista>
            );
          })()
        ) : (
          <p key={i}>
            {b.lineas.map((linea, j) => (
              <Fragment key={j}>
                {j > 0 && <br />}
                <Linea trozos={linea} />
              </Fragment>
            ))}
          </p>
        ),
      )}
    </div>
  );
}
