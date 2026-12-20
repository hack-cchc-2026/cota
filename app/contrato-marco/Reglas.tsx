import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";
import { BotonDeEnvio } from "@/app/_ui/BotonDeEnvio";
import Link from "next/link";
import { areaDeTexto, boton, cx, enlace, rotulo } from "@/app/_ui/estilos";
import { conMayuscula, fechaCorta, momentoCorto, nombreDeCampo, valorLegible } from "@/app/_ui/formato";
import { Tarjeta } from "@/app/_ui/Tarjeta";
import type { Cita } from "@/app/legajo/[id]/datos";
import { Visor } from "@/app/legajo/[id]/Visor";
import { db } from "@/lib/db";
import type { ReglasDelContrato } from "@/lib/marco";
import { alcance, puede, type Quien } from "@/lib/permisos";
import { confirmarReglas, objetarReglas } from "./[id]/acciones";

type Usuario = Extract<Quien, { tipo: "usuario" }>;

const TARJETA = "rounded-bloque border border-borde bg-superficie";

// Las reglas en el orden en que importan en la obra. Lo que no cae en un grupo va al final.
const GRUPOS = [
  { titulo: "La obra y la faena", campos: ["obra", "direccion_obra", "faena", "alcance_faena", "entrega_terreno"] },
  { titulo: "El plazo y el horario", campos: ["fecha_inicio", "fecha_termino", "horario_obra"] },
  { titulo: "El pago", campos: ["monto", "modalidad", "incluye_precio", "anticipo", "condiciones_pago", "documentos_estado_pago"] },
  { titulo: "Retenciones, multas y término", campos: ["retenciones", "multas", "termino_anticipado"] },
  { titulo: "Las partes", campos: ["mandante_nombre", "mandante_rut", "contratista_nombre", "contratista_rut"] },
];

/** Cómo va el contrato, dicho a quien lo mira: qué falta y de quién depende. */
function estadoDe(marco: ReglasDelContrato, quien: Usuario) {
  const esContratista = quien.rol === "contratista";
  const propia = esContratista ? marco.confirmadoPorContratistaEn : marco.confirmadoPorMandanteEn;
  const ajena = esContratista ? marco.confirmadoPorMandanteEn : marco.confirmadoPorContratistaEn;
  const laOtraParte = esContratista ? "la constructora" : marco.contratista;

  if (marco.noSePudoLeer)
    return {
      marca: "before:bg-mal",
      punto: "bg-mal",
      titulo: "El agente no pudo leer el último contrato que se subió",
      detalle: esContratista
        ? "La constructora tiene que subirlo de nuevo o pedirle al agente que lo intente otra vez."
        : "Sube el archivo de nuevo, o pide que lo intente otra vez desde «Agente».",
    };
  if (marco.leyendo)
    return {
      marca: "",
      punto: "border-[1.5px] border-texto-tenue border-r-transparent",
      titulo: "El agente está leyendo el contrato",
      detalle: "Sus reglas aparecen aquí en un momento.",
    };
  if (!marco.reglas)
    return {
      marca: "",
      punto: "border-[1.5px] border-texto-tenue",
      titulo: "Todavía no hay un contrato marco leído",
      detalle: esContratista
        ? "Lo sube el administrador de obra de la constructora. Cuando el agente lo lea, sus reglas aparecen aquí para que las confirmes."
        : "Sin el contrato marco el agente no tiene contra qué revisar a los trabajadores de este contratista.",
    };
  if (!propia)
    return {
      marca: "before:bg-ojo",
      punto: "bg-ojo",
      titulo: puede(quien, "confirmar_reglas") ? "Falta que confirmes estas reglas" : "Falta que el administrador de obra confirme estas reglas",
      detalle: esContratista
        ? "Son las que el agente usa para revisar a tu gente. Léelas y confirma que dicen lo mismo que el contrato."
        : "Son las que el agente usa para revisar a cada trabajador. Revisa que dicen lo mismo que el contrato.",
    };
  if (!ajena)
    return {
      marca: "before:bg-ojo",
      punto: "bg-ojo",
      titulo: `Falta que ${laOtraParte} confirme estas reglas`,
      detalle: `De tu lado quedaron confirmadas el ${momentoCorto(propia)}.`,
    };
  return {
    marca: "before:bg-bien",
    punto: "bg-bien",
    titulo: "Reglas confirmadas por las dos partes",
    detalle: esContratista ? "Con ellas el agente revisa a tu gente." : "Con ellas el agente revisa a cada trabajador de este contratista.",
  };
}

// Una regla o un dato: al elegirlo queda marcado aquí y en el contrato de al lado.
const elegible = (elegida: boolean) =>
  cx("block rounded-fila transition-colors duration-150 focus-visible:-outline-offset-2", elegida ? "bg-primario-suave" : "hover:bg-realce");

/** Cómo va la confirmación de un contrato marco, con lo que le toca hacer a quien lo mira. */
export function EstadoDelContrato({ marco, quien, children }: { marco: ReglasDelContrato; quien: Usuario; children?: ReactNode }) {
  const estado = estadoDe(marco, quien);
  const miConfirmacion = quien.rol === "contratista" ? marco.confirmadoPorContratistaEn : marco.confirmadoPorMandanteEn;
  const puedeConfirmar = puede(quien, "confirmar_reglas") && marco.reglas !== null && !miConfirmacion;
  return (
    <section
      className={cx(
        TARJETA,
        "relative flex flex-wrap items-center justify-between gap-x-8 gap-y-3 overflow-hidden px-5 py-4 before:absolute before:inset-y-0 before:left-0 before:w-[3px]",
        estado.marca,
      )}
    >
      <div className="min-w-0">
        <p className="text-13 text-texto-suave">
          {marco.obra.nombre}, {marco.contratista}
          {marco.faena ? `. ${conMayuscula(marco.faena)}` : ""}
          {marco.fechaInicio && marco.fechaTermino ? `, del ${fechaCorta(marco.fechaInicio)} al ${fechaCorta(marco.fechaTermino)}` : ""}.
        </p>
        <h2 className="mt-1 flex items-baseline gap-2.5 text-22 font-medium text-balance">
          <span aria-hidden className={cx("size-2.5 shrink-0 -translate-y-0.5 rounded-full", estado.punto)} />
          {estado.titulo}
        </h2>
        <p className="mt-1 max-w-[80ch] text-texto-suave">{estado.detalle}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {children}
        {puedeConfirmar ? (
          <form action={confirmarReglas.bind(null, marco.id)}>
            <BotonDeEnvio className={boton("principal", "grande")}>Confirmar que están bien leídas</BotonDeEnvio>
          </form>
        ) : (
          quien.rol === "administrador_obra" &&
          !marco.reglas &&
          !marco.leyendo && (
            <Link href={`/administrador/contrato-marco/${marco.id}`} className={boton("principal")}>
              Subir el contrato
            </Link>
          )
        )}
      </div>
    </section>
  );
}

/**
 * Un contrato marco con el documento sobre la mesa: a un lado el contrato y al otro lo que el
 * agente leyó en él. Cada regla lleva al pasaje del contrato de donde salió. Lo ven igual las
 * dos partes. `base` es la dirección de la pantalla que lo muestra: lo elegido viaja en ella.
 */
export async function Reglas({
  marco,
  quien,
  base,
  consulta,
}: {
  marco: ReglasDelContrato;
  quien: Usuario;
  base: string;
  consulta: { cita?: string | string[]; doc?: string | string[] };
}) {
  const esContratista = quien.rol === "contratista";
  const datos = (marco.reglas?.datos ?? []).map((dato, indice) => ({ ...dato, clave: `r.${indice}` }));
  const condiciones = (marco.reglas?.condiciones ?? []).map((condicion, indice) => ({ ...condicion, clave: `c.${indice}` }));
  const agrupados = new Set(GRUPOS.flatMap(({ campos }) => campos));
  const grupos = [
    ...GRUPOS.map(({ titulo, campos }) => ({ titulo, filas: campos.flatMap((campo) => datos.filter((dato) => dato.campo === campo)) })),
    { titulo: "Otros datos", filas: datos.filter(({ campo }) => !agrupados.has(campo)) },
  ].filter(({ filas }) => filas.length > 0);

  // Solo se puede elegir lo que trae su frase: sin ella no hay qué marcar en el contrato.
  const citas: Cita[] = [...datos, ...condiciones].flatMap(({ clave, documentoId, pagina, texto }) => {
    const deDonde = documentoId ?? marco.documentoId;
    return texto && deDonde ? [{ clave, documentoId: deDonde, pagina, texto }] : [];
  });
  const cita = citas.find(({ clave }) => clave === consulta.cita) ?? null;
  const pedido = marco.documentos.find(({ id }) => id === consulta.doc)?.id;
  const documentoId = cita?.documentoId ?? pedido ?? marco.documentoId;
  const documento = documentoId
    ? await db.documento.findFirst({ where: { AND: [alcance(quien).documentos, { id: documentoId, tipo: "contrato_marco" }] } })
    : null;
  const ver = (clave: string) => `${base}?cita=${clave}`;
  const sePuedeVer = (clave: string) => documento !== null && citas.some((una) => una.clave === clave);

  const partes = [
    { nombre: esContratista ? "La constructora" : "Constructora (tu parte)", cuando: marco.confirmadoPorMandanteEn },
    { nombre: esContratista ? `${marco.contratista} (tu parte)` : marco.contratista, cuando: marco.confirmadoPorContratistaEn },
  ];

  return (
    <>
      <EstadoDelContrato marco={marco} quien={quien} />

      {marco.reglas && (
        <div className="mt-4 grid gap-4 @4xl:grid-cols-[minmax(0,1fr)_minmax(0,27rem)]">
          {documento && (
            <div className="min-w-0 @4xl:sticky @4xl:top-6 @4xl:self-start">
              <Visor
                documento={documento}
                cita={cita}
                titulo="El contrato"
                pestanas={marco.documentos.map(({ id, nombre }) => ({ clave: id, href: `${base}?doc=${id}`, nombre }))}
              />
            </div>
          )}

          <div className={cx("grid min-w-0 content-start gap-4", !documento && "@4xl:col-span-2")}>
            <Tarjeta
              id={`exige-${marco.id}`}
              titulo={esContratista ? "Lo que exige de tus trabajadores" : "Lo que exige de los trabajadores"}
              cuenta={condiciones.length}
              detalle={
                documento
                  ? "Si una no se cumple, no entra. Toca una para verla en el contrato."
                  : "Si una no se cumple, el trabajador no entra."
              }
            >
              {condiciones.length === 0 ? (
                <p className="pb-3 text-texto-suave">El agente no encontró otras condiciones en el contrato.</p>
              ) : (
                <ol className="pb-1">
                  {condiciones.map((condicion, indice) => {
                    const contenido = (
                      <>
                        <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-hundido text-13 font-medium tabular-nums">
                          {indice + 1}
                        </span>
                        <span className="min-w-0 flex-1">{condicion.resumen}</span>
                        <span className="shrink-0 text-13 text-texto-tenue tabular-nums">pág. {condicion.pagina}</span>
                      </>
                    );
                    const forma = "-mx-3 flex items-baseline gap-3 px-3 py-2.5";
                    return (
                      <li key={condicion.clave}>
                        {sePuedeVer(condicion.clave) ? (
                          <Link
                            href={ver(condicion.clave)}
                            scroll={false}
                            aria-current={cita?.clave === condicion.clave ? "true" : undefined}
                            className={cx(elegible(cita?.clave === condicion.clave), forma)}
                          >
                            {contenido}
                          </Link>
                        ) : (
                          <div className={forma}>{contenido}</div>
                        )}
                      </li>
                    );
                  })}
                </ol>
              )}
            </Tarjeta>

            {/* Abierto mientras falte confirmar: ahí se comprueba que el contrato se leyó bien. */}
            <details
              open={!partes.every(({ cuando }) => cuando) || datos.some(({ clave }) => clave === cita?.clave)}
              className={cx(TARJETA, "group/leido @container overflow-hidden")}
            >
              <summary className="flex min-h-14 cursor-pointer list-none items-center gap-4 px-5 py-3 hover:bg-hundido/60 [&::-webkit-details-marker]:hidden">
                <span className="min-w-0 flex-1">
                <h3 className="text-16 font-medium">Lo que leyó el agente</h3>
                <span className="mt-0.5 block text-15 text-texto-suave">
                  {documento ? documento.nombre : "Contrato marco"}
                  {documento?.leidoEn ? `, leído el ${momentoCorto(documento.leidoEn)}` : ""}.
                  {documento ? " Toca un dato para verlo marcado en el contrato." : ""}
                </span>
                </span>
                <ChevronDown aria-hidden size={18} strokeWidth={1.75} className="shrink-0 text-texto-tenue transition-transform duration-150 group-open/leido:rotate-180" />
              </summary>
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1 border-y border-borde bg-realce px-5 py-2 font-mono text-[0.75rem] text-texto-suave">
                <span>ficha.contrato_marco</span>
                <span>{datos.length} campos</span>
                <span>{condiciones.length} condiciones</span>
              </p>
              {grupos.map(({ titulo, filas }) => (
                <div key={titulo} className="border-b border-borde px-5 py-3 last:border-b-0">
                  <h4 className="text-13 font-medium text-texto-suave">{titulo}</h4>
                  <div className="mt-1">
                    {filas.map((dato) => {
                      const contenido = (
                        <>
                          <span className="text-15 text-texto-suave">{nombreDeCampo(dato.campo)}</span>
                          <span className="min-w-0 font-medium">{conMayuscula(valorLegible(dato.campo, dato.valor)) || "No lo dice"}</span>
                          <span className="text-13 text-texto-tenue tabular-nums">pág. {dato.pagina}</span>
                        </>
                      );
                      const forma = "-mx-3 grid grid-cols-[7.5rem_minmax(0,1fr)_auto] items-baseline gap-3 px-3 py-2";
                      return sePuedeVer(dato.clave) ? (
                        <Link
                          key={dato.clave}
                          href={ver(dato.clave)}
                          scroll={false}
                          aria-current={cita?.clave === dato.clave ? "true" : undefined}
                          className={cx(elegible(cita?.clave === dato.clave), forma)}
                        >
                          {contenido}
                        </Link>
                      ) : (
                        <div key={dato.clave} className={forma}>
                          {contenido}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </details>

            <Tarjeta
              id={`partes-${marco.id}`}
              titulo="Confirmación de las partes"
              detalle="Cada parte confirma que se leyó bien. Si cambia el contrato, se confirma de nuevo."
            >
              <ul className="pb-1">
                {partes.map(({ nombre, cuando }) => (
                  <li key={nombre} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-0.5 border-b border-borde py-2.5 last:border-b-0">
                    <span>{nombre}</span>
                    <span className="inline-flex items-center gap-2 text-15 text-texto-suave">
                      <span aria-hidden className={cx("size-2 rounded-full", cuando ? "bg-bien" : "bg-ojo")} />
                      {cuando ? `Confirmó el ${momentoCorto(cuando)}` : "Todavía no confirma"}
                    </span>
                  </li>
                ))}
              </ul>
            </Tarjeta>

            {(marco.objeciones.length > 0 || esContratista) && (
              <Tarjeta
                id={`objeciones-${marco.id}`}
                titulo={esContratista ? "¿Una regla está mal leída?" : "Objeciones del contratista"}
                punto={marco.objeciones.length > 0 ? "bg-ojo" : undefined}
                cuenta={marco.objeciones.length}
                detalle={
                  esContratista
                    ? "Si el agente leyó algo distinto de lo que dice el contrato, avísale a la constructora antes de confirmar."
                    : "Lo que el contratista dice que el agente leyó mal. Revisa el contrato y, si corresponde, sube uno corregido."
                }
              >
                {marco.objeciones.length > 0 && (
                  <ul>
                    {marco.objeciones.map((objecion) => (
                      <li key={objecion.id} className="border-b border-borde py-2.5 last:border-b-0">
                        <p>«{objecion.comentario}»</p>
                        <p className="text-13 text-texto-suave">
                          {objecion.quien}, {momentoCorto(objecion.cuando)}. Se le avisó a la constructora.
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
                {esContratista && (
                  <details className="pb-2">
                    <summary className={cx(enlace, "flex min-h-10 cursor-pointer list-none items-center text-15 [&::-webkit-details-marker]:hidden")}>
                      No estoy de acuerdo con una regla
                    </summary>
                    <form action={objetarReglas.bind(null, marco.id)} className="mt-1">
                      <label className={rotulo}>
                        Qué regla está mal leída y por qué
                        <textarea name="comentario" required minLength={10} maxLength={1000} rows={3} className={areaDeTexto} />
                      </label>
                      <button className={cx(boton("secundario"), "mt-2")}>Avisar a la constructora</button>
                    </form>
                  </details>
                )}
              </Tarjeta>
            )}
          </div>
        </div>
      )}
    </>
  );
}
