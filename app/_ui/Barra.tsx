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
 * ancho, cuántos son. El color nunca va solo: la frase de al lado lo nombra.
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

// En la leyenda cada grupo va en una o dos palabras; el nombre completo queda en la lista.
const CORTO: Record<Consecuencia, string> = {
  en_obra: "Entran",
  por_aprobar: "Listos",
  en_revision: "En revisión",
  falta: "Les falta algo",
  no_entra: "No entran",
  rechazado: "Rechazados",
  sin_documentos: "Sin papeles",
};

/** Cada color con su nombre y cuántos son; un toque lleva a esa gente. */
export function Leyenda({ cuenta }: { cuenta: Cuenta }) {
  return (
    <ul className="flex flex-wrap gap-x-3.5">
      {EN_LA_BARRA.filter((consecuencia) => cuenta(consecuencia) > 0).map((consecuencia) => (
        <li key={consecuencia}>
          <Link href={`/trabajadores?ver=${consecuencia}`} className={"inline-flex min-h-6 items-center gap-1.5 whitespace-nowrap hover:text-texto hover:underline max-md:min-h-9"}>
            <span aria-hidden className={cx("size-2 shrink-0 rounded-full", CONSECUENCIA[consecuencia].barra)} />
            {CORTO[consecuencia]}
            <b className="font-medium text-texto tabular-nums">{cuenta(consecuencia)}</b>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** La barra con su leyenda debajo. */
export function BarraConLeyenda({ cuenta }: { cuenta: Cuenta }) {
  return (
    <>
      <Barra cuenta={cuenta} className="mb-2 h-2" />
      <Leyenda cuenta={cuenta} />
    </>
  );
}
