import Link from "next/link";
import { areaDeTexto, boton, cx, enlace, rotulo } from "@/app/_ui/estilos";
import { conMayuscula, fechaCorta, momentoCorto, nombreDeCampo, valorLegible } from "@/app/_ui/formato";
import { Tarjeta } from "@/app/_ui/Tarjeta";
import type { ReglasDelContrato } from "@/lib/marco";
import { puede, type Quien } from "@/lib/permisos";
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

/**
 * Un contrato marco en tarjetas: cómo va su confirmación, lo que leyó el agente con la cita de
 * cada dato y lo que exige de los trabajadores. Lo ven igual las dos partes del contrato.
 */
export function Reglas({ marco, quien }: { marco: ReglasDelContrato; quien: Usuario }) {
  const esContratista = quien.rol === "contratista";
  const estado = estadoDe(marco, quien);
  const miConfirmacion = esContratista ? marco.confirmadoPorContratistaEn : marco.confirmadoPorMandanteEn;
  const puedeConfirmar = puede(quien, "confirmar_reglas") && marco.reglas !== null && !miConfirmacion;
  const datos = marco.reglas?.datos ?? [];
  const condiciones = marco.reglas?.condiciones ?? [];
  const agrupados = new Set(GRUPOS.flatMap(({ campos }) => campos));
  const grupos = [
    ...GRUPOS.map(({ titulo, campos }) => ({ titulo, filas: campos.flatMap((campo) => datos.filter((dato) => dato.campo === campo)) })),
    { titulo: "Otros datos", filas: datos.filter(({ campo }) => !agrupados.has(campo)) },
  ].filter(({ filas }) => filas.length > 0);
  const [documento] = marco.documentos;
  const pagina = (documentoId: string | undefined, numero: number) => (
    <a href={`/documentos/${documentoId ?? marco.documentoId}`} target="_blank" rel="noreferrer" className={enlace}>
      pág. {numero}
    </a>
  );
  const partes = [
    { nombre: esContratista ? "La constructora" : "Constructora (tu parte)", cuando: marco.confirmadoPorMandanteEn },
    { nombre: esContratista ? `${marco.contratista} (tu parte)` : marco.contratista, cuando: marco.confirmadoPorContratistaEn },
  ];

  return (
    <>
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
        {puedeConfirmar ? (
          <form action={confirmarReglas.bind(null, marco.id)}>
            <button className={boton("principal", "grande")}>Confirmar que están bien leídas</button>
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
      </section>

      {marco.reglas && (
        <div className="mt-4 grid items-start gap-4 @5xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
          <section aria-label="Lo que leyó el agente" className={cx(TARJETA, "@container overflow-hidden")}>
            <header className="flex flex-wrap items-start justify-between gap-x-6 gap-y-1 px-5 pt-4 pb-3">
              <div className="min-w-0">
                <h3 className="text-16 font-medium">Lo que leyó el agente</h3>
                <p className="mt-0.5 text-15 text-texto-suave">
                  {documento ? documento.nombre : "Contrato marco"}
                  {documento?.leidoEn ? `, leído el ${momentoCorto(documento.leidoEn)}` : ""}. Cada dato con la frase de donde salió.
                </p>
              </div>
              {documento && (
                <a href={`/documentos/${documento.id}`} target="_blank" rel="noreferrer" className={cx(enlace, "shrink-0 text-15")}>
                  Abrir el contrato
                </a>
              )}
            </header>
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 border-y border-borde bg-realce px-5 py-2 font-mono text-[0.75rem] text-texto-suave">
              <span>ficha.contrato_marco</span>
              <span>{datos.length} campos</span>
              <span>{condiciones.length} condiciones</span>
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
                        <span className="block font-medium">{conMayuscula(valorLegible(dato.campo, dato.valor)) || "No lo dice"}</span>
                        {/* Dos datos de la misma frase no repiten la cita. */}
                        {dato.texto && dato.texto !== filas[indice - 1]?.texto && (
                          <span className="mt-0.5 block text-13 text-texto-tenue">«{dato.texto}»</span>
                        )}
                      </dd>
                      <dd className="text-13 tabular-nums">{pagina(dato.documentoId, dato.pagina)}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
          </section>

          <div className="grid min-w-0 gap-4">
            <Tarjeta
              id={`partes-${marco.id}`}
              titulo="Confirmación de las partes"
              detalle="Cada parte revisa que el agente leyó bien el contrato y lo confirma por su lado. Si se sube otro contrato, se confirma de nuevo."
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

            {(marco.objeciones.length > 0 || (esContratista && marco.reglas)) && (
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

            <Tarjeta
              id={`exige-${marco.id}`}
              titulo={esContratista ? "Lo que exige de tus trabajadores" : "Lo que exige de los trabajadores"}
              cuenta={condiciones.length}
              detalle="Si una de estas no se cumple, el trabajador no entra o queda con algo por corregir."
            >
              {condiciones.length === 0 ? (
                <p className="pb-3 text-texto-suave">El agente no encontró otras condiciones en el contrato.</p>
              ) : (
                <ol>
                  {condiciones.map((condicion, indice) => (
                    <li key={indice} className="flex gap-3 border-b border-borde py-3 last:border-b-0">
                      <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-hundido text-13 font-medium tabular-nums">
                        {indice + 1}
                      </span>
                      <span className="min-w-0">
                        <span className="block font-medium">{condicion.resumen}</span>
                        {condicion.texto && (
                          <span className="mt-0.5 block text-13 text-texto-tenue">
                            «{condicion.texto}» {pagina(condicion.documentoId, condicion.pagina)}
                          </span>
                        )}
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </Tarjeta>
          </div>
        </div>
      )}
    </>
  );
}
