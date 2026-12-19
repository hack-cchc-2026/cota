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
