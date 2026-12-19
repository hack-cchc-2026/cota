import type { EstadoVeredicto } from "@/prisma/generated/enums";
import { cx } from "./estilos";
import { NOMBRE_DE_VEREDICTO } from "./formato";

const PUNTO: Record<EstadoVeredicto, string> = {
  apto: "bg-bien",
  observado: "bg-ojo",
  no_apto: "bg-mal",
};

/** Un estado: un punto de color y la palabra, en texto normal. */
export function Estado({ punto, children, className }: { punto: string; children: string; className?: string }) {
  return (
    <span className={cx("inline-flex items-center gap-2 whitespace-nowrap text-texto", className)}>
      <span aria-hidden className={cx("size-2 shrink-0 rounded-full", punto)} />
      {children}
    </span>
  );
}

export function Veredicto({
  estado,
  enRevision = false,
  className,
}: {
  estado: EstadoVeredicto | null;
  enRevision?: boolean;
  className?: string;
}) {
  if (enRevision) {
    return (
      <Estado punto="border-[1.5px] border-texto-tenue border-r-transparent" className={className}>
        En revisión
      </Estado>
    );
  }
  if (!estado) {
    return (
      <Estado punto="border-[1.5px] border-borde-fuerte" className={cx("text-texto-suave", className)}>
        Sin revisar
      </Estado>
    );
  }
  return (
    <Estado punto={PUNTO[estado]} className={className}>
      {NOMBRE_DE_VEREDICTO[estado]}
    </Estado>
  );
}
