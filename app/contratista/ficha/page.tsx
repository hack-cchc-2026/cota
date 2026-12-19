import { Clock } from "lucide-react";
import { notFound } from "next/navigation";
import { ElegirDia } from "@/app/asistencia/Dia";
import { cruceEnFrase, Personas } from "@/app/asistencia/Personas";
import { boton, campo, campoEnLinea, cx, rotulo } from "@/app/_ui/estilos";
import { conMayuscula, cuantos, fechaCorta, momentoCorto, rutConPuntos } from "@/app/_ui/formato";
import { Marco } from "@/app/_ui/Marco";
import { Aviso, Encabezado, Vacio } from "@/app/_ui/Pagina";
import { Tarjeta } from "@/app/_ui/Tarjeta";
import { justificadas } from "@/lib/ausencias";
import { diaPedido, fichaDelDia, mensajeDeFalla, type PersonaDelDia } from "@/lib/dia";
import { alcance } from "@/lib/permisos";
import { cubre, fechaEnChile, fechaLarga, horaEnChile } from "@/lib/reglas";
import { exigirUsuario } from "@/lib/sesion";
import { cerrarFicha, corregirFicha } from "./acciones";
import { Declarar, Marcar, type ParaMarcar } from "./Marcar";

const TARJETA = "rounded-bloque border border-borde bg-superficie";
const HORA_DE_CIERRE = 10;

// Lo que pasa con la ficha después de cerrarla.
const PASOS = [
  ["Cierras la ficha", "Declaras quién vino. Se hace el mismo día, antes de las 10:00."],
  ["La constructora sube la asistencia", "El libro de la obra o el archivo del control de acceso."],
  ["El agente las cruza", "Te avisa de quien marcó entrada sin estar en tu ficha, o al revés."],
] as const;

/** A quien tiene ese día justificado se le puede declarar igual, si vino, pero no entra en «Marcar a todos». */
const paraMarcar = (personas: PersonaDelDia[], ausentes: ReadonlyMap<string, string>): ParaMarcar[] =>
  personas.map((persona) => ({
    id: persona.asignacionId ?? "",
    nombre: persona.nombre,
    detalle: persona.rut ? rutConPuntos(persona.rut) : "Falta cargar su contrato para poder declararlo",
    bloqueado: !persona.rut,
    ausencia: ausentes.get(persona.asignacionId ?? "") ?? null,
  }));

export default async function FichaDelDia({ searchParams }: PageProps<"/contratista/ficha">) {
  const sesion = await exigirUsuario("contratista");
  const { contrato, fecha: pedida, falla } = await searchParams;
  const fecha = diaPedido(pedida);
  const contratoMarcoId = typeof contrato === "string" && contrato ? contrato : undefined;
  const ver = alcance(sesion.quien);
  const ficha = await fichaDelDia(ver, fecha, contratoMarcoId);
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
  const ausentes = new Map(
    (await justificadas({ AND: [ver.documentos, { asignacion: { contratoMarcoId: marco.id } }] }))
      .filter((a) => cubre(a, fecha))
      .map((a) => [a.asignacionId, `Ausencia justificada hasta el ${fechaLarga(a.hasta)}`]),
  );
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
    ? { marca: "", punto: "border-[1.5px] border-texto-tenue border-r-transparent", titulo: "El agente la está cruzando con la asistencia" }
    : !conAsistencia
      ? { marca: "", punto: "border-[1.5px] border-texto-tenue", titulo: "Falta la asistencia de la constructora" }
      : resumen.noCalzan > 0
        ? { marca: "before:bg-ojo", punto: "bg-ojo", titulo: `${cuantos(resumen.noCalzan, "persona no calza", "personas no calzan")} con la asistencia` }
        : { marca: "before:bg-bien", punto: "bg-bien", titulo: "Todo calza con la asistencia" };

  // El plazo es lo que apremia: hoy, cuánto falta para las 10:00 o hace cuánto pasó.
  const [hora, minuto] = horaEnChile(new Date()).split(":").map(Number);
  const faltan = HORA_DE_CIERRE * 60 - ((hora ?? 0) * 60 + (minuto ?? 0));
  const plazo = ficha.cerrada
    ? null
    : !ficha.esHoy
      ? { marca: "before:bg-mal", titulo: "Fuera de plazo", detalle: "La ficha se cierra el mismo día antes de las 10:00. Puedes cerrarla igual: queda registrado que fue después." }
      : faltan <= 0
        ? { marca: "before:bg-mal", titulo: "Pasó el plazo de las 10:00", detalle: "Ciérrala ahora. Sin la ficha, el agente no puede cruzar a tu gente con la asistencia." }
        : {
            marca: faltan <= 60 ? "before:bg-mal" : "before:bg-ojo",
            titulo: `Se cierra antes de las 10:00: ${faltan >= 60 ? `quedan ${Math.floor(faltan / 60)} h ${faltan % 60} min` : `quedan ${faltan} min`}`,
            detalle: "Con la ficha cerrada, el agente cruza a tu gente con la asistencia de la constructora.",
          };

  return (
    <Marco sesion={sesion} lienzo>
      <Encabezado titulo="Ficha del día" estado={`${conMayuscula(fechaLarga(fecha))} en ${marco.obra.nombre}. ${queHacer}`}>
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
        <Aviso tono="mal" className="mt-6">
          {mensaje}
        </Aviso>
      )}

      {ficha.cerrada ? (
        <div className="mt-6 grid gap-4">
          <section className={cx(TARJETA, "relative overflow-hidden px-5 py-4 before:absolute before:inset-y-0 before:left-0 before:w-[3px]", cruce.marca)}>
            <h2 className="flex items-baseline gap-2.5 text-19 font-medium">
              <span aria-hidden className={cx("size-2.5 shrink-0 -translate-y-0.5 rounded-full", cruce.punto)} />
              {cruce.titulo}
            </h2>
            <p className="mt-1 max-w-[72ch] text-texto-suave">
              Ficha cerrada{ficha.cerradaPor ? ` por ${ficha.cerradaPor}` : ""}
              {ficha.cerradaEn ? `, ${momentoCorto(ficha.cerradaEn)}` : ""}.{" "}
              {ficha.enRevision
                ? "El resultado aparece aquí cuando termine."
                : conAsistencia
                  ? `De las ${cuantos(resumen.personas, "persona", "personas")} que aparecen ese día, ${cruceEnFrase(resumen)}.`
                  : "El agente la cruza apenas la constructora suba la asistencia."}
            </p>
            {ficha.corregidaEn && (
              <p className="mt-2 max-w-[72ch] text-15 text-texto-suave">
                Corregida {momentoCorto(ficha.corregidaEn)}: {ficha.motivoCorreccion}
              </p>
            )}
          </section>

          <Tarjeta id="cruce" titulo="Persona por persona" detalle="Lo que declaraste, lo que marcó la asistencia y cómo quedó el cruce.">
            <Personas personas={[...personas.filter((p) => p.estado !== "no_vino"), ...sinCargar]} />
          </Tarjeta>

          <details className={cx(TARJETA, "group")}>
            <summary className="flex min-h-14 cursor-pointer list-none items-center gap-2.5 px-5 text-16 font-medium [&::-webkit-details-marker]:hidden">
              Corregir esta ficha
              <span className="ml-auto text-15 font-normal text-primario group-open:hidden">Abrir</span>
              <span className="ml-auto hidden text-15 font-normal text-primario group-open:inline">Cerrar</span>
            </summary>
            <div className="px-5 pb-5">
              <p className="max-w-[72ch] text-15 text-texto-suave">
                Una ficha cerrada no se vuelve a abrir, pero se puede corregir: deja marcados a quienes de verdad vinieron y
                escribe por qué. Se anota quién la hizo, cuándo y por qué, y el agente vuelve a cruzar el día.
              </p>
              <form action={corregirFicha} className="@container mt-4 space-y-5">
                <input type="hidden" name="contratoMarcoId" value={marco.id} />
                <input type="hidden" name="fecha" value={fecha} />
                <Marcar
                  personas={paraMarcar(personas, ausentes)}
                  yaMarcados={personas.flatMap((p) => (p.enFicha && p.asignacionId ? [p.asignacionId] : []))}
                />
                <label className={rotulo}>
                  Por qué la corriges
                  <textarea name="motivo" required minLength={15} rows={2} className={campo} />
                </label>
                <button className={boton("secundario")}>Guardar la corrección</button>
              </form>
            </div>
          </details>
        </div>
      ) : !ficha.enPlazo ? (
        <div className={cx(TARJETA, "mt-6 p-2")}>
          <Vacio>
            La faena del contrato marco va del {fechaCorta(marco.fechaInicio)} al {fechaCorta(marco.fechaTermino)}. Para un día
            fuera de ese plazo no corresponde una ficha.
          </Vacio>
        </div>
      ) : personas.length === 0 ? (
        <div className={cx(TARJETA, "mt-6 p-2")}>
          <Vacio>Todavía no tienes trabajadores cargados en este contrato marco.</Vacio>
        </div>
      ) : (
        <div className="mt-6 grid items-start gap-4 @5xl:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)]">
          <form id="ficha" action={cerrarFicha} className="grid min-w-0 gap-4">
            <input type="hidden" name="contratoMarcoId" value={marco.id} />
            <input type="hidden" name="fecha" value={fecha} />

            {plazo && ficha.seTrabaja && (
              <section className={cx(TARJETA, "relative overflow-hidden px-5 py-4 before:absolute before:inset-y-0 before:left-0 before:w-[3px]", plazo.marca)}>
                <h2 className="flex items-center gap-2.5 text-19 font-medium">
                  <Clock aria-hidden size={20} strokeWidth={1.75} className="shrink-0 text-texto-tenue" />
                  {plazo.titulo}
                </h2>
                <p className="mt-1 max-w-[72ch] text-texto-suave">{plazo.detalle}</p>
              </section>
            )}
            {confirmarSinNadie && (
              <Aviso tono="ojo">
                <p>
                  No marcaste a nadie. Si ese día no vino nadie de tu gente, puedes cerrar la ficha así. Una ficha cerrada no se
                  vuelve a abrir.
                </p>
                <button name="sinNadie" value="si" className={cx(boton("secundario"), "mt-3")}>
                  Cerrar la ficha sin nadie
                </button>
              </Aviso>
            )}
            {!ficha.seTrabaja && (
              <Aviso tono="neutro">
                Según el contrato marco, la obra no abre ese día. Declara una ficha solo si hubo trabajo autorizado por el
                administrador de obra.
              </Aviso>
            )}

            <Tarjeta
              id="faena"
              titulo="En qué trabajaron"
              detalle="El agente revisa que calce con el contrato de cada uno. Cámbialo solo si ese día trabajaron en algo distinto de la faena del contrato."
            >
              <label className={cx(rotulo, "max-w-md pb-3")}>
                Faena del día
                <input name="faenaDelDia" defaultValue={marco.faena ? conMayuscula(marco.faena) : ""} maxLength={80} className={campo} />
              </label>
            </Tarjeta>

            <Declarar
              formulario="ficha"
              dia={fechaLarga(fecha)}
              habilitados={paraMarcar(habilitados, ausentes)}
              sinIngreso={paraMarcar(sinIngreso, ausentes)}
              esHoy={ficha.esHoy}
            />
          </form>

          <Tarjeta id="despues" titulo="Qué pasa con la ficha">
            <ol className="pb-2">
              {PASOS.map(([paso, detalle], indice) => (
                <li key={paso} className="flex gap-3 border-b border-borde py-3 last:border-b-0">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-hundido text-13 font-medium tabular-nums">
                    {indice + 1}
                  </span>
                  <span className="min-w-0">
                    <span className="block font-medium">{paso}</span>
                    <span className="block text-15 text-texto-suave">{detalle}</span>
                  </span>
                </li>
              ))}
            </ol>
          </Tarjeta>
        </div>
      )}
    </Marco>
  );
}
