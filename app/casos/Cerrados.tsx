import { CircleCheck } from "lucide-react";
import Link from "next/link";
import { cx, enlace } from "@/app/_ui/estilos";
import { diaCorto } from "@/app/_ui/formato";
import { recorridoDe } from "@/app/_ui/recorrido";
import { Tarjeta } from "@/app/_ui/Tarjeta";
import type { CasoVisto } from "@/lib/casos";
import { db } from "@/lib/db";
import { alcance, type Quien } from "@/lib/permisos";

const A_LA_VISTA = 6;

/** La persona que aprobó, si una aprobó: es el respaldo de lo que el agente ejecutó. */
function aprobadoPor(caso: CasoVisto): string | null {
  const paso = caso.pasos.findLast(({ actor, texto }) => actor === "persona" && /aprob/i.test(texto));
  return paso ? (paso.texto.match(/^(.*?)\s+aprob/i)?.[1] ?? null) : null;
}

/**
 * Los casos que el agente llevó hasta el final no desaparecen: quedan aquí con cómo se
 * resolvieron, por qué etapas pasaron y con qué respaldo.
 */
export async function CerradosPorElAgente({ quien, cerrados }: { quien: Quien; cerrados: CasoVisto[] }) {
  if (cerrados.length === 0) return null;
  const ids = cerrados.map(({ propuesta }) => propuesta?.documentoId).filter((id): id is string => Boolean(id));
  const documentos = ids.length
    ? await db.documento.findMany({ where: { AND: [alcance(quien).documentos, { id: { in: ids } }] }, select: { id: true, nombre: true } })
    : [];
  const nombreDe = new Map(documentos.map(({ id, nombre }) => [id, nombre]));

  const fila = (caso: CasoVisto) => {
    const recorrido = recorridoDe({
      estado: caso.estado,
      abiertoEn: caso.abiertoEn,
      cerradoEn: caso.cerradoEn,
      pasos: caso.pasos.map((paso) => ({ cuando: paso.en, texto: paso.texto, dePersona: paso.actor === "persona", clave: paso.clave })),
    });
    const documentoId = caso.propuesta?.documentoId;
    const documento = documentoId ? nombreDe.get(documentoId) : undefined;
    const aprobo = aprobadoPor(caso);
    return (
      <li key={caso.id} className="grid gap-x-8 gap-y-1.5 border-b border-borde py-3.5 last:border-b-0 @3xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          <p className="font-medium text-pretty">{caso.titulo}</p>
          <p className="text-15 text-texto-suave text-pretty">{caso.cierre ?? "El caso quedó cerrado."}</p>
          <ol aria-label="Por dónde pasó" className="mt-1.5 flex flex-wrap gap-x-1.5 gap-y-0.5 text-13 text-texto-tenue">
            {recorrido.map((paso, i) => (
              <li key={paso.etapa} className="tabular-nums">
                {i > 0 && <span aria-hidden className="mr-1.5">→</span>}
                <span className={cx(paso.etapa === "cerrado" && "font-medium text-texto-suave")}>{paso.nombre}</span>
                {paso.cuando && ` ${diaCorto(paso.cuando)}`}
              </li>
            ))}
          </ol>
        </div>
        <div className="min-w-0 text-15">
          <p className="text-13 font-medium text-texto-suave">Respaldo</p>
          {documento ? (
            <p>
              <Link href={`/documentos/${documentoId}`} target="_blank" className={enlace}>
                {documento}
              </Link>
              {aprobo && <span className="text-texto-suave">, aprobado por {aprobo}</span>}
            </p>
          ) : aprobo ? (
            <p>Aprobado por {aprobo}.</p>
          ) : (
            <p className="text-texto-suave">
              Lo cerré {caso.cerradoEn ? `el ${diaCorto(caso.cerradoEn)}` : "yo"}. Cada paso quedó en la bitácora.
            </p>
          )}
        </div>
      </li>
    );
  };

  const [recientes, anteriores] = [cerrados.slice(0, A_LA_VISTA), cerrados.slice(A_LA_VISTA)];
  return (
    <Tarjeta
      id="cerrados"
      titulo="Cerrados por el agente"
      icono={CircleCheck}
      cuenta={cerrados.length}
      detalle="Lo que se resolvió, por dónde pasó y qué lo respalda. Los más recientes primero."
      className="mt-6"
    >
      <ul>{recientes.map(fila)}</ul>
      {anteriores.length > 0 && (
        <details className="group border-t border-borde">
          <summary className={cx(enlace, "flex min-h-11 cursor-pointer list-none items-center text-15 [&::-webkit-details-marker]:hidden")}>
            <span className="group-open:hidden">Ver {anteriores.length === 1 ? "1 caso anterior" : `${anteriores.length} casos anteriores`}</span>
            <span className="hidden group-open:inline">Ocultar los anteriores</span>
          </summary>
          <ul className="border-t border-borde">{anteriores.map(fila)}</ul>
        </details>
      )}
    </Tarjeta>
  );
}
