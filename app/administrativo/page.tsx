import Link from "next/link";
import { estaEnRevision, rutConPuntos } from "@/app/_ui/formato";
import { Marco } from "@/app/_ui/Marco";
import { Veredicto } from "@/app/_ui/Veredicto";
import { db } from "@/lib/db";
import { alcance } from "@/lib/permisos";
import { exigirUsuario } from "@/lib/sesion";

const GRUPOS = [
  { clave: "por_aprobar", titulo: "Por aprobar", bajada: "El agente los encontró aptos. Falta tu decisión." },
  { clave: "observados", titulo: "Con observaciones", bajada: "Esperan una corrección del contratista." },
  { clave: "en_revision", titulo: "En revisión", bajada: "El agente está leyendo sus documentos." },
  { clave: "decididos", titulo: "Ya decididos", bajada: "" },
  { clave: "sin_documentos", titulo: "Sin documentos", bajada: "El contratista todavía no carga su legajo." },
] as const;

export default async function Bandeja() {
  const sesion = await exigirUsuario("administrativo_obra");
  const ver = alcance(sesion.quien);
  const asignaciones = await db.asignacion.findMany({
    where: ver.asignaciones,
    orderBy: { creadaEn: "asc" },
    include: {
      trabajador: true,
      contratoMarco: { include: { contratista: true, obra: true } },
      documentos: { where: { AND: [ver.documentos, { origen: "subido" }] }, select: { creadoEn: true } },
    },
  });

  const grupoDe = (asignacion: (typeof asignaciones)[number]) => {
    if (asignacion.documentos.length === 0) return "sin_documentos";
    if (estaEnRevision(asignacion)) return "en_revision";
    if (asignacion.ingreso !== "pendiente") return "decididos";
    return asignacion.veredicto === "apto" ? "por_aprobar" : "observados";
  };

  return (
    <Marco sesion={sesion}>
      <h1 className="text-2xl font-semibold tracking-tight">Bandeja de ingresos</h1>
      <p className="mt-1 text-stone-600">Cada trabajador llega con el veredicto ya puesto. Abre uno para ver su legajo.</p>

      {GRUPOS.map((grupo) => {
        const filas = asignaciones.filter((asignacion) => grupoDe(asignacion) === grupo.clave);
        if (filas.length === 0 && grupo.clave !== "por_aprobar") return null;
        return (
          <section key={grupo.clave} className="mt-8">
            <h2 className="font-semibold">
              {grupo.titulo} <span className="font-normal text-stone-500">{filas.length}</span>
            </h2>
            {grupo.bajada && <p className="text-sm text-stone-600">{grupo.bajada}</p>}
            {filas.length === 0 ? (
              <p className="mt-2 text-sm text-stone-600">No hay ingresos esperando tu decisión.</p>
            ) : (
              <ul className="mt-2 divide-y divide-stone-100 overflow-hidden rounded-lg border border-stone-200 bg-white">
                {filas.map((asignacion) => (
                  <li key={asignacion.id}>
                    <Link
                      href={`/legajo/${asignacion.id}`}
                      className="grid items-start gap-x-4 gap-y-1 px-4 py-3 hover:bg-stone-50 sm:grid-cols-[minmax(0,15rem)_7rem_minmax(0,1fr)]"
                    >
                      <div>
                        <p className="font-medium">{asignacion.trabajador.nombre}</p>
                        <p className="text-xs text-stone-500">
                          {rutConPuntos(asignacion.trabajador.rut)} · {asignacion.contratoMarco.contratista.razonSocial}
                        </p>
                      </div>
                      <div>
                        <Veredicto estado={asignacion.veredicto} enRevision={grupo.clave === "en_revision"} />
                        {asignacion.ingreso !== "pendiente" && (
                          <p className="mt-1 text-xs text-stone-500">
                            Ingreso {asignacion.ingreso === "aprobado" ? "aprobado" : "rechazado"}
                          </p>
                        )}
                      </div>
                      <p className="text-sm text-stone-700">
                        {grupo.clave === "en_revision" || grupo.clave === "sin_documentos"
                          ? (asignacion.funcion ?? "")
                          : asignacion.veredictoRazon}
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </Marco>
  );
}
