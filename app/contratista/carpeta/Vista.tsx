import { Check } from "lucide-react";
import Link from "next/link";
import { z } from "zod";
import { boton, campo, cx, enlace, rotulo } from "@/app/_ui/estilos";
import { conMayuscula, cuantos, fechaCorta, momentoCorto, rutConPuntos } from "@/app/_ui/formato";
import { Iniciales } from "@/app/_ui/Tarjeta";
import { Estado, Veredicto } from "@/app/_ui/Veredicto";
import { documentosPedidos } from "@/app/legajo/[id]/Subir";
import type { CarpetaVista } from "@/lib/carpetas";
import { criteriosDeLaObra } from "@/lib/correcciones";
import { db } from "@/lib/db";
import { codigoDePapel } from "@/lib/documentos";
import { alcance, type Quien } from "@/lib/permisos";
import { formatearRut, PAPELES_EXIGIDOS, PAPELES_SEGUN_EL_CASO } from "@/lib/reglas";
import { estaEnRevision } from "@/lib/revision";
import { ResultadoDeCarpeta } from "@/lib/tipos/carpeta";
import { TipoDocumento } from "@/prisma/generated/enums";
import { aceptarNuevo, confirmar, mover } from "./acciones";
import { BARRA, COLOR, TARJETA } from "./estilo";
import { Refrescar } from "./Refrescar";

type Archivo = CarpetaVista["documentos"][number];

// Lo que el agente escribe en cada archivo. Es su salida: se lee con tolerancia.
const Clasificacion = z.object({
  tipo: z.enum(TipoDocumento).catch("otro"),
  papel: z.string().nullable().catch(null),
  motivo: z.string().catch(""),
  trabajadorNuevo: z.object({ nombre: z.string().min(1), rut: z.string() }).nullable().catch(null),
  cita: z.object({ pagina: z.number(), texto: z.string() }).nullable().catch(null),
});

const TIPO: Record<TipoDocumento, string> = {
  contrato_marco: "Contrato marco",
  contrato_trabajo: "Contrato de trabajo",
  anexo: "Anexo de contrato",
  papel_legajo: "Papel de ingreso",
  asistencia: "Asistencia",
  planilla_pago: "Planilla de pago",
  planilla_cotizaciones: "Planilla de cotizaciones",
  otro: "Otro documento",
};

function nombreDePapel(papel: string) {
  const exigido = PAPELES_EXIGIDOS.find(({ nombre }) => codigoDePapel(nombre) === papel);
  const segunElCaso = PAPELES_SEGUN_EL_CASO.find(({ tipo }) => tipo === papel);
  // «Examen de altura física vigente» es lo que se exige; el papel en sí puede estar vencido.
  return exigido?.nombre ?? segunElCaso?.nombre.replace(/ vigente$/, "") ?? conMayuscula(papel.replaceAll("_", " "));
}

/** Lo que se sabe de un archivo: lo que ya quedó guardado en él o, si no, lo que propuso el agente. */
function leer(archivo: Archivo) {
  const propuesto = Clasificacion.safeParse(archivo.clasificacion).data;
  const tipo = archivo.tipo === "otro" ? (propuesto?.tipo ?? "otro") : archivo.tipo;
  const papel = archivo.papel ?? propuesto?.papel ?? null;
  return {
    leido: Boolean(archivo.leidoEn || propuesto),
    queEs: tipo === "papel_legajo" && papel ? nombreDePapel(papel) : TIPO[tipo],
    motivo: propuesto?.motivo ?? "",
    cita: propuesto?.cita ?? null,
    nuevo: archivo.asignacionId ? null : (propuesto?.trabajadorNuevo ?? null),
  };
}

const corto = (nombre: string) => nombre.split(" ").slice(0, 2).join(" ");

/** Mientras el agente ordena: la lista de archivos, con lo que ya leyó de cada uno. */
export function Leyendo({ carpeta }: { carpeta: CarpetaVista }) {
  const archivos = carpeta.documentos.map((archivo) => ({ archivo, ...leer(archivo) }));
  const listos = archivos.filter(({ leido }) => leido);
  const pendientes = archivos.filter(({ leido }) => !leido);
  const total = archivos.length;
  // Cinco minutos sin terminar es más de lo que tarda una carpeta: se dice, en vez de girar para siempre.
  const demora = Date.now() - carpeta.creadaEn.getTime() > 5 * 60_000;
  if (carpeta.fallo) {
    return (
      <section aria-labelledby="leyendo" className={cx(TARJETA, BARRA, "mt-6 px-5 py-5 before:bg-mal")}>
        <h2 id="leyendo" className="text-19 font-medium">
          No pude ordenar esta carpeta
        </h2>
        <p className="mt-1 max-w-[72ch] text-15 text-pretty">
          Lo que subiste quedó guardado, pero no terminé de leerlo y ya no lo intento de nuevo solo. <span className="text-texto-suave">Vuelve a subir la carpeta o carga a cada trabajador con el formulario.</span>
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/contratista/carpeta" className={boton("principal")}>
            Subir la carpeta de nuevo
          </Link>
          <Link href="/contratista/cargar" className={boton("secundario")}>
            Cargar con el formulario
          </Link>
        </div>
      </section>
    );
  }
  return (
    <section aria-labelledby="leyendo" className={cx(TARJETA, "mt-6 px-5 py-5")}>
      <Refrescar cada={3000} />
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 id="leyendo" className="text-19 font-medium">
          {total > 0 && pendientes.length === 0 ? "Ya ordené los archivos; reviso el legajo de cada persona" : "Estoy leyendo la carpeta"}
        </h2>
        <p className="text-15 text-texto-suave tabular-nums">
          {listos.length} de {cuantos(total, "archivo", "archivos")}
        </p>
      </div>
      <p className="mt-1 max-w-[72ch] text-15 text-texto-suave text-pretty">
        {demora
          ? "Esto está tardando más de lo normal. Puedes salir de esta pantalla: la carpeta queda guardada y la encuentras en «Cargar una carpeta»."
          : "Leo cada archivo, veo qué es y de quién. Puedes salir de esta pantalla: sigo trabajando y te aviso lo que encuentre."}
      </p>
      <div
        className="mt-3 h-1.5 overflow-hidden rounded-full bg-hundido"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={listos.length}
      >
        <div
          className="h-full rounded-full bg-primario transition-[width] duration-300 ease-out"
          style={{ width: `${total ? (listos.length / total) * 100 : 0}%` }}
        />
      </div>
      <ol className="mt-4 font-mono text-13">
        {pendientes.slice(0, 1).map(({ archivo }) => (
          <li key={archivo.id} className="flex items-center gap-2.5 border-b border-borde py-2">
            <span aria-hidden className="size-3 shrink-0 animate-spin rounded-full border-[1.5px] border-primario border-r-transparent" />
            <span>Leyendo {archivo.nombre}…</span>
          </li>
        ))}
        {listos.map(({ archivo, queEs, nuevo }) => {
          const dueno = archivo.asignacion?.trabajador.nombre ?? nuevo?.nombre;
          return (
            <li key={archivo.id} className="flex gap-2.5 border-b border-borde py-2 last:border-b-0">
              <Check aria-hidden size={14} strokeWidth={2.25} className={cx("mt-0.5 shrink-0", dueno ? "text-bien" : "text-ojo")} />
              <span className="min-w-0">
                <span className="text-texto-suave">{archivo.nombre}</span>{" "}
                <span className="font-sans text-15 text-texto">
                  {queEs}
                  {dueno ? ` de ${corto(dueno)}` : ", no sé de quién"}
                  {nuevo && ", que no está en tu lista"}
                </span>
              </span>
            </li>
          );
        })}
        {pendientes.slice(1).map(({ archivo }) => (
          <li key={archivo.id} className="border-b border-borde py-2 pl-[1.5rem] text-texto-tenue last:border-b-0">
            {archivo.nombre}
          </li>
        ))}
      </ol>
    </section>
  );
}

/** «Esto fue lo que entendí»: los archivos ya ordenados, por trabajador, y lo que quedó suelto. */
export async function Entendido({ carpeta, quien }: { carpeta: CarpetaVista; quien: Quien }) {
  const ver = alcance(quien);
  const [asignaciones, criterios] = await Promise.all([
    db.asignacion.findMany({
      where: { AND: [ver.asignaciones, { contratoMarcoId: carpeta.contratoMarcoId }] },
      orderBy: { creadaEn: "asc" },
      include: { trabajador: true, documentos: { where: { AND: [ver.documentos, { origen: "subido" }] } } },
    }),
    criteriosDeLaObra(ver),
  ]);
  // Lo que el agente resumió al ordenar. Si la persona movió archivos después, manda lo que está guardado.
  const resultado = ResultadoDeCarpeta.safeParse(carpeta.resultado).data;
  const vencidos = new Map(resultado?.trabajadores.flatMap(({ vencidos }) => vencidos.map(({ documentoId, hasta }) => [documentoId, hasta])));
  const archivos = carpeta.documentos.map((archivo) => ({ archivo, ...leer(archivo), vencio: vencidos.get(archivo.id) ?? null }));
  const personas = asignaciones
    .map((asignacion) => {
      const pedidos = documentosPedidos(asignacion.documentos, asignacion.id);
      const segunElAgente = resultado?.trabajadores.find(({ asignacionId }) => asignacionId === asignacion.id);
      const exigidos = ["contrato_trabajo", ...PAPELES_EXIGIDOS.map(({ nombre }) => codigoDePapel(nombre))];
      return {
        asignacion,
        suyos: archivos.filter(({ archivo }) => archivo.asignacionId === asignacion.id),
        enRevision: estaEnRevision(asignacion),
        resumen: segunElAgente?.resumen ?? null,
        // Lo exigido a todos se cuenta con lo que hay guardado; lo que depende del caso lo dice el agente.
        faltan: [
          !pedidos.hayContrato && "Contrato de trabajo",
          ...pedidos.papeles.filter(({ esta }) => !esta).map(({ nombre }) => nombre),
          ...(segunElAgente?.faltan ?? []).filter((codigo) => !exigidos.includes(codigo)).map(nombreDePapel),
        ].filter((falta): falta is string => Boolean(falta)),
      };
    })
    .filter(({ suyos }) => suyos.length > 0);
  const sueltos = archivos.filter(({ archivo }) => !archivo.asignacionId);
  const nuevos = [...new Set(sueltos.flatMap(({ nuevo }) => (nuevo ? [formatearRut(nuevo.rut) ?? nuevo.rut] : [])))].map((rut) => {
    const suyos = sueltos.filter(({ nuevo }) => nuevo && (formatearRut(nuevo.rut) ?? nuevo.rut) === rut);
    return { rut, nombre: suyos[0]!.nuevo!.nombre, suyos };
  });
  const sinDueno = sueltos
    .filter(({ nuevo }) => !nuevo)
    .map((suelto) => ({
      ...suelto,
      motivo: suelto.motivo || (resultado?.sinAsignar.find(({ documentoId }) => documentoId === suelto.archivo.id)?.motivo ?? ""),
    }));
  // Los criterios que salieron de corregir esta carpeta: el motivo empieza con el nombre del archivo.
  const guardados = criterios.vigentes.filter(
    ({ regla, motivo, creadaEn }) =>
      regla === "carpeta" && creadaEn >= carpeta.creadaEn && archivos.some(({ archivo }) => motivo.startsWith(`«${archivo.nombre}»`)),
  );
  const con = (estado: "apto" | "observado" | "no_apto") =>
    personas.filter(({ asignacion, enRevision }) => !enRevision && asignacion.veredicto === estado).length;
  const revisando = personas.filter(({ enRevision }) => enRevision).length;
  const cuenta = [
    con("apto") > 0 && cuantos(con("apto"), "queda apta", "quedan aptas"),
    con("observado") > 0 && cuantos(con("observado"), "observada", "observadas"),
    con("no_apto") > 0 && cuantos(con("no_apto"), "no apta", "no aptas"),
    revisando > 0 && `${revisando === 1 ? "a 1 le" : `a ${revisando} les`} estoy revisando el legajo`,
  ].filter(Boolean);

  const cambiar = (archivo: Archivo, rotuloDelBoton: string) => (
    <form
      action={mover.bind(null, carpeta.id, archivo.id)}
      className="mb-3 grid gap-x-3 gap-y-2 rounded-fila bg-hundido p-3 @xl:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_auto] @xl:items-end"
    >
      <label className={rotulo}>
        Es de
        <select name="asignacionId" defaultValue="" className={campo}>
          {asignaciones
            .filter(({ id }) => id !== archivo.asignacionId)
            .map(({ id, trabajador }) => (
              <option key={id} value={id}>
                {trabajador.nombre}
              </option>
            ))}
          {archivo.asignacionId && <option value="">Nadie de esta obra</option>}
        </select>
      </label>
      <label className={rotulo}>
        Por qué
        <input name="motivo" required minLength={10} maxLength={500} placeholder="En una frase" className={campo} />
      </label>
      <button type="submit" className={cx(boton("principal"), "h-11")}>
        {rotuloDelBoton}
      </button>
      <p className="text-13 text-texto-suave @xl:col-span-3">
        Tu motivo queda como criterio de esta obra: lo tomo en cuenta la próxima vez que llegue un archivo parecido.
      </p>
    </form>
  );

  const fila = ({ archivo, queEs, motivo, cita, vencio }: (typeof archivos)[number]) => (
    <li key={archivo.id} className="border-b border-borde last:border-b-0">
      <details className="group">
        <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-1 py-2.5 [&::-webkit-details-marker]:hidden">
          <span aria-hidden className={cx("size-2 shrink-0 rounded-full", vencio ? "bg-mal" : "bg-bien")} />
          <span className="min-w-0 flex-1 basis-52">
            <span className="block text-15">{queEs}</span>
            <span className="block text-13 text-texto-suave">
              {vencio && <span className="font-medium text-texto">Venció el {fechaCorta(new Date(vencio))}. </span>}
              <span className="font-mono">{archivo.nombre}</span>
            </span>
          </span>
          <Link href={`/documentos/${archivo.id}`} target="_blank" className="text-13 text-texto-suave hover:text-texto">
            Abrir
          </Link>
          <span className="text-13 text-texto-suave underline decoration-borde-fuerte underline-offset-3 group-open:hidden">No es suyo</span>
          <span className="hidden text-13 text-texto-suave group-open:inline">Cerrar</span>
        </summary>
        {motivo && (
          <p className="mb-2 text-13 text-texto-suave text-pretty">
            Por qué lo puse aquí: {motivo}
            {cita && ` Lo leí en la página ${cita.pagina}: «${cita.texto}».`}
          </p>
        )}
        {cambiar(archivo, "Guardar cambio")}
      </details>
    </li>
  );

  return (
    <div className="mt-6">
      {revisando > 0 && <Refrescar cada={5000} />}
      <section aria-labelledby="entendi" className={cx(TARJETA, BARRA, "px-5 py-4 before:bg-primario")}>
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
          <div className="min-w-0 flex-1 basis-80">
            <h2 id="entendi" className="text-19 font-medium">
              Esto fue lo que entendí
            </h2>
            <p className="mt-1 max-w-[72ch] text-16 text-pretty">
              {resultado?.resumen && guardados.length === 0 ? (
                resultado.resumen
              ) : (
                <>
              Leí {cuantos(archivos.length, "archivo", "archivos")}.
              {personas.length > 0 &&
                ` Encontré papeles de ${cuantos(personas.length, "persona", "personas")} de tu lista${cuenta.length > 0 ? `: ${cuenta.join(", ")}` : ""}.`}
              {nuevos.length > 0 && ` ${cuantos(nuevos.length, "persona no estaba", "personas no estaban")} en tu lista.`}
              {sinDueno.length > 0 &&
                ` De ${cuantos(sinDueno.length, "archivo", "archivos")} no supe de quién ${sinDueno.length === 1 ? "es" : "son"}.`}
                </>
              )}
            </p>
            <p className="mt-1 text-13 text-texto-suave">
              Si asigné mal un archivo, cámbialo ahí mismo. El ingreso de cada persona lo aprueba la constructora.
            </p>
          </div>
          {carpeta.estado === "ordenada" ? (
            <form action={confirmar.bind(null, carpeta.id)}>
              <button type="submit" className={boton("principal")}>
                Está bien ordenada
              </button>
            </form>
          ) : (
            <p className="flex items-center gap-2 text-15 text-texto-suave">
              <Check aria-hidden size={16} className="text-bien" />
              La diste por buena{carpeta.confirmadaEn ? ` el ${momentoCorto(carpeta.confirmadaEn)}` : ""}
            </p>
          )}
        </div>
      </section>

      {guardados.length > 0 && (
        <div role="status" className="mt-3 flex gap-3 rounded-bloque bg-bien-suave px-4 py-3 text-15">
          <span aria-hidden className="mt-[0.5em] size-2 shrink-0 rounded-full bg-bien" />
          <div className="max-w-[80ch]">
            <p>
              {guardados.length === 1
                ? "Guardé tu cambio como criterio de esta obra:"
                : `Guardé tus ${guardados.length} cambios como criterios de esta obra:`}
            </p>
            <ul className="mt-1 text-texto-suave">
              {guardados.map(({ id, motivo }) => (
                <li key={id}>{motivo}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      <div className="mt-4 grid items-start gap-4 @4xl:grid-cols-2">
        {personas.map(({ asignacion, suyos, enRevision, resumen, faltan }) => {
          // El contrato puede calzar y aun así faltar un papel o haber uno vencido: eso no es estar listo para entrar.
          const pendiente = !enRevision && asignacion.veredicto === "apto" && (faltan.length > 0 || suyos.some(({ vencio }) => vencio));
          return (
          <article
            key={asignacion.id}
            className={cx(
              TARJETA,
              BARRA,
              enRevision || !asignacion.veredicto ? "before:bg-borde-fuerte" : pendiente ? COLOR.observado : COLOR[asignacion.veredicto],
              "@container px-5 py-4",
            )}
          >
            <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
              <div className="flex min-w-0 items-center gap-3">
                <Iniciales nombre={asignacion.trabajador.nombre} />
                <div className="min-w-0">
                  <h3 className="font-medium text-pretty">
                    <Link href={`/legajo/${asignacion.id}`} className="hover:underline">
                      {asignacion.trabajador.nombre}
                    </Link>
                  </h3>
                  <p className="text-13 text-texto-suave tabular-nums">{rutConPuntos(asignacion.trabajador.rut)}</p>
                </div>
              </div>
              {pendiente ? (
                <Estado punto="bg-ojo" className="text-15">
                  Apto, con algo pendiente
                </Estado>
              ) : (
                <Veredicto estado={asignacion.veredicto} enRevision={enRevision} className="text-15" />
              )}
            </div>
            <p className="mt-3 text-15 text-pretty">
              {enRevision
                ? "Estoy revisando su legajo con estos archivos: en unos minutos digo si puede entrar o qué le falta."
                : (resumen ?? asignacion.veredictoRazon ?? "Todavía no reviso su legajo.")}
            </p>
            <ul className="mt-3 border-t border-borde">
              {suyos.map(fila)}
              {faltan.map((falta) => (
                  <li key={falta} className="flex items-center gap-3 border-b border-borde py-2.5 last:border-b-0 last:pb-0">
                    <span aria-hidden className="size-2 shrink-0 rounded-full border-[1.5px] border-ojo" />
                    <span className="text-15">
                      <span className="font-medium">Falta:</span> {falta}
                    </span>
                  </li>
                ))}
            </ul>
          </article>
          );
        })}
      </div>

      {nuevos.length > 0 && (
        <>
          <h2 className="mt-8 text-16 font-medium">No estaban en tu lista</h2>
          <p className="text-15 text-texto-suave">
            Encontré sus papeles en la carpeta. Si trabajan contigo en esta obra, agrégalos: yo no creo trabajadores.
          </p>
          <div className="mt-3 grid items-start gap-4 @4xl:grid-cols-2">
            {nuevos.map(({ rut, nombre, suyos }) => (
              <article key={rut} className={cx(TARJETA, BARRA, "px-5 py-4 before:bg-borde-fuerte")}>
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                  <div className="flex min-w-0 items-center gap-3">
                    <Iniciales nombre={nombre} />
                    <div className="min-w-0">
                      <h3 className="font-medium text-pretty">{nombre}</h3>
                      <p className="text-13 text-texto-suave tabular-nums">{rutConPuntos(rut)}</p>
                    </div>
                  </div>
                  <form action={aceptarNuevo.bind(null, carpeta.id, rut)}>
                    <button type="submit" className={boton("principal", "chico")}>
                      Agregar a mi gente
                    </button>
                  </form>
                </div>
                <ul className="mt-3 border-t border-borde">
                  {suyos.map(({ archivo, queEs }) => (
                    <li key={archivo.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-borde py-2.5 last:border-b-0 last:pb-0">
                      <span aria-hidden className="size-2 shrink-0 rounded-full bg-borde-fuerte" />
                      <span className="min-w-0 flex-1 basis-52">
                        <span className="block text-15">{queEs}</span>
                        <span className="block font-mono text-13 text-texto-suave">{archivo.nombre}</span>
                      </span>
                      <Link href={`/documentos/${archivo.id}`} target="_blank" className="text-13 text-texto-suave hover:text-texto">
                        Abrir
                      </Link>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </>
      )}

      {sinDueno.length > 0 && (
        <section aria-labelledby="sin-dueno" className={cx(TARJETA, "@container mt-8 px-5 pt-4 pb-1")}>
          <h2 id="sin-dueno" className="text-16 font-medium">
            No supe de quién {sinDueno.length === 1 ? "es" : "son"}{" "}
            <span className="text-13 font-normal text-texto-tenue tabular-nums">{sinDueno.length}</span>
          </h2>
          <p className="text-15 text-texto-suave">Dime de quién es cada uno. Si no es de nadie de esta obra, déjalo como está.</p>
          <ul className="mt-2 border-t border-borde">
            {sinDueno.map(({ archivo, queEs, motivo }) => (
              <li key={archivo.id} className="border-b border-borde last:border-b-0">
                <details className="group">
                  <summary className="flex cursor-pointer list-none flex-wrap items-start gap-x-3 gap-y-1 py-3 [&::-webkit-details-marker]:hidden">
                    <span aria-hidden className="mt-[0.5em] size-2 shrink-0 rounded-full bg-ojo" />
                    <span className="min-w-0 flex-1 basis-64">
                      <span className="block font-mono text-13 text-texto-suave">{archivo.nombre}</span>
                      <span className="block text-15 text-pretty">{motivo || `${queEs}. No trae un nombre que calce con tu gente.`}</span>
                    </span>
                    <Link href={`/documentos/${archivo.id}`} target="_blank" className="text-13 text-texto-suave hover:text-texto">
                      Abrir
                    </Link>
                    <span className={cx(enlace, "text-13 group-open:hidden")}>Decir de quién es</span>
                    <span className="hidden text-13 text-texto-suave group-open:inline">Cerrar</span>
                  </summary>
                  {cambiar(archivo, "Asignar")}
                </details>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
