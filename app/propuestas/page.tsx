import Link from "next/link";
import { Dialogo } from "@/app/_ui/Dialogo";
import { areaDeTexto, boton, campo, cx, enlace, rotulo } from "@/app/_ui/estilos";
import { cuantos, momentoCorto } from "@/app/_ui/formato";
import { Marco } from "@/app/_ui/Marco";
import { Aviso, Encabezado, Vacio } from "@/app/_ui/Pagina";
import { Estado } from "@/app/_ui/Veredicto";
import { db } from "@/lib/db";
import { alcance, puede } from "@/lib/permisos";
import { pesos } from "@/lib/reglas";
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
      },
    }),
    db.contratoMarco.findMany({ where: ver.contratosMarco, orderBy: { creadoEn: "asc" }, include: { contratista: true } }),
    db.aviso.findMany({ where: ver.avisos, select: { paraEmpresaId: true } }),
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

  return (
    <Marco sesion={sesion}>
      <Encabezado
        titulo="Sanciones"
        estado={
          esContratista
            ? "Las sanciones que la constructora aprobó para tus contratos, con su fundamento."
            : `El agente las propone con su fundamento y su cálculo. ${
                decide ? "Tú decides: nada se aplica solo." : "Las decide el administrador de obra: nada se aplica solo."
              }`
        }
      />

      {mensaje && (
        <Aviso tono="mal" className="mt-7">
          {mensaje}
        </Aviso>
      )}

      {!esContratista && (
        <section className="mt-8">
          <h2 className="flex items-baseline gap-2.5 text-19 font-medium">
            Esperan una decisión
            {pendientes.length > 0 && <span className="text-15 font-normal text-texto-tenue tabular-nums">{pendientes.length}</span>}
          </h2>
          {pendientes.length === 0 ? (
            <p className="mt-1 text-texto-suave">Ninguna. Cuando el agente proponga una sanción, aparece aquí.</p>
          ) : (
            <ul className="mt-3 space-y-4">
              {pendientes.map((p) => {
                const { la } = TIPO[p.tipo as Sancion];
                const aQuien = p.contratoMarco?.contratista.razonSocial ?? "el contratista";
                return (
                  <li key={p.id} className="rounded-bloque border border-borde-fuerte p-5">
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
                          descripcion="La decisión queda registrada a tu nombre y el contratista la ve de inmediato. La plataforma no descuenta ni paga nada: eso se hace fuera."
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
                            <button className={boton("principal")}>Aprobar {la}</button>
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
                            <button className={boton("peligro")}>Rechazar {la}</button>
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

      <section className="mt-10">
        <h2 className="text-19 font-medium">{esContratista ? "Aprobadas" : "Ya decididas"}</h2>
        {decididas.length === 0 ? (
          esContratista ? (
            <div className="mt-3">
              <Vacio>No tienes sanciones. Si la constructora aprueba una, aparece aquí con su fundamento.</Vacio>
            </div>
          ) : (
            <p className="mt-1 text-texto-suave">Todavía no se ha decidido ninguna.</p>
          )
        ) : (
          <ul className="mt-2 border-y border-borde">
            {decididas.map((p) => (
              <li key={p.id} className="border-b border-borde py-4 last:border-b-0">
                <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1">
                  <h3 className="font-medium">
                    {titulo(p)}
                    {p.monto != null && <span className="ml-3 tabular-nums">{pesos(p.monto)}</span>}
                  </h3>
                  <Estado punto={p.estado === "aprobada" ? "bg-mal" : "border-[1.5px] border-texto-tenue"}>
                    {p.estado === "aprobada" ? "Aprobada" : "Rechazada"}
                  </Estado>
                </div>
                <p className="mt-0.5 text-15 text-texto-suave">
                  {origen(p)}{" "}
                  {p.decididaEn &&
                    `${p.estado === "aprobada" ? "La aprobó" : "La rechazó"} ${p.decididaPor?.nombre ?? "la constructora"} el ${momentoCorto(p.decididaEn)}.`}
                  {p.estado === "rechazada" && p.motivoDecision ? ` «${p.motivoDecision}»` : ""}
                </p>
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
            ))}
          </ul>
        )}
      </section>

      {!esContratista && contratos.length > 0 && (
        <section className="@container mt-10">
          <h2 className="text-19 font-medium">Por contratista</h2>
          <p className="mt-0.5 max-w-[72ch] text-15 text-texto-suave">
            Lo que acumula cada uno, de menos a más grave. Sirve para decidir; la plataforma no aplica ningún paso sola.
          </p>
          <div role="table" className="mt-3 border-y border-borde">
            {contratos.map((contrato) => {
              const suyas = propuestas.filter((p) => p.contratoMarcoId === contrato.id && p.estado !== "rechazada");
              const enviados = avisos.filter(({ paraEmpresaId }) => paraEmpresaId === contrato.contratistaId).length;
              return (
                <div
                  key={contrato.id}
                  role="row"
                  className="grid gap-x-6 gap-y-1 border-b border-borde py-3.5 last:border-b-0 @3xl:grid-cols-[minmax(0,1.4fr)_repeat(4,minmax(0,1fr))]"
                >
                  <span role="cell" className="font-medium">
                    {contrato.contratista.razonSocial}
                  </span>
                  <span role="cell" className="text-15 text-texto-suave">
                    {enviados === 0 ? "Sin avisos" : cuantos(enviados, "aviso del agente", "avisos del agente")}
                  </span>
                  {SANCIONES.map((tipo) => {
                    const deEste = suyas.filter((p) => p.tipo === tipo);
                    const porDecidir = deEste.filter((p) => p.estado === "pendiente").length;
                    const monto = deEste.reduce((suma, p) => suma + (p.estado === "aprobada" ? (p.monto ?? 0) : 0), 0);
                    return (
                      <span key={tipo} role="cell" className={cx("text-15", deEste.length === 0 ? "text-texto-tenue" : "text-texto")}>
                        {deEste.length === 0
                          ? `Sin ${TIPO[tipo].varias.toLowerCase()}`
                          : `${cuantos(deEste.length, tipo === "retencion" ? "retención" : TIPO[tipo].nombre.toLowerCase(), TIPO[tipo].varias.toLowerCase())}${
                              monto > 0 ? `, ${pesos(monto)}` : ""
                            }${porDecidir > 0 ? `, ${porDecidir === deEste.length ? "por decidir" : `${porDecidir} por decidir`}` : ""}`}
                      </span>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </Marco>
  );
}
