import Link from "next/link";
import { notFound } from "next/navigation";
import { rutConPuntos } from "@/app/_ui/formato";
import { Marco } from "@/app/_ui/Marco";
import { Veredicto } from "@/app/_ui/Veredicto";
import { expedienteDeObra, type EstadoDePapel } from "@/lib/expediente";
import { alcance } from "@/lib/permisos";
import { exigirUsuario, inicioDe } from "@/lib/sesion";

const ESTADO: Record<EstadoDePapel, { nombre: string; color: string }> = {
  al_dia: { nombre: "Al día", color: "text-emerald-800" },
  falta: { nombre: "Falta", color: "text-red-800" },
  sin_firma: { nombre: "Sin firma", color: "text-red-800" },
  con_observacion: { nombre: "Con observación", color: "text-amber-800" },
  en_revision: { nombre: "En revisión", color: "text-sky-800" },
};

export default async function ExpedienteDeObra({ params }: PageProps<"/expediente/[id]">) {
  const sesion = await exigirUsuario("administrador_obra", "administrativo_obra");
  const { id } = await params;
  const expediente = await expedienteDeObra(alcance(sesion.quien), id);
  if (!expediente) notFound();
  const { obra, columnas, grupos, resumen } = expediente;
  const pendientes = columnas.filter(({ clave }) => resumen.pendientesPorColumna[clave]! > 0);

  return (
    <Marco sesion={sesion}>
      <Link href={inicioDe(sesion)} className="text-sm text-stone-600 hover:underline">
        ← Volver
      </Link>
      <h1 className="mt-3 text-2xl font-semibold tracking-tight">Expediente de {obra.nombre}</h1>
      <p className="mt-1 text-stone-600">
        {resumen.trabajadores === 0
          ? "Todavía no hay trabajadores cargados en esta obra."
          : `${resumen.alDia} de ${resumen.trabajadores} trabajadores tienen sus documentos al día.`}
      </p>
      {pendientes.length > 0 && (
        <ul className="mt-3 text-sm text-stone-700">
          {pendientes.map(({ clave, nombre }) => (
            <li key={clave}>
              {nombre}: pendiente en {resumen.pendientesPorColumna[clave]} de {resumen.trabajadores}
            </li>
          ))}
        </ul>
      )}

      {grupos.map((grupo) => (
        <section key={grupo.contratoMarcoId} className="mt-8">
          <h2 className="font-semibold">{grupo.contratista}</h2>
          <p className="text-sm text-stone-600">
            {grupo.faena ?? "Faena sin leer"}. {grupo.resumen.alDia} de {grupo.resumen.trabajadores} al día.
          </p>
          {grupo.filas.length === 0 ? (
            <p className="mt-2 text-sm text-stone-600">Este contratista todavía no carga trabajadores.</p>
          ) : (
            <div className="mt-2 overflow-x-auto rounded-lg border border-stone-200 bg-white">
              <table className="w-full min-w-[56rem] text-left text-sm">
                <thead className="text-xs text-stone-500">
                  <tr>
                    <th className="px-4 py-2 font-medium">Trabajador</th>
                    <th className="px-4 py-2 font-medium">Veredicto</th>
                    {columnas.map(({ clave, nombre }) => (
                      <th key={clave} className="px-4 py-2 font-medium">
                        {nombre}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {grupo.filas.map((fila) => (
                    <tr key={fila.asignacionId} className="align-top">
                      <td className="px-4 py-3">
                        <Link href={`/legajo/${fila.asignacionId}`} className="font-medium hover:underline">
                          {fila.trabajador.nombre}
                        </Link>
                        <p className="text-xs text-stone-500">
                          {rutConPuntos(fila.trabajador.rut)}
                          {fila.funcion && `, ${fila.funcion}`}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <Veredicto estado={fila.veredicto} enRevision={fila.enRevision} />
                      </td>
                      {columnas.map(({ clave }) => {
                        const celda = fila.celdas[clave]!;
                        const { nombre, color } = ESTADO[celda.estado];
                        return (
                          <td key={clave} className="px-4 py-3">
                            {celda.documentoId ? (
                              <Link
                                href={`/legajo/${fila.asignacionId}?doc=${celda.documentoId}`}
                                className={`${color} underline`}
                              >
                                {nombre}
                              </Link>
                            ) : (
                              <span className={color}>{nombre}</span>
                            )}
                            {celda.detalle && <p className="mt-1 max-w-56 text-xs text-stone-500">{celda.detalle}</p>}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ))}
    </Marco>
  );
}
