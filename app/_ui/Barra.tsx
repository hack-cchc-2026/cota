import Link from "next/link";
import { CONSECUENCIA, EN_LA_BARRA, type Consecuencia } from "./consecuencia";
import { cx } from "./estilos";

type Cuenta = (consecuencia: Consecuencia) => number;

const frase = (cuenta: Cuenta) =>
  EN_LA_BARRA.filter((consecuencia) => cuenta(consecuencia) > 0)
    .map((consecuencia) => `${cuenta(consecuencia)} ${CONSECUENCIA[consecuencia].titulo.toLowerCase()}`)
    .join(", ");

/**
 * La gente de una obra o de un contratista en una sola barra: cada tramo es un grupo y su
 * ancho, cuántos son. El color nunca va solo: la leyenda o la frase de al lado lo nombran.
 */
export function Barra({ cuenta, className }: { cuenta: Cuenta; className?: string }) {
  const tramos = EN_LA_BARRA.filter((consecuencia) => cuenta(consecuencia) > 0);
  return (
    <div role="img" aria-label={frase(cuenta) || "Sin trabajadores"} className={cx("flex gap-0.5", className)}>
      {tramos.length === 0 && <span className="h-full flex-1 rounded-[3px] bg-hundido" />}
      {tramos.map((consecuencia) => (
        <span
          key={consecuencia}
          title={`${CONSECUENCIA[consecuencia].titulo}: ${cuenta(consecuencia)}`}
          style={{ flexGrow: cuenta(consecuencia) }}
          className={cx("h-full min-w-1.5 basis-0 rounded-[3px]", CONSECUENCIA[consecuencia].barra)}
        />
      ))}
    </div>
  );
}

/** La leyenda de la barra. Cada grupo abre la lista ya filtrada. */
export function Leyenda({ cuenta, className }: { cuenta: Cuenta; className?: string }) {
  return (
    <ul className={cx("flex flex-wrap gap-x-6 gap-y-1", className)}>
      {EN_LA_BARRA.filter((consecuencia) => cuenta(consecuencia) > 0).map((consecuencia) => (
        <li key={consecuencia}>
          <Link
            href={`/trabajadores?ver=${consecuencia}`}
            className="group flex min-h-10 items-center gap-2 text-15 text-texto-suave hover:text-texto"
          >
            <span aria-hidden className={cx("size-2.5 shrink-0 rounded-[3px]", CONSECUENCIA[consecuencia].barra)} />
            <span className="font-medium text-texto tabular-nums">{cuenta(consecuencia)}</span>
            <span className="underline-offset-4 group-hover:underline">{CONSECUENCIA[consecuencia].titulo}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
