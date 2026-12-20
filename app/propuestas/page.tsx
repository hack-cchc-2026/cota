import { BotonDeEnvio } from "@/app/_ui/BotonDeEnvio";
import Link from "next/link";
import { Dialogo } from "@/app/_ui/Dialogo";
import { areaDeTexto, boton, campo, cx, enlace, rotulo } from "@/app/_ui/estilos";
import { cuantos, momentoCorto } from "@/app/_ui/formato";
import { Marco } from "@/app/_ui/Marco";
import { Aviso, Encabezado, enumerar } from "@/app/_ui/Pagina";
import { Tarjeta } from "@/app/_ui/Tarjeta";
import { Estado } from "@/app/_ui/Veredicto";
import { db } from "@/lib/db";
import { alcance, puede } from "@/lib/permisos";
import { nombreDelMes, pesos } from "@/lib/reglas";
import { exigirUsuario } from "@/lib/sesion";
import type { TipoPropuesta } from "@/prisma/generated/enums";
import { decidirSancion } from "./acciones";
import { FALLAS, type Falla } from "./fallas";

const SANCIONES = ["amonestacion", "multa", "retencion"] as const satisfies TipoPropuesta[];
type Sancion = (typeof SANCIONES)[number];

const TIPO: Record<Sancion, { nombre: string; varias: string; la: string }> = {
  amonestacion: { nombre: "Amonestación", varias: "Amonestaciones", la: "la amonestación" },
  multa: { nombre: "Multa", varias: "Multas", la: "la multa" },
  retencion: { nombre: "Retención del estado de pago", varias: "Retenciones", la: "la retención" },
};

const VOLVER = "/propuestas";
const TARJETA = "rounded-bloque border border-borde bg-superficie";

// El mes que cierra una retención viene en el evento que la originó.
const periodoDe = (evento: { datos: unknown } | null): string | null => {
  const periodo = (evento?.datos as { periodo?: unknown } | null)?.periodo;
  return typeof periodo === "string" && /^\d{4}-\d{2}$/.test(periodo) ? periodo : null;
};

/** El agente escribe el fundamento y, cuando hay monto, un bloque «Cálculo:» aparte. */
function Fundamento({ texto }: { texto: string }) {
  const [razon, calculo] = texto.split(/\n+Cálculo:\s*\n?/);
  return (
    <>
      <p className="max-w-[72ch] whitespace-pre-line">{razon?.trim()}</p>
      {calculo && (
        <div className="mt-3 max-w-[72ch] rounded-fila bg-hundido px-4 py-3 text-15">
          <p className="font-medium">Cómo se calculó</p>
          <p className="mt-1 whitespace-pre-line text-texto-suave">{calculo.trim()}</p>
        </div>
      )}
    </>
  );
}

export default async function Sanciones({ searchParams }: PageProps<"/propuestas">) {
  const sesion = await exigirUsuario("administrador_obra", "administrativo_obra", "contratista");
  const { rol } = sesion.quien;
  const esContratista = rol === "contratista";
  const decide = puede(sesion.quien, "decidir_sancion");
  const ver = alcance(sesion.quien);
  const { falla } = await searchParams;
  const mensaje = typeof falla === "string" && falla in FALLAS ? FALLAS[falla as Falla] : null;

  const [propuestas, contratos, avisos] = await Promise.all([
    db.propuesta.findMany({
      where: { AND: [ver.propuestas, { tipo: { in: [...SANCIONES] } }] },
      orderBy: { creadaEn: "desc" },
      include: {
        contratoMarco: { include: { contratista: true } },
        asignacion: { include: { trabajador: true } },
        decididaPor: { select: { nombre: true } },
        evento: { select: { datos: true } },
      },
    }),
    db.contratoMarco.findMany({ where: ver.contratosMarco, orderBy: { creadoEn: "asc" }, include: { contratista: true, obra: { select: { nombre: true } } } }),
    db.aviso.findMany({
      where: ver.avisos,
      orderBy: { creadoEn: "desc" },
      select: {
        id: true,
        paraEmpresaId: true,
        obraId: true,
        asunto: true,
        texto: true,
        creadoEn: true,
        leidoEn: true,
        asignacionId: true,
        asignacion: { select: { trabajador: { select: { nombre: true } } } },
      },
    }),
  ]);

  const pendientes = propuestas.filter(({ estado }) => estado === "pendiente");
  const decididas = propuestas.filter(({ estado }) => estado !== "pendiente");
  const titulo = (p: (typeof propuestas)[number]) =>
    `${TIPO[p.tipo as Sancion].nombre}${esContratista || !p.contratoMarco ? "" : ` a ${p.contratoMarco.contratista.razonSocial}`}`;
  const origen = (p: (typeof propuestas)[number]) => (
    <>
      {p.asignacion && (
        <>
          Por{" "}
          <Link href={`/legajo/${p.asignacion.id}`} className={enlace}>
            {p.asignacion.trabajador.nombre}
          </Link>
          .{" "}
        </>
      )}
      La propuso el agente el {momentoCorto(p.creadaEn)}.
    </>
  );

  const aprobadas = propuestas.filter(({ estado }) => estado === "aprobada");
  const enPlata = aprobadas.reduce((total, { monto }) => total + (monto ?? 0), 0);
  // Lo que acumula el contratista, de menos a más grave.
  const escalera = [
    { nombre: "Avisos del agente", cuantas: avisos.length, monto: 0 },
    ...SANCIONES.map((tipo) => {
      const deEste = aprobadas.filter((p) => p.tipo === tipo);
      return { nombre: TIPO[tipo].varias, cuantas: deEste.length, monto: deEste.reduce((total, p) => total + (p.monto ?? 0), 0) };
    }),
  ];
  const masGrave = escalera.findLastIndex(({ cuantas }) => cuantas > 0);

  return (
    <Marco sesion={sesion} lienzo>
      <Encabezado
        titulo="Sanciones"
        estado={
          esContratista
            ? "Lo que la constructora aprobó para tus contratos. El agente las propone con su fundamento; las decide una persona."
            : `El agente las propone con su fundamento y su cálculo. ${
                decide ? "Tú decides: nada se aplica solo." : "Las decide el administrador de obra: nada se aplica solo."
              }`
        }
      />

      {mensaje && (
        <Aviso tono="mal" className="mt-6">
          {mensaje}
        </Aviso>
      )}

      {esContratista && (
        <>
          <section
            className={cx(
              TARJETA,
              "relative mt-6 overflow-hidden px-5 py-4 before:absolute before:inset-y-0 before:left-0 before:w-[3px]",
              aprobadas.length > 0 ? "before:bg-mal" : "before:bg-bien",
            )}
          >
            <h2 className="flex items-baseline gap-2.5 text-22 font-medium text-balance">
              <span aria-hidden className={cx("size-2.5 shrink-0 -translate-y-0.5 rounded-full", aprobadas.length > 0 ? "bg-mal" : "bg-bien")} />
              {aprobadas.length === 0
                ? "No tienes sanciones"
                : enPlata > 0
                  ? `Tienes ${pesos(enPlata)} en sanciones aprobadas`
                  : `Tienes ${cuantos(aprobadas.length, "sanción aprobada", "sanciones aprobadas")}`}
            </h2>
            <p className="mt-1 max-w-[80ch] text-texto-suave">
              {aprobadas.length === 0
                ? "Si la constructora aprueba una, aparece aquí con su fundamento y con lo que hay que corregir."
                : "Cada una dice por qué se aprobó y qué papel la originó. La plataforma no descuenta nada: eso lo hace la constructora en el estado de pago."}
            </p>
          </section>

          <section aria-label="Lo que acumulas" className={cx(TARJETA, "@container mt-4 overflow-hidden")}>
            <ol className="grid grid-cols-2 gap-px bg-borde @3xl:grid-cols-4">
              {escalera.map(({ nombre, cuantas, monto }, indice) => (
                <li
                  key={nombre}
                  className={cx(
"bg-superficie px-5 py-4", cuantas === 0 && "text-texto-tenue"
                  )}
                >
                  <p className="flex items-center gap-2 text-13 text-texto-suave">
                    <span
                      aria-hidden
                      className={cx(
                        "size-2 rounded-full",
                        cuantas === 0 ? "border-[1.5px] border-borde-fuerte" : indice === masGrave && indice > 0 ? "bg-mal" : "bg-ojo",
                      )}
                    />
                    {nombre}
                  </p>
                  <p className="mt-1 text-22 font-medium tabular-nums">
                    {cuantas}
                    {monto > 0 && <span className="ml-2 text-15 font-normal text-texto-suave">{pesos(monto)}</span>}
                  </p>
                </li>
              ))}
            </ol>
            <p className="border-t border-borde px-5 py-2.5 text-13 text-texto-suave">
              De menos a más grave. Los avisos del agente no son sanciones: son lo que conviene corregir antes de llegar a una.
            </p>
          </section>

          {avisos.length > 0 && (
            <Tarjeta
              id="avisos"
              titulo="Avisos del agente"
              punto="bg-ojo"
              cuenta={avisos.length}
              detalle="Lo que el agente te pidió corregir. Si sigue sin respuesta, puede terminar en una sanción."
              accion={
                <Link href="/alertas" className={cx(enlace, "shrink-0 text-15")}>
                  Ver todos
                </Link>
              }
              className="mt-4"
            >
              <ul>
                {avisos.slice(0, 5).map((aviso) => (
                  <li
                    key={aviso.id}
                    className="grid gap-x-6 gap-y-2 border-b border-borde py-3 last:border-b-0 @3xl:grid-cols-[minmax(0,1fr)_auto] @3xl:items-start"
                  >
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-x-2 text-13 text-texto-tenue">
                        {!aviso.leidoEn && <span aria-hidden className="size-2 shrink-0 rounded-full bg-primario" />}
                        {momentoCorto(aviso.creadoEn)}
                        {!aviso.leidoEn && <span className="sr-only"> (sin leer)</span>}
                      </p>
                      <p className={cx("mt-0.5", !aviso.leidoEn && "font-medium")}>{aviso.asunto}</p>
                      <p className="mt-0.5 line-clamp-2 max-w-[80ch] text-15 text-texto-suave">{aviso.texto}</p>
                    </div>
                    {aviso.asignacionId && (
                      <Link href={`/legajo/${aviso.asignacionId}`} className={boton("secundario", "chico")}>
                        {aviso.asignacion ? `Abrir la carpeta de ${aviso.asignacion.trabajador.nombre.split(" ")[0]}` : "Abrir su carpeta"}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </Tarjeta>
          )}
        </>
      )}

      {!esContratista && (
        <section className="mt-6">
          <h2 className="flex items-baseline gap-2.5 text-16 font-medium">
            Esperan una decisión
            {pendientes.length > 0 && <span className="text-13 font-normal text-texto-tenue tabular-nums">{pendientes.length}</span>}
          </h2>
          {pendientes.length === 0 ? (
            <p className={cx(TARJETA, "mt-3 px-5 py-4 text-texto-suave")}>Ninguna. Cuando el agente proponga una sanción, aparece aquí.</p>
          ) : (
            <ul className="mt-3 space-y-4">
              {pendientes.map((p) => {
                const { la } = TIPO[p.tipo as Sancion];
                const aQuien = p.contratoMarco?.contratista.razonSocial ?? "el contratista";
                return (
                  <li
                    key={p.id}
                    className={cx(TARJETA, "relative overflow-hidden p-5 before:absolute before:inset-y-0 before:left-0 before:w-[3px] before:bg-ojo")}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-2">
                      <div className="min-w-0">
                        <h3 className="text-19 font-medium">{titulo(p)}</h3>
                        <p className="mt-0.5 text-15 text-texto-suave">{origen(p)}</p>
                      </div>
                      {p.monto != null && <p className="text-28 font-medium tabular-nums">{pesos(p.monto)}</p>}
                    </div>
                    <div className="mt-4">
                      <Fundamento texto={p.fundamento} />
                    </div>
                    {decide ? (
                      <div className="mt-5 flex flex-wrap items-center gap-2">
                        <Dialogo
                          abrir="Aprobar"
                          variante="principal"
                          titulo={`Aprobar ${la} a ${aQuien}`}
                          descripcion="Se anota quién decidió y cuándo, y el contratista la ve de inmediato. La plataforma no descuenta ni paga nada: eso se hace fuera."
                        >
                          <form action={decidirSancion.bind(null, p.id, "aprobada")} className="space-y-5">
                            <input type="hidden" name="volver" value={VOLVER} />
                            {p.monto != null && (
                              <>
                                <label className={rotulo}>
                                  Monto a aplicar, en pesos
                                  <input name="monto" inputMode="numeric" defaultValue={p.monto} className={campo} />
                                </label>
                                <label className={rotulo}>
                                  Si cambias el monto que propuso el agente, por qué
                                  <textarea name="motivo" rows={2} className={areaDeTexto} />
                                </label>
                              </>
                            )}
                            <BotonDeEnvio className={boton("principal")}>Aprobar {la}</BotonDeEnvio>
                          </form>
                        </Dialogo>
                        <Dialogo
                          abrir="Rechazar"
                          titulo={`Rechazar ${la} a ${aQuien}`}
                          descripcion="El motivo queda en la bitácora. El contratista no ve las propuestas rechazadas."
                        >
                          <form action={decidirSancion.bind(null, p.id, "rechazada")} className="space-y-5">
                            <input type="hidden" name="volver" value={VOLVER} />
                            <label className={rotulo}>
                              Por qué la rechazas
                              <textarea name="motivo" required minLength={15} rows={3} className={areaDeTexto} />
                            </label>
                            <BotonDeEnvio className={boton("peligro")}>Rechazar {la}</BotonDeEnvio>
                          </form>
                        </Dialogo>
                      </div>
                    ) : (
                      <p className="mt-4 text-15 text-texto-suave">La decide el administrador de obra.</p>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}

      <div className="mt-4">
        <Tarjeta id="decididas" titulo={esContratista ? "Aprobadas" : "Ya decididas"} cuenta={decididas.length}>
          {decididas.length === 0 ? (
            <p className="pb-3 text-texto-suave">
              {esContratista ? "Ninguna. Si la constructora aprueba una, aparece aquí con su fundamento." : "Todavía no se ha decidido ninguna."}
            </p>
          ) : (
            <ul>
              {decididas.map((p) => {
                const periodo = p.tipo === "retencion" ? periodoDe(p.evento) : null;
                return (
                  <li key={p.id} className="border-b border-borde py-4 last:border-b-0">
                    <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-1">
                      <div className="min-w-0">
                        <h3 className="flex flex-wrap items-center gap-x-3 gap-y-1 font-medium">
                          {titulo(p)}
                          {esContratista ? (
                            <span className="inline-flex h-6 items-center rounded-full bg-mal px-2.5 text-13 font-medium text-white">Aprobada</span>
                          ) : (
                            <Estado punto={p.estado === "aprobada" ? "bg-mal" : "border-[1.5px] border-texto-tenue"}>
                              {p.estado === "aprobada" ? "Aprobada" : "Rechazada"}
                            </Estado>
                          )}
                        </h3>
                        <p className="mt-0.5 max-w-[72ch] text-15 text-texto-suave">
                          {origen(p)}{" "}
                          {p.decididaEn &&
                            `${p.estado === "aprobada" ? "La aprobó" : "La rechazó"} ${p.decididaPor?.nombre ?? "la constructora"} el ${momentoCorto(p.decididaEn)}.`}
                          {p.estado === "rechazada" && p.motivoDecision ? ` «${p.motivoDecision}»` : ""}
                        </p>
                      </div>
                      {p.monto != null && <p className="text-22 font-medium tabular-nums">{pesos(p.monto)}</p>}
                    </div>
                    {esContratista && periodo && (
                      <div className="mt-3 flex max-w-[72ch] flex-wrap items-center justify-between gap-x-6 gap-y-2 rounded-fila bg-primario-suave px-4 py-3">
                        <p>
                          <span className="block text-13 font-medium text-primario">Cómo se corrige</span>
                          Entrega los papeles corregidos de {nombreDelMes(periodo)}: el agente vuelve a cruzar el mes.
                        </p>
                        <Link href={`/contratista/cierre?periodo=${periodo}`} className={boton("principal", "chico")}>
                          Ir al cierre de {nombreDelMes(periodo).split(" ")[0]}
                        </Link>
                      </div>
                    )}
                    <details className="group mt-2">
                      <summary className={cx(enlace, "inline-flex min-h-10 cursor-pointer list-none items-center text-15 [&::-webkit-details-marker]:hidden")}>
                        <span className="group-open:hidden">Ver el fundamento</span>
                        <span className="hidden group-open:inline">Ocultar el fundamento</span>
                      </summary>
                      <div className="mt-1 text-15">
                        <Fundamento texto={p.fundamento} />
                      </div>
                    </details>
                  </li>
                );
              })}
            </ul>
          )}
        </Tarjeta>
      </div>

      {!esContratista && contratos.length > 0 && (
        <div className="mt-4">
          <Tarjeta
            id="por-contratista"
            titulo="Por contratista"
            detalle="Lo que acumula cada uno, de menos a más grave. Sirve para decidir; la plataforma no aplica ningún paso sola."
          >
          <ul>
            {contratos
              .map((contrato) => {
                const suyas = propuestas.filter((p) => p.contratoMarcoId === contrato.id && p.estado !== "rechazada");
                const enviados = avisos.filter(({ paraEmpresaId, obraId }) => paraEmpresaId === contrato.contratistaId && obraId === contrato.obraId).length;
                // Solo lo que hay; lo que no hay se dice junto, al final.
                const tiene = [enviados > 0 && cuantos(enviados, "aviso del agente", "avisos del agente")];
                const noTiene = [enviados === 0 && "avisos"];
                for (const tipo of SANCIONES) {
                  const deEste = suyas.filter((p) => p.tipo === tipo);
                  const varias = TIPO[tipo].varias.toLowerCase();
                  if (deEste.length === 0) {
                    noTiene.push(varias);
                    continue;
                  }
                  const porDecidir = deEste.filter((p) => p.estado === "pendiente").length;
                  const monto = deEste.reduce((suma, p) => suma + (p.estado === "aprobada" ? (p.monto ?? 0) : 0), 0);
                  tiene.push(
                    `${cuantos(deEste.length, tipo === "retencion" ? "retención" : TIPO[tipo].nombre.toLowerCase(), varias)}${
                      monto > 0 ? ` por ${pesos(monto)}` : ""
                    }${porDecidir > 0 ? ` (${porDecidir === deEste.length ? "por decidir" : `${porDecidir} por decidir`})` : ""}`,
                  );
                }
                return { contrato, tiene: tiene.filter(Boolean) as string[], noTiene: noTiene.filter(Boolean) as string[] };
              })
              .toSorted((a, b) => b.tiene.length - a.tiene.length)
              .map(({ contrato, tiene, noTiene }) => (
                <li key={contrato.id} className="flex flex-wrap items-baseline gap-x-6 gap-y-0.5 border-b border-borde py-3 last:border-b-0">
                  <span className="basis-64 font-medium">
                    {contrato.contratista.razonSocial}
                    <span className="font-normal text-texto-suave">, {contrato.obra.nombre}</span>
                  </span>
                  <span className="min-w-0 flex-1 basis-72 text-15">
                    {tiene.length > 0 && `${enumerar(tiene, tiene.length)}. `}
                    {noTiene.length > 0 && <span className="text-texto-tenue">Sin {noTiene.join(", ").replace(/, ([^,]*)$/, " ni $1")}.</span>}
                  </span>
                </li>
              ))}
          </ul>
          </Tarjeta>
        </div>
      )}
    </Marco>
  );
}
