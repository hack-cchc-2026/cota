import { Check, Eye, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { cx, enlace } from "@/app/_ui/estilos";
import type { RevisionConOrigen } from "@/lib/mes/respaldo";
import { nombreDelMes, pesos, type Punto } from "@/lib/reglas";

const ESTADO = {
  respaldado: { nombre: "Con respaldo", sello: "bg-bien-suave" },
  con_brechas: { nombre: "Con brechas", sello: "bg-ojo-suave" },
  sin_respaldo: { nombre: "Sin respaldo", sello: "bg-mal-suave" },
} as const;

const GRUPOS = [
  { estado: "brecha", titulo: "Lo que falta", icono: TriangleAlert, color: "text-mal" },
  { estado: "cumple", titulo: "Lo que lo respalda", icono: Check, color: "text-bien" },
  { estado: "revisar", titulo: "Revísalo tú", icono: Eye, color: "text-texto-suave" },
] as const satisfies { estado: Punto["estado"]; titulo: string; icono: unknown; color: string }[];

const parte = "text-13 font-medium text-texto-suave";

/** Cómo se calculó el monto: una línea por persona, y si consta o no en un papel. */
export function Calculo({
  revision,
  propuesto,
  aprobado,
}: {
  revision: Pick<RevisionConOrigen, "lineas" | "tope"> & { origen: RevisionConOrigen["origen"] | null };
  propuesto: number | null;
  /** Lo que se aprobó, si ya se decidió. */
  aprobado?: number | null;
}) {
  const { lineas, tope, origen } = revision;
  const final = aprobado ?? tope;
  if (lineas.length === 0) return null;
  return (
    <section className="@container border-t border-borde px-5 py-4">
      <h3 className={parte}>Cómo se calculó</h3>
      <ul className="mt-1">
        {lineas.map((l, i) => (
          <li key={i} className="flex items-baseline justify-between gap-4 border-b border-borde py-2">
            <span className="min-w-0">
              {l.concepto}
              <span className="block text-13 text-texto-suave">
                {l.dias !== null && `${l.dias} ${l.dias === 1 ? "día" : "días"} sin cotizar`}
                {l.valorDiario !== null && ` × ${pesos(l.valorDiario)}`}
                {l.dias !== null && !l.respaldada && ". "}
                {!l.respaldada && "No cuenta: no consta en un papel."}
              </span>
            </span>
            <span className={cx("shrink-0 tabular-nums", !l.respaldada && "text-texto-suave line-through")}>{l.monto === null ? "Sin monto" : pesos(l.monto)}</span>
          </li>
        ))}
      </ul>
      <dl className="mt-2 space-y-1 tabular-nums">
        {propuesto !== null && propuesto !== final && (
          <div className="flex justify-between gap-4 text-15 text-texto-suave">
            <dt>Propuesto por el agente</dt>
            <dd>{pesos(propuesto)}</dd>
          </div>
        )}
        <div className="flex justify-between gap-4 font-medium">
          <dt>{aprobado == null ? "Máximo con respaldo" : "Aprobado"}</dt>
          <dd>{final === null ? "Ninguno" : pesos(final)}</dd>
        </div>
      </dl>
      {origen?.periodo && (
        <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-15">
          <span className="text-texto-suave">De dónde sale:</span>
          <Link href={`/cierre?${new URLSearchParams({ contrato: origen.contratoMarcoId, periodo: origen.periodo })}`} className={enlace}>
            Días de {nombreDelMes(origen.periodo)}
          </Link>
          {origen.planilla && (
            <a href={`/documentos/${origen.planilla}`} target="_blank" rel="noreferrer" className={enlace}>
              Planilla de cotizaciones
            </a>
          )}
          {origen.f30 && (
            <a href={`/documentos/${origen.f30}`} target="_blank" rel="noreferrer" className={enlace}>
              Certificado F30-1
            </a>
          )}
        </p>
      )}
    </section>
  );
}

/** Lo que el agente encontró al revisar la ley, el contrato y los papeles. Primero, lo que falta. */
export function Respaldo({
  revision,
  conMonto,
  contrato,
}: {
  revision: Pick<RevisionConOrigen, "estado" | "puntos">;
  conMonto: boolean;
  /** El contrato marco, para abrirlo desde la cita. */
  contrato: string | null;
}) {
  const { nombre, sello } = ESTADO[revision.estado];
  return (
    <section className="border-t border-borde px-5 py-4">
      <h3 className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className={parte}>{conMonto ? "Respaldo del monto" : "Respaldo"}</span>
        <span className={cx("inline-flex h-6 items-center rounded-full px-2.5 text-13 font-medium", sello)}>{nombre}</span>
      </h3>
      <div className="mt-2 space-y-3">
        {GRUPOS.map(({ estado, titulo, icono: Icono, color }) => {
          const suyos = revision.puntos.filter((p) => p.estado === estado);
          if (suyos.length === 0) return null;
          return (
            <div key={estado}>
              <h4 className="text-15 font-medium">{titulo}</h4>
              <ul className="mt-1 space-y-2">
                {suyos.map((p) => (
                  <li key={p.texto} className="flex gap-2.5 text-15">
                    <Icono aria-hidden size={16} strokeWidth={2} className={cx("mt-1 shrink-0", color)} />
                    <span className="min-w-0">
                      {p.texto}
                      <span className="block text-13 text-texto-suave">
                        {p.fuente.startsWith("Contrato marco") && contrato ? (
                          <a href={`/documentos/${contrato}`} target="_blank" rel="noreferrer" className={enlace}>
                            {p.fuente}
                          </a>
                        ) : (
                          <>
                            {p.fuente}
                            {p.enlace && (
                              <>
                                .{" "}
                                <a href={p.enlace} target="_blank" rel="noreferrer" className={enlace}>
                                  Leer el dictamen
                                </a>
                              </>
                            )}
                          </>
                        )}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
      <p className="mt-3 text-13 text-texto-suave">Lo revisó el agente. Las citas legales están por confirmar con el abogado.</p>
    </section>
  );
}
