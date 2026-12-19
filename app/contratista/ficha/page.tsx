import { notFound } from "next/navigation";
import { Personas } from "@/app/asistencia/Personas";
import { boton, campo, rotulo } from "@/app/_ui/estilos";
import { conMayuscula, cuantos, momentoCorto, rutConPuntos } from "@/app/_ui/formato";
import { Marco } from "@/app/_ui/Marco";
import { Aviso, Cifras, Encabezado, Vacio } from "@/app/_ui/Pagina";
import { diaPedido, fichaDelDia, mensajeDeFalla } from "@/lib/dia";
import { alcance } from "@/lib/permisos";
import { fechaEnChile, fechaLarga } from "@/lib/reglas";
import { exigirUsuario } from "@/lib/sesion";
import { cerrarFicha } from "./acciones";

export default async function FichaDelDia({ searchParams }: PageProps<"/contratista/ficha">) {
  const sesion = await exigirUsuario("contratista");
  const { contrato, fecha: pedida, falla } = await searchParams;
  const fecha = diaPedido(pedida);
  const contratoMarcoId = typeof contrato === "string" && contrato ? contrato : undefined;
  const ficha = await fichaDelDia(alcance(sesion.quien), fecha, contratoMarcoId);
  if (!ficha && contratoMarcoId) notFound();

  if (!ficha) {
    return (
      <Marco sesion={sesion}>
        <Encabezado titulo="Ficha del día" />
        <div className="mt-7">
          <Vacio>Para declarar quién vino necesitas un contrato marco con una constructora. Todavía no tienes ninguno.</Vacio>
        </div>
      </Marco>
    );
  }

  const { marco, personas, sinCargar, resumen } = ficha;
  const mensaje = mensajeDeFalla(falla);
  const faena = marco.faena ? conMayuscula(marco.faena) : "";
  const declarados = personas.filter((p) => p.enFicha).length;
  const conAsistencia = [...personas, ...sinCargar].some((p) => p.enAsistencia);

  return (
    <Marco sesion={sesion}>
      <Encabezado
        titulo="Ficha del día"
        estado={`${conMayuscula(fechaLarga(fecha))} en ${marco.obra.nombre}. ${
          ficha.cerrada
            ? `Declaraste a ${cuantos(declarados, "persona", "personas")}.`
            : "Marca quién vino y en qué trabajó, y cierra la ficha antes de las 10:00."
        }`}
      />

      <form method="get" className="mt-7 flex flex-wrap items-end gap-3">
        {ficha.contratos.length > 1 && (
          <label className={rotulo}>
            Contrato marco
            <select name="contrato" defaultValue={marco.id} className={campo}>
              {ficha.contratos.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.obra.nombre}
                  {c.faena ? `, ${c.faena}` : ""}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className={rotulo}>
          Día
          <input type="date" name="fecha" defaultValue={fecha} max={fechaEnChile()} className={campo} />
        </label>
        <button className={boton("secundario")}>Ver ese día</button>
      </form>

      {mensaje && (
        <Aviso tono="mal" className="mt-7">
          {mensaje}
        </Aviso>
      )}

      {ficha.cerrada ? (
        <>
          <Aviso tono={ficha.enRevision ? "neutro" : "bien"} className="mt-7">
            Ficha cerrada{ficha.cerradaPor ? ` por ${ficha.cerradaPor}` : ""}
            {ficha.cerradaEn ? `, ${momentoCorto(ficha.cerradaEn)}` : ""}.{" "}
            {ficha.enRevision
              ? "El agente la está cruzando con la asistencia."
              : conAsistencia
                ? "Ya está cruzada con la asistencia que subió la constructora."
                : "El agente la cruza con la asistencia apenas la constructora la sube."}
          </Aviso>
          <Cifras
            className="mt-7"
            cifras={[
              { rotulo: "Vinieron", valor: resumen.personas },
              { rotulo: "Calzan", valor: resumen.calzan },
              { rotulo: "No calzan", valor: resumen.noCalzan },
              { rotulo: "Esperan el otro lado", valor: resumen.esperando },
            ]}
          />
          <div className="mt-7">
            <Personas personas={[...personas.filter((p) => p.estado !== "no_vino"), ...sinCargar]} />
          </div>
        </>
      ) : personas.length === 0 ? (
        <div className="mt-7">
          <Vacio>Todavía no tienes trabajadores cargados en este contrato marco.</Vacio>
        </div>
      ) : (
        <form action={cerrarFicha} className="mt-7 max-w-3xl">
          <input type="hidden" name="contratoMarcoId" value={marco.id} />
          <input type="hidden" name="fecha" value={fecha} />
          <ul className="border-y border-borde">
            {personas.map((persona) => (
              <li
                key={persona.asignacionId}
                className="grid items-center gap-x-6 gap-y-2 border-b border-borde py-3 last:border-b-0 @xl:grid-cols-2"
              >
                <label className="flex min-w-0 cursor-pointer items-start gap-3">
                  <input
                    type="checkbox"
                    name={`vino-${persona.asignacionId}`}
                    value="si"
                    disabled={!persona.rut}
                    className="mt-1 size-4 shrink-0 accent-primario"
                  />
                  <span className="min-w-0">
                    <span className="block font-medium">{persona.nombre}</span>
                    <span className="block text-13 text-texto-suave">
                      {persona.rut
                        ? rutConPuntos(persona.rut)
                        : "Sin RUT: carga su contrato para poder declararlo"}
                      {persona.ingreso === "aprobado" ? "" : ". Sin ingreso aprobado"}
                      {persona.enAsistencia ? `. Marcó entrada ${persona.entrada ?? "sin hora"}` : ""}
                    </span>
                  </span>
                </label>
                <label className="text-13 font-medium text-texto">
                  <span className="sr-only">Faena de {persona.nombre}</span>
                  <input
                    name={`faena-${persona.asignacionId}`}
                    defaultValue={faena}
                    placeholder="En qué trabajó"
                    maxLength={120}
                    disabled={!persona.rut}
                    className={campo.replace("mt-1.5 ", "")}
                  />
                </label>
              </li>
            ))}
          </ul>
          <div className="mt-7 flex flex-wrap items-center gap-x-4 gap-y-3">
            <button className={boton("principal")}>Cerrar la ficha</button>
            <p className="text-13 text-texto-suave">Una ficha cerrada no se vuelve a abrir.</p>
          </div>
        </form>
      )}
    </Marco>
  );
}
