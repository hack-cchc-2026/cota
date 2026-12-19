import { notFound } from "next/navigation";
import { ElegirDia } from "@/app/asistencia/Dia";
import { cruceEnFrase, Personas } from "@/app/asistencia/Personas";
import { boton, campo, campoEnLinea, cx } from "@/app/_ui/estilos";
import { conMayuscula, cuantos, momentoCorto, rutConPuntos } from "@/app/_ui/formato";
import { Marco } from "@/app/_ui/Marco";
import { Aviso, Encabezado, Vacio } from "@/app/_ui/Pagina";
import { diaPedido, fichaDelDia, mensajeDeFalla, type PersonaDelDia } from "@/lib/dia";
import { alcance } from "@/lib/permisos";
import { fechaEnChile, fechaLarga } from "@/lib/reglas";
import { exigirUsuario } from "@/lib/sesion";
import { cerrarFicha } from "./acciones";

const sinMargen = campo.replace("mt-1.5 ", "");

/** Una persona de la ficha abierta: la casilla de «vino» y en qué trabajó. */
function Fila({ persona, faena }: { persona: PersonaDelDia; faena: string }) {
  return (
    <li className="grid items-center gap-x-6 gap-y-2 border-b border-borde py-2.5 last:border-b-0 @xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <label className={cx("flex min-h-10 min-w-0 items-center gap-3", persona.rut ? "cursor-pointer" : "text-texto-suave")}>
        <input
          type="checkbox"
          name={`vino-${persona.asignacionId}`}
          value="si"
          disabled={!persona.rut}
          className="size-5 shrink-0 accent-primario"
        />
        <span className="min-w-0">
          <span className="block font-medium">{persona.nombre}</span>
          <span className="block text-13 text-texto-suave">
            {persona.rut ? rutConPuntos(persona.rut) : "Sin RUT: carga su contrato para poder declararlo"}
            {persona.enAsistencia ? `. Marcó entrada ${persona.entrada ?? "sin hora"}` : ""}
          </span>
        </span>
      </label>
      <input
        name={`faena-${persona.asignacionId}`}
        aria-label={`En qué trabajó ${persona.nombre}`}
        defaultValue={faena}
        placeholder="En qué trabajó"
        maxLength={120}
        disabled={!persona.rut}
        className={sinMargen}
      />
    </li>
  );
}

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
  const habilitados = personas.filter((p) => p.ingreso === "aprobado");
  const sinIngreso = personas.filter((p) => p.ingreso !== "aprobado");

  // Lo primero que se lee de una ficha cerrada: cómo quedó contra la asistencia.
  const cruce = ficha.enRevision
    ? { punto: "border-[1.5px] border-texto-tenue border-r-transparent", titulo: "El agente la está cruzando con la asistencia" }
    : !conAsistencia
      ? { punto: "border-[1.5px] border-texto-tenue", titulo: "Falta la asistencia de la constructora" }
      : resumen.noCalzan > 0
        ? { punto: "bg-ojo", titulo: `${cuantos(resumen.noCalzan, "persona no calza", "personas no calzan")} con la asistencia` }
        : { punto: "bg-bien", titulo: "Todo calza con la asistencia" };

  return (
    <Marco sesion={sesion}>
      <Encabezado
        titulo="Ficha del día"
        estado={`${conMayuscula(fechaLarga(fecha))} en ${marco.obra.nombre}. ${
          ficha.cerrada
            ? `Declaraste a ${cuantos(declarados, "persona", "personas")}.`
            : "Marca quién vino y en qué trabajó, y cierra la ficha antes de las 10:00."
        }`}
      >
        <ElegirDia fecha={fecha} hoy={fechaEnChile()}>
          {ficha.contratos.length > 1 && (
            <select name="contrato" aria-label="Contrato marco" defaultValue={marco.id} className={campoEnLinea}>
              {ficha.contratos.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.obra.nombre}
                  {c.faena ? `, ${c.faena}` : ""}
                </option>
              ))}
            </select>
          )}
        </ElegirDia>
      </Encabezado>

      {mensaje && (
        <Aviso tono="mal" className="mt-7">
          {mensaje}
        </Aviso>
      )}

      {ficha.cerrada ? (
        <>
          <section className="mt-8">
            <h2 className="flex items-baseline gap-2.5 text-22 font-medium">
              <span aria-hidden className={cx("size-2.5 shrink-0 -translate-y-0.5 rounded-full", cruce.punto)} />
              {cruce.titulo}
            </h2>
            <p className="mt-1.5 max-w-[72ch] text-texto-suave">
              Ficha cerrada{ficha.cerradaPor ? ` por ${ficha.cerradaPor}` : ""}
              {ficha.cerradaEn ? `, ${momentoCorto(ficha.cerradaEn)}` : ""}.{" "}
              {ficha.enRevision
                ? "El resultado aparece aquí cuando termine."
                : conAsistencia
                  ? `De las ${cuantos(resumen.personas, "persona", "personas")} que aparecen ese día, ${cruceEnFrase(resumen)}.`
                  : "El agente la cruza apenas la constructora suba la asistencia."}
            </p>
          </section>
          <div className="mt-7">
            <Personas personas={[...personas.filter((p) => p.estado !== "no_vino"), ...sinCargar]} />
          </div>
        </>
      ) : personas.length === 0 ? (
        <div className="mt-7">
          <Vacio>Todavía no tienes trabajadores cargados en este contrato marco.</Vacio>
        </div>
      ) : (
        <form action={cerrarFicha} className="@container mt-8 max-w-3xl">
          <input type="hidden" name="contratoMarcoId" value={marco.id} />
          <input type="hidden" name="fecha" value={fecha} />

          <h2 className="flex items-baseline gap-2.5 text-19 font-medium">
            Con ingreso aprobado
            <span className="text-15 font-normal text-texto-tenue tabular-nums">{habilitados.length}</span>
          </h2>
          {habilitados.length === 0 ? (
            <p className="mt-1 text-texto-suave">Todavía nadie de tu gente tiene el ingreso aprobado en esta obra.</p>
          ) : (
            <ul className="mt-2 border-y border-borde">
              {habilitados.map((persona) => (
                <Fila key={persona.asignacionId} persona={persona} faena={faena} />
              ))}
            </ul>
          )}

          {sinIngreso.length > 0 && (
            <details className="group mt-7">
              <summary className="flex min-h-10 cursor-pointer list-none items-center gap-2.5 text-19 font-medium [&::-webkit-details-marker]:hidden">
                Sin ingreso aprobado
                <span className="text-15 font-normal text-texto-tenue tabular-nums">{sinIngreso.length}</span>
                <span className="ml-auto text-15 font-normal text-primario group-open:hidden">Mostrar</span>
                <span className="ml-auto hidden text-15 font-normal text-primario group-open:inline">Ocultar</span>
              </summary>
              <p className="max-w-[72ch] text-15 text-texto-suave">
                Todavía no pueden entrar a la obra. Si alguno vino igual, decláralo: la ficha dice lo que pasó y el
                agente lo va a observar.
              </p>
              <ul className="mt-2 border-y border-borde">
                {sinIngreso.map((persona) => (
                  <Fila key={persona.asignacionId} persona={persona} faena={faena} />
                ))}
              </ul>
            </details>
          )}

          <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-3">
            <button className={boton("principal")}>Cerrar la ficha</button>
            <p className="text-13 text-texto-suave">Una ficha cerrada no se vuelve a abrir.</p>
          </div>
        </form>
      )}
    </Marco>
  );
}
