import { ChevronDown, Flag } from "lucide-react";
import Link from "next/link";
import { boton, campo, cx, rotulo } from "@/app/_ui/estilos";
import { conMayuscula } from "@/app/_ui/formato";
import { Marco } from "@/app/_ui/Marco";
import { Aviso, Encabezado, Vacio } from "@/app/_ui/Pagina";
import { Tarjeta } from "@/app/_ui/Tarjeta";
import { db } from "@/lib/db";
import { avanceDe, habilDespues, metasDe } from "@/lib/metas";
import { alcance } from "@/lib/permisos";
import { fechaEnChile, fechaLarga, sumarDias } from "@/lib/reglas";
import { exigirUsuario } from "@/lib/sesion";
import { declararMeta } from "./acciones";
import { ESTADO_DE_META } from "./estado";

const FALLAS: Record<string, string> = {
  contrato: "Elige uno de tus contratos marco.",
  fecha: "La fecha tiene que ser posterior a hoy.",
  no_habil: "La fecha tiene que ser un día hábil: de lunes a viernes, sin feriados.",
  cantidad: "La cantidad de personas va de 1 a 50.",
  personas: "Una de las personas elegidas no es de ese contrato marco.",
  demasiadas: "Elegiste más personas que la cantidad de la meta.",
};

export default async function MetasDelContratista({ searchParams }: PageProps<"/contratista/metas">) {
  const sesion = await exigirUsuario("contratista");
  const { falla } = await searchParams;
  const ver = alcance(sesion.quien);
  const hoy = fechaEnChile();
  const [metas, contratos] = await Promise.all([
    metasDe(ver),
    db.contratoMarco.findMany({
      where: ver.contratosMarco,
      orderBy: { creadoEn: "asc" },
      include: {
        obra: { select: { nombre: true } },
        asignaciones: { where: ver.asignaciones, orderBy: { creadaEn: "asc" }, include: { trabajador: { select: { nombre: true } } } },
      },
    }),
  ]);
  const activas = metas.filter((meta) => meta.estado === "activa");
  const avances = await Promise.all(activas.map((meta) => avanceDe(ver, meta, hoy)));
  const anteriores = metas.filter((meta) => meta.estado !== "activa");

  return (
    <Marco sesion={sesion}>
      <Encabezado
        titulo="Metas"
        estado="Dices cuántos entran y qué día. El agente arma el plan y persigue lo que falta."
      />
      {typeof falla === "string" && FALLAS[falla] && (
        <Aviso tono="mal" className="mt-6">
          {FALLAS[falla]}
        </Aviso>
      )}

      <div className="mt-7 grid gap-6">
        {activas.length === 0 ? (
          <Vacio>Todavía no tienes metas. Declara la primera aquí abajo: por ejemplo, cinco pintores el lunes.</Vacio>
        ) : (
          <ul className="grid gap-3">
            {activas.map((meta, i) => {
              const avance = avances[i]!;
              const estado = ESTADO_DE_META[avance.estado];
              return (
                <li key={meta.id}>
                  <Link
                    href={`/contratista/metas/${meta.id}`}
                    className="flex items-center justify-between gap-4 rounded-bloque border border-borde bg-superficie px-5 py-4 hover:bg-hundido"
                  >
                    <div className="min-w-0">
                      <p className="text-16 font-medium">
                        {avance.listas} de {meta.cantidad} listos para el {fechaLarga(meta.fecha)}
                      </p>
                      <p className="mt-0.5 text-15 text-texto-suave">
                        {conMayuscula(meta.faena)} en {meta.marco.obra.nombre}
                      </p>
                    </div>
                    <span className="flex shrink-0 items-center gap-2 text-13 text-texto-suave">
                      <span aria-hidden className={cx("size-2 rounded-full", estado.punto)} />
                      {estado.nombre}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}

        {contratos.length > 0 && (
          <Tarjeta id="nueva-meta" titulo="Declarar una meta" icono={Flag} >
            <form action={declararMeta} className="grid gap-5 pt-2 pb-4">
              <div className="grid gap-5 @xl:grid-cols-3">
                <label className={rotulo}>
                  Contrato marco
                  <select name="contratoMarcoId" className={campo} defaultValue={contratos[0]!.id}>
                    {contratos.map((contrato) => (
                      <option key={contrato.id} value={contrato.id}>
                        {contrato.faena ?? "Contrato"} en {contrato.obra.nombre}
                      </option>
                    ))}
                  </select>
                </label>
                <label className={rotulo}>
                  Cuántas personas entran
                  <input name="cantidad" type="number" min={1} max={50} defaultValue={5} required className={campo} />
                </label>
                <label className={rotulo}>
                  Qué día entran
                  <input name="fecha" type="date" min={habilDespues(sumarDias(hoy, 1), 0)} defaultValue={habilDespues(hoy, 5)} required className={campo} />
                </label>
              </div>
              <label className={rotulo}>
                Faena (opcional)
                <input name="faena" placeholder="Por ejemplo: pintores" className={campo} />
              </label>
              {contratos.map((contrato) =>
                contrato.asignaciones.length === 0 ? null : (
                  <details key={contrato.id} className="group/van">
                    <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 text-primario [&::-webkit-details-marker]:hidden">
                      Elegir quiénes van{contratos.length > 1 ? ` (${contrato.faena ?? "contrato"} en ${contrato.obra.nombre})` : ""}
                      <span className="text-13 text-texto-suave">Opcional</span>
                      <ChevronDown aria-hidden size={18} strokeWidth={1.75} className="text-texto-tenue transition-transform duration-150 group-open/van:rotate-180" />
                    </summary>
                    <p className="text-15 text-texto-suave">Si todavía no lo sabes, déjalos sin marcar: el plan parte por sus datos.</p>
                    <fieldset aria-label="Quiénes van" className="mt-3 grid gap-1.5 @xl:grid-cols-2">
                      {contrato.asignaciones.map((asignacion) => (
                        <label key={asignacion.id} className="flex items-center gap-2.5 text-15">
                          <input type="checkbox" name="asignaciones" value={asignacion.id} className="size-4" />
                          {asignacion.trabajador.nombre}
                          {asignacion.ingreso === "aprobado" && <span className="text-13 text-texto-tenue">ya puede entrar</span>}
                        </label>
                      ))}
                    </fieldset>
                  </details>
                ),
              )}
              <div>
                <button type="submit" className={boton("principal")}>
                  Declarar la meta
                </button>
              </div>
            </form>
          </Tarjeta>
        )}

        {anteriores.length > 0 && (
          <Tarjeta id="anteriores" titulo="Metas anteriores">
            <ul className="divide-y divide-borde pb-2">
              {anteriores.map((meta) => (
                <li key={meta.id} className="flex justify-between gap-4 py-3 text-15">
                  <Link href={`/contratista/metas/${meta.id}`} className="hover:underline">
                    {meta.cantidad} · {meta.faena}, {fechaLarga(meta.fecha)}
                  </Link>
                  <span className="text-texto-suave">{ESTADO_DE_META[meta.estado as keyof typeof ESTADO_DE_META]?.nombre ?? meta.estado}</span>
                </li>
              ))}
            </ul>
          </Tarjeta>
        )}
      </div>
    </Marco>
  );
}
