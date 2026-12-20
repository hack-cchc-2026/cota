import { Check, ChevronDown, Eye, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { cx, enlace } from "@/app/_ui/estilos";
import { filasDelCalculo, partesDe } from "@/app/_ui/retencion";
import type { RevisionConOrigen } from "@/lib/mes/respaldo";
import { nombreDelMes, pesos, type Punto, type RevisionDelMonto } from "@/lib/reglas";

const ESTADO = {
  respaldado: { nombre: "Con respaldo", sello: "bg-bien-suave" },
  con_brechas: { nombre: "Con respaldo en parte", sello: "bg-ojo-suave" },
  sin_respaldo: { nombre: "Sin respaldo", sello: "bg-mal-suave" },
} as const;

const GRUPOS = [
  { estado: "brecha", titulo: "Lo que falta", icono: TriangleAlert, color: "text-mal" },
  { estado: "cumple", titulo: "Lo que lo respalda", icono: Check, color: "text-bien" },
  { estado: "revisar", titulo: "Revísalo tú", icono: Eye, color: "text-texto-suave" },
] as const;

const rotuloDeParte = "text-13 font-medium text-texto-suave";
const plegable = cx(enlace, "flex min-h-9 cursor-pointer list-none items-center gap-1 text-15 [&::-webkit-details-marker]:hidden");

/** El monto en tres cifras, y la cuenta completa al abrir. */
export function Calculo({
  fundamento,
  propuesto,
  tope,
  aprobado,
  origen,
}: {
  fundamento: string;
  propuesto: number | null;
  tope: number | null;
  /** Lo que se aprobó, si ya se decidió. */
  aprobado?: number | null;
  origen: RevisionConOrigen["origen"] | null;
}) {
  const { filas, notas } = filasDelCalculo(partesDe(fundamento).calculo);
  if (filas.length === 0 && notas.length === 0) return null;
  return (
    <section className="border-t border-borde px-5 py-4">
      <h3 className={rotuloDeParte}>El monto</h3>
      <dl className="mt-1 tabular-nums">
        <div className="flex justify-between gap-4 border-b border-borde py-2">
          <dt>Lo que calculó el agente</dt>
          <dd>{propuesto === null ? "Sin monto" : pesos(propuesto)}</dd>
        </div>
        <div className="flex justify-between gap-4 py-2 font-medium">
          <dt>{aprobado == null ? "Lo que tiene respaldo" : "Lo que se aprobó"}</dt>
          <dd>{aprobado != null ? pesos(aprobado) : tope === null ? "Nada todavía" : pesos(tope)}</dd>
        </div>
      </dl>
      <details className="group">
        <summary className={plegable}>
          Ver cómo se calculó
          <ChevronDown aria-hidden size={16} strokeWidth={2} className="transition-transform duration-150 group-open:rotate-180" />
        </summary>
        <dl className="mt-1">
          {filas.map((fila, i) => (
            <div key={i} className={cx("flex justify-between gap-4 border-b border-borde py-1.5 text-15 last:border-b-0", fila.parte && "pl-4 text-texto-suave", fila.total && "font-medium")}>
              <dt className="min-w-0">
                {fila.etiqueta}
                {fila.detalle && <span className="block text-13 font-normal text-texto-suave">{fila.detalle}</span>}
              </dt>
              <dd className="shrink-0 tabular-nums">{fila.valor}</dd>
            </div>
          ))}
        </dl>
        {notas.map((nota) => (
          <p key={nota} className="mt-2 text-13 text-texto-suave">
            {nota}
          </p>
        ))}
      </details>
      {origen?.periodo && (
        <p className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-15">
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

function Fuentes({ punto, contrato }: { punto: Punto; contrato: string | null }) {
  return (
    <ul className="mt-0.5 flex flex-wrap gap-x-4 text-13 text-texto-suave">
      {punto.fuentes.map(({ nombre, enlace: donde }) => {
        const href = donde ?? (nombre.startsWith("Contrato marco") && contrato ? `/documentos/${contrato}` : null);
        return (
          <li key={nombre}>
            {href ? (
              <a href={href} target="_blank" rel="noreferrer" className={enlace}>
                {nombre}
              </a>
            ) : (
              nombre
            )}
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Lo que el agente encontró al revisar la ley, el contrato y los papeles. Primero la conclusión;
 * después, lo que falta, lo que lo respalda y lo que tiene que mirar una persona.
 */
export function Respaldo({
  revision,
  contrato,
  analisis,
}: {
  revision: Pick<RevisionDelMonto, "estado" | "titulo" | "que" | "puntos">;
  /** El contrato marco, para abrirlo desde la cita. */
  contrato: string | null;
  /** El análisis completo, con la ley y las sentencias, para quien lo puede ver. */
  analisis: string | null;
}) {
  const { nombre, sello } = ESTADO[revision.estado];
  return (
    <section className="border-t border-borde px-5 py-4">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h3 className={rotuloDeParte}>Respaldo legal</h3>
        <span className={cx("inline-flex h-6 items-center rounded-full px-2.5 text-13 font-medium", sello)}>{nombre}</span>
      </div>
      <p className="mt-2 text-19 font-medium text-balance">{revision.titulo}</p>
      <p className="max-w-[72ch] text-texto-suave">{revision.que}</p>
      <div className="mt-3 space-y-3">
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
                    <div className="min-w-0">
                      <p>{p.texto}</p>
                      {p.detalle && estado === "brecha" && <p className="max-w-[72ch] text-texto-suave">{p.detalle}</p>}
                      <Fuentes punto={p} contrato={contrato} />
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
      <p className="mt-3 flex flex-wrap gap-x-4 text-13 text-texto-suave">
        Lo revisó el agente. Las citas legales están por confirmar con el abogado.
        {analisis && (
          <Link href={analisis} className={enlace}>
            Ver el análisis completo, con sentencias
          </Link>
        )}
      </p>
    </section>
  );
}
