import { ExternalLink } from "lucide-react";
import { cx, enlace } from "@/app/_ui/estilos";
import { conMayuscula, fechaCorta, momentoCorto, nombreDeCampo, valorLegible } from "@/app/_ui/formato";
import { Marco } from "@/app/_ui/Marco";
import { Encabezado, Vacio } from "@/app/_ui/Pagina";
import { Tarjeta } from "@/app/_ui/Tarjeta";
import { db } from "@/lib/db";
import { alcance } from "@/lib/permisos";
import { exigirUsuario } from "@/lib/sesion";
import type { CampoDeMarco, ReglasDelMarco } from "@/lib/tipos";

const TARJETA = "rounded-bloque border border-borde bg-superficie";

// Las reglas en el orden en que le importan al contratista. Lo que no cae en un grupo va al final.
const GRUPOS: { titulo: string; campos: CampoDeMarco[] }[] = [
  { titulo: "La obra y la faena", campos: ["obra", "direccion_obra", "faena", "alcance_faena", "entrega_terreno"] },
  { titulo: "El plazo y el horario", campos: ["fecha_inicio", "fecha_termino", "horario_obra"] },
  { titulo: "El pago", campos: ["monto", "modalidad", "incluye_precio", "anticipo", "condiciones_pago", "documentos_estado_pago"] },
  { titulo: "Lo que te puede costar plata", campos: ["retenciones", "multas", "termino_anticipado"] },
  { titulo: "Las partes", campos: ["mandante_nombre", "mandante_rut", "contratista_nombre", "contratista_rut"] },
];

const NOMBRE_DE_FIRMANTE: Record<string, string> = { mandante: "La constructora", contratista: "Tu empresa" };

/** Cómo va la confirmación de las reglas, vista por el contratista. */
function estadoDe(contrato: {
  reglas: unknown;
  reglasConfirmadasPorMandanteEn: Date | null;
  reglasConfirmadasPorContratistaEn: Date | null;
}) {
  const { reglasConfirmadasPorMandanteEn: mandante, reglasConfirmadasPorContratistaEn: propia } = contrato;
  if (contrato.reglas === null)
    return {
      marca: "",
      punto: "border-[1.5px] border-texto-tenue",
      titulo: "Todavía no hay un contrato marco leído",
      detalle: "Lo sube el administrador de obra de la constructora. Cuando el agente lo lea, sus reglas aparecen aquí para que las confirmes.",
    };
  if (!propia)
    return {
      marca: "before:bg-ojo",
      punto: "bg-ojo",
      titulo: "Falta que confirmes estas reglas",
      detalle: "Son las que el agente va a usar para revisar a tu gente. Léelas y avisa si alguna no dice lo que dice el contrato.",
    };
  if (!mandante)
    return {
      marca: "before:bg-ojo",
      punto: "bg-ojo",
      titulo: "Falta que la constructora confirme estas reglas",
      detalle: `Tú las confirmaste el ${momentoCorto(propia)}.`,
    };
  return {
    marca: "before:bg-bien",
    punto: "bg-bien",
    titulo: "Reglas confirmadas por las dos partes",
    detalle: `La constructora las confirmó el ${momentoCorto(mandante)} y tú el ${momentoCorto(propia)}. Con ellas el agente revisa a tu gente.`,
  };
}

export default async function MisContratos() {
  const sesion = await exigirUsuario("contratista");
  const ver = alcance(sesion.quien);
  const contratos = await db.contratoMarco.findMany({
    where: ver.contratosMarco,
    orderBy: { creadoEn: "asc" },
    include: {
      obra: { include: { mandante: true } },
      documentos: { where: { AND: [{ asignacionId: null, tipo: "contrato_marco" }, ver.documentos] }, orderBy: { creadoEn: "desc" } },
      _count: { select: { asignaciones: true } },
    },
  });

  return (
    <Marco sesion={sesion} lienzo>
      <Encabezado
        titulo="Mis contratos"
        estado="Lo que fija cada contrato marco con la constructora. De ahí salen las reglas con que el agente revisa a tu gente."
      />

      {contratos.length === 0 && (
        <div className={cx(TARJETA, "mt-6 p-2")}>
          <Vacio>Todavía no tienes un contrato marco con una constructora.</Vacio>
        </div>
      )}

      {contratos.map((contrato) => {
        const reglas = contrato.reglas as ReglasDelMarco | null;
        const estado = estadoDe(contrato);
        const datos = reglas?.datos ?? [];
        const agrupados = new Set(GRUPOS.flatMap(({ campos }) => campos));
        const grupos = [
          ...GRUPOS.map(({ titulo, campos }) => ({
            titulo,
            filas: campos.flatMap((campo) => datos.filter((dato) => dato.campo === campo)),
          })),
          { titulo: "Otros datos", filas: datos.filter(({ campo }) => !agrupados.has(campo)) },
        ].filter(({ filas }) => filas.length > 0);
        const [documento] = contrato.documentos;

        return (
          <section key={contrato.id} aria-labelledby={`contrato-${contrato.id}`} className="mt-6">
            <div
              className={cx(
                TARJETA,
                "relative flex flex-wrap items-start justify-between gap-x-8 gap-y-3 overflow-hidden px-5 py-4 before:absolute before:inset-y-0 before:left-0 before:w-[3px]",
                estado.marca,
              )}
            >
              <div className="min-w-0">
                <p className="text-13 text-texto-suave">
                  {contrato.obra.nombre} con {contrato.obra.mandante.razonSocial}
                  {contrato.faena ? `. ${conMayuscula(contrato.faena)}` : ""}
                  {contrato.fechaInicio && contrato.fechaTermino
                    ? `, del ${fechaCorta(contrato.fechaInicio)} al ${fechaCorta(contrato.fechaTermino)}`
                    : ""}
                  .
                </p>
                <h2 id={`contrato-${contrato.id}`} className="mt-1 flex items-baseline gap-2.5 text-22 font-medium text-balance">
                  <span aria-hidden className={cx("size-2.5 shrink-0 -translate-y-0.5 rounded-full", estado.punto)} />
                  {estado.titulo}
                </h2>
                <p className="mt-1 max-w-[80ch] text-texto-suave">{estado.detalle}</p>
              </div>
              {documento && (
                <a
                  href={`/documentos/${documento.id}`}
                  target="_blank"
                  rel="noreferrer"
                  className={cx(enlace, "inline-flex shrink-0 items-center gap-1.5 text-15")}
                >
                  <ExternalLink aria-hidden size={15} strokeWidth={1.75} />
                  Abrir el contrato
                </a>
              )}
            </div>

            {reglas && (
              <div className="mt-4 grid items-start gap-4 @5xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
                <section aria-label="Lo que leyó el agente" className={cx(TARJETA, "overflow-hidden")}>
                  <header className="px-5 pt-4 pb-3">
                    <h3 className="text-16 font-medium">Lo que leyó el agente</h3>
                    <p className="mt-0.5 text-15 text-texto-suave">
                      {documento ? documento.nombre : "Contrato marco"}. Cada dato con la frase del contrato de donde salió.
                    </p>
                  </header>
                  <p className="flex flex-wrap items-center gap-x-3 gap-y-1 border-y border-borde bg-realce px-5 py-2 font-mono text-[0.75rem] text-texto-suave">
                    <span>ficha.contrato_marco</span>
                    <span>{datos.length} campos</span>
                    <span>{reglas.condiciones.length} condiciones</span>
                    <span>{reglas.firmas.length} firmas</span>
                  </p>
                  {grupos.map(({ titulo, filas }) => (
                    <div key={titulo} className="border-b border-borde px-5 py-3 last:border-b-0">
                      <h4 className="text-13 font-medium text-texto-suave">{titulo}</h4>
                      <dl>
                        {filas.map((dato, indice) => (
                          <div
                            key={`${dato.campo}-${indice}`}
                            className="grid gap-x-4 border-b border-borde py-2.5 last:border-b-0 @xl:grid-cols-[9.5rem_minmax(0,1fr)_auto]"
                          >
                            <dt className="text-15 text-texto-suave">{nombreDeCampo(dato.campo)}</dt>
                            <dd className="min-w-0">
                              <span className="block font-medium">{conMayuscula(valorLegible(dato.campo, dato.valor))}</span>
                              {/* Dos datos de la misma frase no repiten la cita. */}
                              {dato.texto !== filas[indice - 1]?.texto && (
                                <span className="mt-0.5 block text-13 text-texto-tenue">«{dato.texto}»</span>
                              )}
                            </dd>
                            <dd className="text-13 text-texto-tenue tabular-nums">pág. {dato.pagina}</dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  ))}
                  {reglas.ilegibles.length > 0 && (
                    <p className="border-t border-borde px-5 py-3 text-15 text-texto-suave">
                      No se alcanza a leer: {reglas.ilegibles.map(nombreDeCampo).join(", ").toLowerCase()}.
                    </p>
                  )}
                </section>

                <div className="grid min-w-0 gap-4">
                  <Tarjeta
                    id={`exige-${contrato.id}`}
                    titulo="Lo que exige de tus trabajadores"
                    cuenta={reglas.condiciones.length}
                    detalle="Si una de estas no se cumple, el trabajador no entra o queda con algo por corregir."
                  >
                    {reglas.condiciones.length === 0 ? (
                      <p className="pb-3 text-texto-suave">El agente no encontró otras condiciones en el contrato.</p>
                    ) : (
                      <ol>
                        {reglas.condiciones.map((condicion, indice) => (
                          <li key={indice} className="flex gap-3 border-b border-borde py-3 last:border-b-0">
                            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-hundido text-13 font-medium tabular-nums">
                              {indice + 1}
                            </span>
                            <span className="min-w-0">
                              <span className="block font-medium">{condicion.resumen}</span>
                              <span className="mt-0.5 block text-13 text-texto-tenue">
                                «{condicion.texto}», pág. {condicion.pagina}
                              </span>
                            </span>
                          </li>
                        ))}
                      </ol>
                    )}
                  </Tarjeta>

                  <Tarjeta id={`firmas-${contrato.id}`} titulo="Firmas y gente">
                    <ul className="pb-1">
                      {reglas.firmas.map((firma) => (
                        <li key={firma.quien} className="flex items-center justify-between gap-4 border-b border-borde py-2.5">
                          <span>{NOMBRE_DE_FIRMANTE[firma.quien] ?? conMayuscula(firma.quien)}</span>
                          <span className="inline-flex items-center gap-2 text-15 text-texto-suave">
                            <span aria-hidden className={cx("size-2 rounded-full", firma.presente ? "bg-bien" : "bg-mal")} />
                            {firma.presente ? "Firmó" : "Falta su firma"}
                          </span>
                        </li>
                      ))}
                      <li className="flex items-center justify-between gap-4 py-2.5">
                        <span>Trabajadores cargados en este contrato</span>
                        <a href="/trabajadores" className={cx(enlace, "tabular-nums")}>
                          {contrato._count.asignaciones}
                        </a>
                      </li>
                    </ul>
                  </Tarjeta>
                </div>
              </div>
            )}
          </section>
        );
      })}
    </Marco>
  );
}
