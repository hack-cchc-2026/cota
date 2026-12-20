import { Check, ChevronDown } from "lucide-react";
import Link from "next/link";
import { z } from "zod";
import { agrupar, GRUPOS, resumenDeCarpeta, type Grupo } from "@/app/_ui/carpetaEnVivo";
import { boton, campo, cx, enlace, rotulo } from "@/app/_ui/estilos";
import { conMayuscula, cuantos, fechaCorta, juntar, momentoCorto, nombreDeRegla, resumirFalta, rutConPuntos } from "@/app/_ui/formato";
import { datoLeido, urgenciaDe, type Urgencia } from "@/app/_ui/urgencia";
import { Estado, Veredicto } from "@/app/_ui/Veredicto";
import { documentosPedidos } from "@/app/legajo/[id]/Subir";
import type { CarpetaVista } from "@/lib/carpetas";
import { criteriosDeLaObra } from "@/lib/correcciones";
import { db } from "@/lib/db";
import { codigoDePapel } from "@/lib/documentos";
import { alcance, type Quien } from "@/lib/permisos";
import { formatearRut, normalizar, PAPELES_EXIGIDOS, PAPELES_SEGUN_EL_CASO } from "@/lib/reglas";
import { esFecha, fechaEnChile, fechaLarga } from "@/lib/reglas/fechas";
import { estaEnRevision } from "@/lib/revision";
import { ResultadoDeCarpeta } from "@/lib/tipos/carpeta";
import { TipoDocumento } from "@/prisma/generated/enums";
import { aceptarNuevo, confirmar, mover } from "./acciones";
import { agregarATodos } from "./agregarATodos";
import { BARRA, TARJETA } from "./estilo";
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
const claveDe = (rut: string) => formatearRut(rut) ?? rut;
const esRut = (clave: string) => formatearRut(clave) !== null;
const LLEGA = "motion-safe:animate-llega";
const GIRA = "size-3 shrink-0 animate-spin rounded-full border-[1.5px] border-primario border-r-transparent";

/** Los documentos que cita un hallazgo: con eso se marca en la tarjeta cuál archivo tiene el problema. */
function citados(evidencias: unknown): string[] {
  if (!Array.isArray(evidencias)) return [];
  return evidencias.flatMap((evidencia) =>
    evidencia && typeof evidencia === "object" && "documentoId" in evidencia && typeof evidencia.documentoId === "string"
      ? [evidencia.documentoId]
      : [],
  );
}

/** A quiénes revisa un evento: su lista de documentos trae la asignación de cada uno. */
function asignacionesDelEvento(datos: unknown): string[] {
  if (!datos || typeof datos !== "object" || !("documentos" in datos) || !Array.isArray(datos.documentos)) return [];
  return (datos.documentos as unknown[]).flatMap((documento) =>
    documento && typeof documento === "object" && "asignacionId" in documento && typeof documento.asignacionId === "string"
      ? [documento.asignacionId]
      : [],
  );
}

function NoPude() {
  return (
    <section aria-labelledby="leyendo" className={cx(TARJETA, BARRA, "mt-6 px-5 py-5 before:bg-mal")}>
      <h2 id="leyendo" className="text-19 font-medium">
        No pude ordenar esta carpeta
      </h2>
      <p className="mt-1 max-w-[72ch] text-15 text-pretty">
        Lo que subiste quedó guardado, pero no terminé de leerlo y ya no lo intento de nuevo solo.{" "}
        <span className="text-texto-suave">Vuelve a subir la carpeta o carga a cada trabajador con el formulario.</span>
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

/**
 * La carpeta mientras el agente trabaja y después: una tarjeta por trabajador que se arma sola.
 * Aparece apenas el agente lee un archivo suyo, suma cada archivo que lee, pasa a revisión y
 * termina con el veredicto y lo que hay que arreglar. Todo sale de lo guardado: la pantalla se
 * pide de nuevo cada dos segundos mientras hay algo en curso.
 */
export async function EnVivo({ carpeta, quien }: { carpeta: CarpetaVista; quien: Quien }) {
  if (carpeta.fallo) return <NoPude />;
  const ver = alcance(quien);
  const leyendo = carpeta.estado === "recibida";
  const [asignaciones, criterios] = await Promise.all([
    db.asignacion.findMany({
      where: { AND: [ver.asignaciones, { contratoMarcoId: carpeta.contratoMarcoId }] },
      orderBy: { creadaEn: "asc" },
      include: {
        trabajador: true,
        documentos: { where: { AND: [ver.documentos, { origen: "subido" }] }, orderBy: { creadoEn: "asc" } },
        hallazgos: { where: { AND: [ver.hallazgos, { estado: "abierto", cruce: "papel_papel" }] }, orderBy: { creadoEn: "asc" } },
      },
    }),
    criteriosDeLaObra(ver),
  ]);
  // El agente sigue trabajando con alguien después de su veredicto: redacta el anexo y manda el
  // aviso. Su evento lo dice; mientras no termine, la tarjeta espera el arreglo en vez de darlo por
  // faltante. Diez minutos de tope, por si un evento queda colgado.
  const enCurso = await db.evento.findMany({
    where: {
      obraId: carpeta.obraId,
      tipo: "documentos_recibidos",
      estado: { in: ["pendiente", "en_proceso"] },
      creadoEn: { gte: new Date(Date.now() - 10 * 60_000) },
    },
    select: { datos: true },
  });
  const trabajando = new Set(enCurso.flatMap(({ datos }) => asignacionesDelEvento(datos)));
  const resultado = ResultadoDeCarpeta.safeParse(carpeta.resultado).data;
  const vencidos = new Map(resultado?.trabajadores.flatMap(({ vencidos }) => vencidos.map(({ documentoId, hasta }) => [documentoId, hasta])));
  const archivos = carpeta.documentos.map((archivo) => ({ archivo, ...leer(archivo), vencio: vencidos.get(archivo.id) ?? null }));
  type Leido = (typeof archivos)[number];
  // En el orden en que el agente los leyó: lo último leído queda abajo y las tarjetas no saltan.
  const momento = ({ archivo }: Leido) => archivo.leidoEn?.getTime() ?? Number.MAX_SAFE_INTEGER;
  const leidos = archivos.filter(({ leido }) => leido).sort((a, b) => momento(a) - momento(b));
  const pendientes = archivos.length - leidos.length;

  const porClave = new Map<string, { nombre: string; rut: string; asignacion: (typeof asignaciones)[number] | null; suyos: Leido[] }>();
  const sinDueno: Leido[] = [];
  for (const leido of leidos) {
    const asignacion = asignaciones.find(({ id }) => id === leido.archivo.asignacionId) ?? null;
    const dueno = asignacion?.trabajador ?? leido.archivo.asignacion?.trabajador ?? leido.nuevo;
    if (!dueno) {
      sinDueno.push(leido);
      continue;
    }
    const clave = dueno.rut ? claveDe(dueno.rut) : dueno.nombre;
    const persona = porClave.get(clave) ?? { nombre: dueno.nombre, rut: clave, asignacion, suyos: [] };
    persona.asignacion ??= asignacion;
    persona.suyos.push(leido);
    porClave.set(clave, persona);
  }

  // Los criterios que salieron de corregir esta carpeta: el motivo empieza con el nombre del archivo.
  const guardados = criterios.vigentes.filter(
    ({ regla, motivo, creadaEn }) =>
      regla === "carpeta" && creadaEn >= carpeta.creadaEn && archivos.some(({ archivo }) => motivo.startsWith(`«${archivo.nombre}»`)),
  );
  const hoy = fechaEnChile();
  const personas = [...porClave.values()].map((persona) => {
    const { asignacion, suyos } = persona;
    if (leyendo) return { ...persona, fase: "leyendo" as const };
    if (!asignacion) return { ...persona, fase: "nuevo" as const };
    // Un archivo que la persona le asignó después del último veredicto: la revisión nueva viene en camino.
    const reasignado = guardados.some(
      ({ motivo, creadaEn }) =>
        (!asignacion.veredictoEn || creadaEn > asignacion.veredictoEn) && suyos.some(({ archivo }) => motivo.startsWith(`«${archivo.nombre}»`)),
    );
    if (reasignado || estaEnRevision(asignacion) || !asignacion.veredicto) return { ...persona, fase: "revisando" as const, asignacion };
    const pedidos = documentosPedidos(asignacion.documentos, asignacion.id);
    const segunElAgente = resultado?.trabajadores.find(({ asignacionId }) => asignacionId === asignacion.id);
    const exigidos = ["contrato_trabajo", ...PAPELES_EXIGIDOS.map(({ nombre }) => codigoDePapel(nombre))];
    const faltan = [
      !pedidos.hayContrato && "Contrato de trabajo",
      ...pedidos.papeles.filter(({ esta }) => !esta).map(({ nombre }) => nombre),
      ...(segunElAgente?.faltan ?? []).filter((codigo) => !exigidos.includes(codigo)).map(nombreDePapel),
    ].filter((falta): falta is string => Boolean(falta));
    const porRegla = new Map<string, typeof asignacion.hallazgos>();
    for (const hallazgo of asignacion.hallazgos) porRegla.set(hallazgo.regla, [...(porRegla.get(hallazgo.regla) ?? []), hallazgo]);
    const problemas = [...porRegla.values()].map((grupo) => ({
      regla: grupo[0]!.regla,
      texto: resumirFalta(juntar(grupo.map(({ descripcion }) => descripcion)), persona.nombre),
      grave: grupo.some(({ gravedad }) => gravedad === "no_apto"),
    }));
    // Qué archivo tiene el problema: rojo si lo deja fuera, amarillo si hay que corregirlo.
    const marca = new Map<string, "mal" | "ojo">();
    for (const { evidencias, gravedad } of asignacion.hallazgos) {
      for (const id of citados(evidencias)) if (marca.get(id) !== "mal") marca.set(id, gravedad === "no_apto" ? "mal" : "ojo");
    }
    for (const { archivo, vencio } of suyos) if (vencio) marca.set(archivo.id, "mal");
    const vencidosSuyos = suyos.filter(({ vencio }) => vencio);
    const pendiente = asignacion.veredicto === "apto" && (faltan.length > 0 || vencidosSuyos.length > 0);
    const porArreglar = asignacion.veredicto !== "apto" || pendiente;
    const contrato = asignacion.documentos.findLast(({ tipo }) => tipo === "contrato_trabajo");
    const inicio = datoLeido(contrato?.lectura, "fecha_inicio");
    const urgencia = porArreglar ? urgenciaDe(inicio, hoy) : null;
    const grupo: Grupo = urgencia?.plazo ?? "pueden";
    return {
      ...persona,
      asignacion,
      fase: "listo" as const,
      veredicto: asignacion.veredicto,
      pendiente,
      porArreglar,
      problemas,
      faltan,
      vencidosSuyos,
      marca,
      inicio,
      urgencia,
      grupo,
      anexo: asignacion.hallazgos.find(({ arregloTipo, arregloDocumentoId }) => arregloTipo === "anexo" && arregloDocumentoId) ?? null,
      pideAnexo: asignacion.hallazgos.some(({ arregloTipo }) => arregloTipo === "anexo"),
      trabajando: trabajando.has(asignacion.id),
      firma: asignacion.hallazgos.some(({ arregloTipo }) => arregloTipo === "pedir_firma"),
    };
  });
  const listos = personas.flatMap((persona) => (persona.fase === "listo" ? [persona] : []));
  const nuevos = personas.filter(({ fase }) => fase === "nuevo");
  const revisando = personas.filter(({ fase }) => fase === "revisando").length;
  const resumen = resumenDeCarpeta({
    leyendo,
    leidos: leidos.length,
    archivos: archivos.length,
    personas: personas.length,
    nuevos: nuevos.length,
    revisando,
    pueden: listos.filter(({ porArreglar }) => !porArreglar).length,
    porArreglar: listos.filter(({ porArreglar }) => porArreglar).length,
    urgentes: listos.filter(({ urgencia }) => urgencia?.urgente).length,
  });
  // Cinco minutos sin terminar es más de lo que tarda una carpeta: se dice, en vez de girar para siempre.
  const demora = leyendo && Date.now() - carpeta.creadaEn.getTime() > 5 * 60_000;

  // Si el nombre del archivo o lo que leyó el agente nombra a alguien de la lista, se propone esa persona.
  const sugerido = (archivo: Archivo, cita: string) =>
    archivo.asignacionId
      ? ""
      : (asignaciones.find(({ trabajador }) => normalizar(`${archivo.nombre} ${cita}`).includes(normalizar(trabajador.nombre)))?.id ?? "");
  const cambiar = (archivo: Archivo, rotuloDelBoton: string, cita = "") => (
    <form
      action={mover.bind(null, carpeta.id, archivo.id)}
      className="mb-3 grid gap-x-3 gap-y-2 rounded-fila bg-hundido p-3 @xl:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_auto] @xl:items-end"
    >
      <label className={rotulo}>
        Es de
        <select key={sugerido(archivo, cita)} name="asignacionId" defaultValue={sugerido(archivo, cita)} className={campo}>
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

  const fila = ({ archivo, queEs, motivo, cita, vencio }: Leido, marca: "bien" | "ojo" | "mal" | null, sePuedeMover: boolean) => {
    const punto = marca ? (
      <span aria-hidden className={cx("size-2 shrink-0 rounded-full transition-colors duration-500", PUNTO[marca])} />
    ) : (
      <Check aria-hidden size={14} strokeWidth={2.25} className="shrink-0 text-texto-suave" />
    );
    const nombre = (
      <span title={archivo.nombre} className="min-w-0 flex-1 basis-40 truncate text-15">
        {queEs}
        {vencio && <span className="text-texto-suave">, venció el {fechaCorta(new Date(vencio))}</span>}
        {marca === "ojo" && <span className="sr-only">: hay que corregirlo</span>}
        {marca === "mal" && <span className="sr-only">: no sirve así</span>}
      </span>
    );
    if (!sePuedeMover) {
      return (
        <li key={archivo.id} className="flex items-center gap-x-3 border-b border-borde py-1.5 last:border-b-0">
          {punto}
          {nombre}
        </li>
      );
    }
    return (
      <li key={archivo.id} className="border-b border-borde last:border-b-0">
        <details className="group/archivo">
          <summary className="flex cursor-pointer list-none items-center gap-x-3 py-1.5 [&::-webkit-details-marker]:hidden">
            {punto}
            {nombre}
            <Link href={`/documentos/${archivo.id}`} target="_blank" className="shrink-0 text-13 text-texto-suave hover:text-texto">
              Abrir
            </Link>
            <span className="shrink-0 text-13 text-texto-suave underline decoration-borde-fuerte underline-offset-3 group-open/archivo:hidden">
              No es suyo
            </span>
            <span className="hidden text-13 text-texto-suave group-open/archivo:inline">Cerrar</span>
          </summary>
          <p className="mb-1 font-mono text-13 text-texto-suave break-all">{archivo.nombre}</p>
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
  };

  const titulo = leyendo
    ? "Estoy leyendo la carpeta"
    : nuevos.length > 0
      ? "Esto fue lo que entendí"
      : revisando > 0
        ? "Estoy revisando a cada trabajador"
        : "Así quedó cada trabajador";

  const filas = personas.map((persona) => ({ ...persona, grupo: persona.fase === "listo" ? persona.grupo : (null as Grupo | null) }));
  const grupos = agrupar(filas);
  // Con pocos se abre sola la fila del primero al que le encontré algo; con muchos, todas cerradas
  // para que la lista se lea de un vistazo.
  const abierta = personas.length > 5 ? undefined : listos
    .filter(({ porArreglar }) => porArreglar)
    .sort((a, b) => (a.asignacion.veredictoEn?.getTime() ?? 0) - (b.asignacion.veredictoEn?.getTime() ?? 0))[0]?.rut;

  return (
    <div className="mt-6">
      {(leyendo || revisando > 0 || listos.some(({ trabajando }) => trabajando)) && <Refrescar cada={2000} />}
      <section aria-labelledby="carpeta-en-vivo" className={cx(TARJETA, BARRA, "px-5 py-3 before:bg-primario")}>
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
          <div className="min-w-0 flex-1 basis-80">
            <h2 id="carpeta-en-vivo" className="text-15 font-medium text-texto-suave">
              {titulo}
            </h2>
            <p aria-live="polite" className="mt-0.5 max-w-[64ch] text-16 font-medium tabular-nums text-pretty">
              {resumen}
            </p>
            {leyendo && (
              <>
                <div
                  className="mt-3 h-1.5 max-w-xl overflow-hidden rounded-full bg-hundido"
                  role="progressbar"
                  aria-label="Archivos leídos"
                  aria-valuemin={0}
                  aria-valuemax={archivos.length}
                  aria-valuenow={leidos.length}
                >
                  <div
                    className="h-full rounded-full bg-primario transition-[width] duration-300 ease-out"
                    style={{ width: `${archivos.length ? (leidos.length / archivos.length) * 100 : 0}%` }}
                  />
                </div>
                {pendientes > 0 && (
                  <p className="mt-2 flex items-center gap-2 text-13 text-texto-suave tabular-nums">
                    <span aria-hidden className={GIRA} />
                    {pendientes === 1 ? "Me queda 1 archivo por leer" : `Me quedan ${pendientes} archivos por leer`}
                  </p>
                )}
              </>
            )}
            {(leyendo || nuevos.length > 0) && (
              <p className="mt-1.5 max-w-[72ch] text-13 text-texto-suave text-pretty">
                {demora
                  ? "Esto está tardando más de lo normal. Puedes salir de esta pantalla: la carpeta queda guardada y la encuentras en «Cargar una carpeta»."
                  : leyendo
                    ? "Leo cada archivo y veo de quién es. Puedes salir de esta pantalla: sigo trabajando y te aviso en el chat."
                    : "Yo no creo trabajadores: los agregas tú. Después reviso el legajo de cada uno. El ingreso a la obra lo aprueba la constructora."}
              </p>
            )}
          </div>
          {!leyendo &&
            (nuevos.length > 0 ? (
              <form action={agregarATodos.bind(null, carpeta.id, nuevos.map(({ rut }) => rut))}>
                <button type="submit" className={boton("principal")}>
                  {nuevos.length === 1 ? `Agregar a ${corto(nuevos[0]!.nombre)} a mi gente` : `Agregar a los ${nuevos.length} a mi gente`}
                </button>
              </form>
            ) : carpeta.estado === "ordenada" ? (
              <form action={confirmar.bind(null, carpeta.id)}>
                <button type="submit" className={boton("secundario")}>
                  Está bien ordenada
                </button>
              </form>
            ) : (
              <p className="flex items-center gap-2 text-15 text-texto-suave">
                <Check aria-hidden size={16} className="text-bien" />
                La diste por buena{carpeta.confirmadaEn ? ` el ${momentoCorto(carpeta.confirmadaEn)}` : ""}
              </p>
            ))}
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

      {!leyendo && sinDueno.length > 0 && (
        <section aria-labelledby="sin-dueno" className={cx(TARJETA, BARRA, "@container mt-3 px-5 py-1 before:bg-ojo")}>
          <h2 id="sin-dueno" className="sr-only">
            Archivos sin dueño
          </h2>
          <ul>
            {sinDueno.map(({ archivo, queEs, motivo, cita }) => {
              const porQue = motivo || resultado?.sinAsignar.find(({ documentoId }) => documentoId === archivo.id)?.motivo || "";
              return (
                <li key={archivo.id} className="border-b border-borde last:border-b-0">
                  <details className="group/suelto">
                    <summary className="flex min-h-11 cursor-pointer list-none items-center gap-x-3 py-1.5 [&::-webkit-details-marker]:hidden">
                      <Estado punto="bg-ojo" className="text-15">
                        Sin dueño
                      </Estado>
                      <span title={porQue} className="min-w-0 flex-1 truncate text-15 text-texto-suave">
                        <span className="text-texto">{queEs}</span> · {archivo.nombre}
                      </span>
                      <Link href={`/documentos/${archivo.id}`} target="_blank" className="shrink-0 text-13 text-texto-suave hover:text-texto">
                        Abrir
                      </Link>
                      <span className={cx(enlace, "shrink-0 text-13 group-open/suelto:hidden")}>Decir de quién es</span>
                      <span className="hidden shrink-0 text-13 text-texto-suave group-open/suelto:inline">Cerrar</span>
                    </summary>
                    <p className="mb-2 text-15 text-pretty">{porQue || `${queEs}. No trae un nombre que calce con tu gente.`}</p>
                    {cambiar(archivo, "Asignar", cita?.texto)}
                  </details>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {filas.length > 0 && (
        <section aria-labelledby="trabajadores" className={cx(TARJETA, "@container mt-3")}>
          <h2 id="trabajadores" className="sr-only">
            {cuantos(filas.length, "trabajador", "trabajadores")}
          </h2>
          {/* Una sola lista con los títulos de grupo intercalados: al ordenar, las filas se mueven sin volver a armarse. */}
          <ul>
            {grupos.flatMap(({ grupo, filas: suyas }) => [
              ...(grupo
                ? [
                    <li key={`grupo-${grupo}`} className="border-b border-borde bg-hundido px-5 py-0.5 text-13 font-medium text-texto-suave first:rounded-t-bloque">
                      {conMayuscula(GRUPOS[grupo][suyas.length === 1 ? 0 : 1])}{" "}
                      <span className="font-normal tabular-nums">{suyas.length}</span>
                    </li>,
                  ]
                : []),
              ...suyas.map((persona) => {
                const listo = persona.fase === "listo" ? persona : null;
                return (
                  <li key={persona.rut} className={cx(LLEGA, "border-b border-borde last:border-b-0")}>
                    <details open={persona.rut === abierta} className="group/persona">
                      <summary className="grid min-h-10 cursor-pointer list-none grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 px-5 py-1 hover:bg-hundido @2xl:grid-cols-[minmax(0,14.5rem)_8rem_minmax(0,1fr)_1rem] @3xl:grid-cols-[minmax(0,16rem)_8.5rem_minmax(0,1fr)_1rem] @5xl:grid-cols-[minmax(0,21rem)_9rem_minmax(0,1fr)_1rem] [&::-webkit-details-marker]:hidden">
                        <span className="flex min-w-0 items-center gap-3">
                          <span className="min-w-0 truncate font-medium">{persona.nombre}</span>
                          {esRut(persona.rut) && (
                            <span className="hidden shrink-0 text-13 text-texto-suave tabular-nums @5xl:inline">{rutConPuntos(persona.rut)}</span>
                          )}
                          <Papeles suyos={persona.suyos.map(({ archivo }) => listo?.marca.get(archivo.id) ?? (listo ? "bien" : null))} />
                        </span>
                        <span className="min-w-0">
                          {persona.fase === "leyendo" ? (
                            <Estado punto="border-[1.5px] border-primario border-r-transparent animate-spin" className="text-15">
                              Leyendo
                            </Estado>
                          ) : persona.fase === "nuevo" ? (
                            <Estado punto="border-[1.5px] border-borde-fuerte" className="text-15 text-texto-suave">
                              Por agregar
                            </Estado>
                          ) : listo?.pendiente ? (
                            <Estado punto="bg-ojo" className="text-15">
                              Apto, falta algo
                            </Estado>
                          ) : (
                            <Veredicto estado={listo?.veredicto ?? null} enRevision={persona.fase === "revisando"} className="text-15" />
                          )}
                        </span>
                        <span className="col-span-2 min-w-0 truncate text-15 text-texto-suave @2xl:col-span-1">
                          <EnUnaLinea persona={persona} hoy={hoy} />
                        </span>
                        <ChevronDown
                          aria-hidden
                          size={16}
                          className="hidden text-texto-tenue transition-transform duration-150 group-open/persona:rotate-180 @2xl:block"
                        />
                      </summary>
                      <div className="border-t border-borde bg-fondo px-5 pt-2 pb-4">
                        <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                          <p className="text-13 text-texto-suave tabular-nums">
                            {esRut(persona.rut) ? `RUT ${rutConPuntos(persona.rut)}` : "Sin RUT leído"}
                          </p>
                          {persona.asignacion && (
                            <Link href={`/legajo/${persona.asignacion.id}`} className={cx(enlace, "text-13")}>
                              Ver su carpeta completa
                            </Link>
                          )}
                        </div>
                        {listo && <Resultado persona={listo} hoy={hoy} />}
                        <ul className="mt-3 border-y border-borde">
                          {persona.suyos.map((leido) =>
                            fila(leido, listo ? (listo.marca.get(leido.archivo.id) ?? "bien") : null, Boolean(persona.asignacion) && !leyendo),
                          )}
                        </ul>
                        {persona.fase === "nuevo" && (
                          <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                            <p className="text-15 text-texto-suave">Trae sus papeles, pero no está en tu lista de este contrato.</p>
                            <form action={aceptarNuevo.bind(null, carpeta.id, persona.rut)}>
                              <button type="submit" className={boton("secundario", "chico")}>
                                Agregar solo a {persona.nombre.split(" ")[0]}
                              </button>
                            </form>
                          </div>
                        )}
                        {persona.fase === "revisando" && (
                          <p className="mt-3 flex items-center gap-2 text-15 text-texto-suave">
                            <span aria-hidden className={GIRA} />
                            Reviso su legajo contra el contrato marco de la obra.
                          </p>
                        )}
                      </div>
                    </details>
                  </li>
                );
              }),
            ])}
          </ul>
        </section>
      )}
    </div>
  );
}

const PUNTO = { bien: "bg-bien", ojo: "bg-ojo", mal: "bg-mal" } as const;

/** Una marca chica por archivo leído: se suman mientras el agente lee y toman color con el veredicto. */
function Papeles({ suyos }: { suyos: ("bien" | "ojo" | "mal" | null)[] }) {
  const mal = suyos.filter((marca) => marca === "mal" || marca === "ojo").length;
  return (
    <span
      className="ml-auto flex shrink-0 items-center gap-1.5"
      aria-label={`${cuantos(suyos.length, "papel", "papeles")}${mal ? `, ${mal} con algo que corregir` : ""}`}
    >
      <span aria-hidden className="flex gap-[3px]">
        {suyos.slice(0, 6).map((marca, indice) => (
          <span
            key={indice}
            className={cx("h-3 w-1.5 rounded-[2px] transition-colors duration-500", marca ? PUNTO[marca] : "bg-borde-fuerte", LLEGA)}
          />
        ))}
      </span>
      <span aria-hidden className="text-13 text-texto-suave tabular-nums">
        {suyos.length}
      </span>
    </span>
  );
}

type EnLinea =
  | { fase: "leyendo" | "nuevo" | "revisando"; suyos: unknown[] }
  | (Listo & { fase: "listo"; suyos: unknown[]; pendiente: boolean });

/** Lo que pasa con la persona, en una línea: qué falta y cuánto apura, o desde cuándo puede entrar. */
function EnUnaLinea({ persona, hoy }: { persona: EnLinea; hoy: string }) {
  if (persona.fase === "leyendo") return <>{cuantos(persona.suyos.length, "archivo suyo", "archivos suyos")} hasta ahora</>;
  if (persona.fase === "nuevo") return <>No está en tu lista: agrégalo y reviso su legajo</>;
  if (persona.fase !== "listo") return <>Reviso su legajo</>;
  if (!persona.porArreglar) {
    const desde = persona.inicio && esFecha(persona.inicio) && persona.inicio > hoy ? ` el ${fechaLarga(persona.inicio).replace(/ de \S+$/, "")}` : "";
    return <>{persona.asignacion.ingreso === "aprobado" ? `Ingreso aprobado${desde}` : `Puede entrar${desde}`}</>;
  }
  const cosas = persona.problemas.length;
  const queFalta =
    persona.trabajando && !persona.anexo
      ? "Estoy redactando el arreglo"
      : persona.pideAnexo
        ? "Falta un anexo"
        : persona.firma
          ? "Falta una firma"
          : persona.faltan[0]
            ? `Falta: ${persona.faltan[0].toLowerCase()}${persona.faltan.length > 1 ? ` y ${persona.faltan.length - 1} más` : ""}`
            : persona.vencidosSuyos[0]
              ? `${persona.vencidosSuyos[0].queEs}: vencido`
              : persona.problemas[0]
                ? `${nombreDeRegla(persona.problemas[0].regla)}${cosas > 1 ? ` y ${cosas - 1} más` : ""}`
                : "Hay algo por arreglar";
  return (
    <>
      <span className="text-texto">{queFalta}</span>
      {persona.urgencia && (
        <>
          {" · "}
          <span className={cx(persona.urgencia.urgente && "font-medium text-mal")}>{persona.urgencia.corto}</span>
        </>
      )}
    </>
  );
}

type Listo = {
  nombre: string;
  asignacion: { id: string; veredictoRazon: string | null; ingreso: string };
  veredicto: string | null;
  porArreglar: boolean;
  problemas: { regla: string; texto: string; grave: boolean }[];
  faltan: string[];
  vencidosSuyos: { queEs: string; vencio: string | null }[];
  inicio: string | null;
  urgencia: Urgencia | null;
  anexo: { arregloDocumentoId: string | null } | null;
  pideAnexo: boolean;
  trabajando: boolean;
  firma: boolean;
};

/** Lo que dejó la revisión: si puede entrar, o qué hay que arreglar, quién lo arregla y cuánto apura. */
function Resultado({ persona, hoy }: { persona: Listo; hoy: string }) {
  const { asignacion, urgencia } = persona;
  const nombre = persona.nombre.split(" ")[0];
  if (!persona.porArreglar) {
    const desde = persona.inicio && esFecha(persona.inicio) && persona.inicio > hoy ? ` desde el ${fechaLarga(persona.inicio)}` : "";
    return (
      <div className="mt-3">
        {asignacion.veredictoRazon && <p className="text-15 text-pretty">{asignacion.veredictoRazon}</p>}
        <p className="mt-2 rounded-fila bg-bien-suave px-4 py-2.5 text-15 text-pretty">
          {asignacion.ingreso === "aprobado"
            ? `La constructora ya aprobó su ingreso: puede entrar${desde}.`
            : `Puede entrar${desde}. Falta que la constructora apruebe su ingreso: eso no lo decido yo.`}
        </p>
      </div>
    );
  }
  const quien = persona.anexo
    ? `Lo arreglas tú: te dejé un anexo redactado. Complétalo, fírmenlo tú y ${nombre}, y súbelo.`
    : persona.firma
      ? "Lo arreglas tú: sube el documento con la firma que falta."
      : persona.problemas.length === 0
        ? "Lo arreglas tú: sube lo que falta."
        : "Lo arreglas tú: corrige el contrato y súbelo de nuevo.";
  const grave = persona.veredicto === "no_apto";
  // Mientras el agente sigue con esta persona, el arreglo viene en camino: no se pide corregir a mano.
  const redactando = persona.trabajando && !persona.anexo;
  return (
    <div className={cx("mt-3 rounded-fila px-4 py-3", grave ? "bg-mal-suave" : "bg-ojo-suave")}>
      {urgencia && <p className={cx("text-15 text-pretty", urgencia.urgente && "font-medium")}>{urgencia.texto}</p>}
      <ul className="mt-2 space-y-1.5">
        {persona.problemas.map(({ texto, grave }) => (
          <li key={texto} className="flex gap-2.5 text-15 text-pretty">
            <span aria-hidden className={cx("mt-[0.55em] size-1.5 shrink-0 rounded-full", grave ? "bg-mal" : "bg-ojo")} />
            {texto}
          </li>
        ))}
        {persona.faltan.map((falta) => (
          <li key={falta} className="flex gap-2.5 text-15">
            <span aria-hidden className="mt-[0.55em] size-1.5 shrink-0 rounded-full bg-ojo" />
            Falta: {falta}
          </li>
        ))}
        {persona.vencidosSuyos.map(({ queEs, vencio }) => (
          <li key={queEs} className="flex gap-2.5 text-15">
            <span aria-hidden className="mt-[0.55em] size-1.5 shrink-0 rounded-full bg-mal" />
            {queEs}: venció{vencio ? ` el ${fechaCorta(new Date(vencio))}` : ""}
          </li>
        ))}
      </ul>
      {redactando ? (
        <p className={cx(LLEGA, "mt-2.5 flex items-center gap-2 text-15 text-texto-suave")}>
          <span aria-hidden className={GIRA} />
          {persona.pideAnexo ? "Estoy redactando el anexo que lo arregla." : "Estoy preparando cómo se arregla."}
        </p>
      ) : (
        <>
          <p className={cx(LLEGA, "mt-2.5 text-15 text-texto-suave text-pretty")}>{quien}</p>
          <Link href={`/legajo/${asignacion.id}`} className={cx(boton(persona.anexo ? "principal" : "secundario", "chico"), LLEGA, "mt-3")}>
            {persona.anexo ? "Completar el anexo" : "Ver su carpeta"}
          </Link>
        </>
      )}
    </div>
  );
}
