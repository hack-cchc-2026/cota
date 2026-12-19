import Link from "next/link";
import { db } from "@/lib/db";
import type { Alcance } from "@/lib/permisos";
import type { Rol } from "@/prisma/generated/enums";
import { fechaCorta, NOMBRE_DE_INGRESO, rutConPuntos } from "./formato";
import { Veredicto } from "./Veredicto";

/**
 * Los contratos marco y los trabajadores que alcanza a ver quien mira. Es la misma lista
 * para la constructora y para el contratista: lo único que cambia es el alcance.
 */
export async function ContratosYGente({ ver, rol }: { ver: Alcance; rol: Rol }) {
  const esContratista = rol === "contratista";
  const contratos = await db.contratoMarco.findMany({
    where: ver.contratosMarco,
    orderBy: { creadoEn: "asc" },
    include: {
      obra: true,
      contratista: true,
      // El último contrato marco subido: mientras no esté leído, el agente lo tiene en revisión.
      documentos: {
        where: { AND: [ver.documentos, { tipo: "contrato_marco", asignacionId: null }] },
        orderBy: { creadoEn: "desc" },
        take: 1,
        select: { leidoEn: true },
      },
      asignaciones: {
        where: ver.asignaciones,
        orderBy: { creadaEn: "asc" },
        include: {
          trabajador: true,
          documentos: { where: { AND: [ver.documentos, { origen: "subido" }] }, select: { creadoEn: true } },
        },
      },
    },
  });
  if (contratos.length === 0) {
    return <p className="mt-6 text-stone-600">Todavía no hay contratos marco para mostrar.</p>;
  }

  return (
    <div className="mt-6 space-y-6">
      {contratos.map((contrato) => {
        const confirmadas = contrato.reglasConfirmadasPorMandanteEn && contrato.reglasConfirmadasPorContratistaEn;
        const leyendo = contrato.documentos[0] && !contrato.documentos[0].leidoEn;
        return (
          <section key={contrato.id} className="overflow-hidden rounded-lg border border-stone-200 bg-white">
            <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-stone-200 px-4 py-3">
              <div>
                <h2 className="font-semibold">{contrato.contratista.razonSocial}</h2>
                <p className="text-sm text-stone-600">
                  {contrato.obra.nombre} · {contrato.faena ?? "Faena sin leer todavía"}
                </p>
              </div>
              <p className="text-sm text-stone-600">
                {contrato.fechaInicio
                  ? `${fechaCorta(contrato.fechaInicio)} al ${fechaCorta(contrato.fechaTermino)}`
                  : "Plazo sin leer todavía"}
                {" · "}
                {leyendo
                  ? "El agente está leyendo el contrato marco"
                  : confirmadas
                    ? "Reglas confirmadas por las dos partes"
                    : "Reglas sin confirmar"}
                {rol === "administrador_obra" && (
                  <>
                    {" · "}
                    <Link className="text-sky-700 underline" href={`/administrador/contrato-marco/${contrato.id}`}>
                      {contrato.documentos.length > 0 ? "Subir otro contrato marco" : "Subir contrato marco"}
                    </Link>
                  </>
                )}
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-xs text-stone-500">
                  <tr>
                    <th className="px-4 py-2 font-medium">Trabajador</th>
                    <th className="px-4 py-2 font-medium">Función</th>
                    <th className="px-4 py-2 font-medium">Veredicto</th>
                    <th className="px-4 py-2 font-medium">Ingreso</th>
                    {esContratista && <th className="px-4 py-2 font-medium" />}
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {contrato.asignaciones.map(({ id, trabajador, documentos, ...asignacion }) => {
                    const { funcion, veredicto, veredictoRazon, veredictoEn, ingreso } = asignacion;
                    // Hay documentos más nuevos que el último veredicto: el agente todavía no los revisa.
                    const enRevision = documentos.some((documento) => !veredictoEn || documento.creadoEn > veredictoEn);
                    return (
                    <tr key={id} className="align-top">
                      <td className="px-4 py-2">
                        <p className="font-medium">{trabajador.nombre}</p>
                        <p className="text-xs text-stone-500">{rutConPuntos(trabajador.rut)}</p>
                      </td>
                      <td className="px-4 py-2 text-stone-700">{funcion ?? (documentos.length > 0 ? "—" : "Sin contrato cargado")}</td>
                      <td className="max-w-xs px-4 py-2">
                        <Veredicto estado={veredicto} enRevision={enRevision} />
                        {!enRevision && veredicto && veredicto !== "apto" && (
                          <p className="mt-1 text-xs text-stone-600">{veredictoRazon}</p>
                        )}
                      </td>
                      <td className="px-4 py-2 whitespace-nowrap text-stone-700">
                        {!enRevision && (veredicto === "apto" || ingreso !== "pendiente") ? NOMBRE_DE_INGRESO[ingreso] : "—"}
                      </td>
                      {esContratista && (
                        <td className="space-y-1 px-4 py-2 whitespace-nowrap">
                          <Link className="block text-sky-700 underline" href={`/contratista/cargar?asignacion=${id}`}>
                            Agregar documentos
                          </Link>
                          <a className="block text-sky-700 underline" href={`/t/${trabajador.enlace}`}>
                            Abrir su carpeta
                          </a>
                        </td>
                      )}
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        );
      })}
    </div>
  );
}
