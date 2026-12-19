import { notFound } from "next/navigation";
import { ElegirDia } from "@/app/asistencia/Dia";
import { cruceEnFrase, Personas } from "@/app/asistencia/Personas";
import { boton, campo, campoEnLinea, cx, rotulo } from "@/app/_ui/estilos";
import { conMayuscula, cuantos, fechaCorta, momentoCorto, rutConPuntos } from "@/app/_ui/formato";
import { Marco } from "@/app/_ui/Marco";
import { Aviso, Encabezado, Vacio } from "@/app/_ui/Pagina";
import { diaPedido, fichaDelDia, mensajeDeFalla, type PersonaDelDia } from "@/lib/dia";
import { alcance } from "@/lib/permisos";
import { fechaEnChile, fechaLarga } from "@/lib/reglas";
import { exigirUsuario } from "@/lib/sesion";
import { cerrarFicha, corregirFicha } from "./acciones";
import { Marcar, type ParaMarcar } from "./Marcar";

const paraMarcar = (personas: PersonaDelDia[]): ParaMarcar[] =>
  personas.map((persona) => ({
    id: persona.asignacionId ?? "",
    nombre: persona.nombre,
    detalle: persona.rut ? rutConPuntos(persona.rut) : "Falta cargar su contrato para poder declararlo",
    bloqueado: !persona.rut,
  }));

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
  // Cerrar sin nadie no es un error: se pregunta antes, con su propio botón.
  const confirmarSinNadie = falla === "sin_nadie" && !ficha.cerrada;
  const mensaje = confirmarSinNadie ? null : mensajeDeFalla(falla);
  const queHacer = ficha.cerrada
    ? `Declaraste a ${cuantos(personas.filter((p) => p.enFicha).length, "persona", "personas")}.`
    : !ficha.enPlazo
      ? "Ese día está fuera del plazo del contrato marco."
      : !ficha.seTrabaja
        ? "Según el contrato marco, la obra no abre ese día."
        : ficha.esHoy
          ? "Toca a quienes vinieron hoy y cierra la ficha antes de las 10:00."
          : "Toca a quienes vinieron ese día. La ficha se cierra el mismo día antes de las 10:00: esta queda fuera de plazo.";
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
        estado={`${conMayuscula(fechaLarga(fecha))} en ${marco.obra.nombre}. ${queHacer}`}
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
          {ficha.corregidaEn && (
            <p className="mt-5 max-w-[72ch] text-15 text-texto-suave">
              Corregida {momentoCorto(ficha.corregidaEn)}: {ficha.motivoCorreccion}
            </p>
          )}
          <details className="mt-8 max-w-3xl border-t border-borde pt-5">
            <summary className="cursor-pointer text-16 font-medium">Corregir esta ficha</summary>
            <p className="mt-2 max-w-[72ch] text-15 text-texto-suave">
              Una ficha cerrada no se vuelve a abrir, pero se puede corregir: deja marcados a quienes de verdad vinieron
              y escribe por qué. La corrección queda registrada y el agente vuelve a cruzar el día.
            </p>
            <form action={corregirFicha} className="@container mt-4 space-y-5">
              <input type="hidden" name="contratoMarcoId" value={marco.id} />
              <input type="hidden" name="fecha" value={fecha} />
              <Marcar
                personas={paraMarcar(personas)}
                yaMarcados={personas.flatMap((p) => (p.enFicha && p.asignacionId ? [p.asignacionId] : []))}
              />
              <label className={rotulo}>
                Por qué la corriges
                <textarea name="motivo" required minLength={15} rows={2} className={campo} />
              </label>
              <button className={boton("secundario")}>Guardar la corrección</button>
            </form>
          </details>
        </>
      ) : !ficha.enPlazo ? (
        <div className="mt-7">
          <Vacio>
            La faena del contrato marco va del {fechaCorta(marco.fechaInicio)} al {fechaCorta(marco.fechaTermino)}. Para
            un día fuera de ese plazo no corresponde una ficha.
          </Vacio>
        </div>
      ) : personas.length === 0 ? (
        <div className="mt-7">
          <Vacio>Todavía no tienes trabajadores cargados en este contrato marco.</Vacio>
        </div>
      ) : (
        <form action={cerrarFicha} className="@container mt-8 max-w-3xl">
          <input type="hidden" name="contratoMarcoId" value={marco.id} />
          <input type="hidden" name="fecha" value={fecha} />

          {confirmarSinNadie && (
            <Aviso tono="ojo" className="mb-7">
              <p>
                No marcaste a nadie. Si ese día no vino nadie de tu gente, puedes cerrar la ficha así. Una ficha
                cerrada no se vuelve a abrir.
              </p>
              <button name="sinNadie" value="si" className={cx(boton("secundario"), "mt-3")}>
                Cerrar la ficha sin nadie
              </button>
            </Aviso>
          )}
          {!ficha.seTrabaja && (
            <Aviso tono="neutro" className="mb-7">
              Declara una ficha solo si ese día hubo trabajo autorizado por el administrador de obra.
            </Aviso>
          )}

          <h2 className="flex items-baseline gap-2.5 text-19 font-medium">
            {ficha.esHoy ? "Pueden entrar hoy" : "Con ingreso aprobado"}
            <span className="text-15 font-normal text-texto-tenue tabular-nums">{habilitados.length}</span>
          </h2>
          {habilitados.length === 0 ? (
            <p className="mt-1 text-texto-suave">Todavía nadie de tu gente tiene el ingreso aprobado en esta obra.</p>
          ) : (
            <div className="mt-3">
              <Marcar personas={paraMarcar(habilitados)} />
            </div>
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
                Todavía no pueden entrar a la obra. Si alguno vino igual, decláralo: la ficha dice lo que pasó. El
                agente lo observa cuando la cruza con la asistencia de la constructora.
              </p>
              <div className="mt-3">
                <Marcar personas={paraMarcar(sinIngreso)} />
              </div>
            </details>
          )}

          <label className={cx(rotulo, "mt-8 max-w-md")}>
            En qué trabajaron
            <input name="faenaDelDia" defaultValue={marco.faena ? conMayuscula(marco.faena) : ""} maxLength={80} className={campo} />
            <span className="mt-1.5 block font-normal text-texto-suave">
              Si ese día trabajaron en algo distinto de la faena del contrato, escríbelo. El agente revisa que calce con
              el contrato de cada uno.
            </span>
          </label>

          <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-3">
            <button className={boton("principal")}>Cerrar la ficha</button>
            <p className="text-13 text-texto-suave">Una ficha cerrada no se vuelve a abrir.</p>
          </div>
        </form>
      )}
    </Marco>
  );
}
