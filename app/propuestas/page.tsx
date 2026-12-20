import Link from "next/link";
import { boton, cx, enlace } from "@/app/_ui/estilos";
import { cuantos, momentoCorto } from "@/app/_ui/formato";
import { Marco } from "@/app/_ui/Marco";
import { Aviso, Encabezado } from "@/app/_ui/Pagina";
import { Tarjeta } from "@/app/_ui/Tarjeta";
import { db } from "@/lib/db";
import { revisarMontos } from "@/lib/mes/respaldo";
import { alcance, puede } from "@/lib/permisos";
import { nombreDelMes, pesos } from "@/lib/reglas";
import { loQueEstaEnJuego, sueldoPromedio, type EnJuego } from "@/lib/reglas/no-retener";
import { exigirUsuario } from "@/lib/sesion";
import { BandejaDeSanciones, type RespaldoAlAprobar } from "./Bandeja";
import { FALLAS, type Falla } from "./fallas";
import { Fundamento, SANCIONES, TIPO, type Sancion } from "./sancion";

const TARJETA = "rounded-bloque border border-borde bg-superficie";

// El mes que cierra una retención viene en el evento que la originó.
const periodoDe = (evento: { datos: unknown } | null): string | null => {
  const periodo = (evento?.datos as { periodo?: unknown } | null)?.periodo;
  return typeof periodo === "string" && /^\d{4}-\d{2}$/.test(periodo) ? periodo : null;
};

export default async function Sanciones({ searchParams }: PageProps<"/propuestas">) {
  const sesion = await exigirUsuario("administrador_obra", "administrativo_obra", "contratista");
  const { rol } = sesion.quien;
  const ver = alcance(sesion.quien);
  const { falla, sancion } = await searchParams;
  const mensaje = typeof falla === "string" && falla in FALLAS ? FALLAS[falla as Falla] : null;

  const [propuestas, contratos, avisos] = await Promise.all([
    db.propuesta.findMany({
      where: { AND: [ver.propuestas, { tipo: { in: [...SANCIONES] } }] },
      orderBy: { creadaEn: "desc" },
      include: {
        contratoMarco: { include: { contratista: true } },
        asignacion: { include: { trabajador: true } },
        decididaPor: { select: { nombre: true } },
        evento: { select: { tipo: true, datos: true } },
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

  if (rol !== "contratista") {
    const decide = puede(sesion.quien, "decidir_sancion");
    const retenciones = propuestas.filter((p) => decide && p.tipo === "retencion" && p.estado !== "rechazada" && p.monto && p.contratoMarcoId);
    const [revisiones, alAprobar, asignaciones] = await Promise.all([
      revisarMontos(propuestas.filter(({ estado }) => estado === "pendiente"), ver),
      db.bitacora.findMany({ where: { AND: [ver.bitacora, { accion: "aprobar_sancion" }] }, select: { entrada: true } }),
      // Solo quienes ya entraron a trabajar, igual que en /riesgo, para que las cifras sean las mismas.
      db.asignacion.findMany({
        where: { AND: [ver.asignaciones, { ingreso: "aprobado", contratoMarcoId: { in: retenciones.map((p) => p.contratoMarcoId!) } }] },
        select: { contratoMarcoId: true, sueldo: true },
      }),
    ]);
    const enJuego = new Map<string, EnJuego>();
    for (const { id, monto, contratoMarcoId } of retenciones) {
      const suyas = asignaciones.filter((a) => a.contratoMarcoId === contratoMarcoId);
      const cuenta = loQueEstaEnJuego({ deuda: monto!, trabajadores: suyas.length, sueldoMensual: sueldoPromedio(suyas.map(({ sueldo }) => sueldo)).monto });
      if (cuenta) enJuego.set(id, cuenta);
    }
    // De lo ya aprobado vale lo que se revisó ese día, no lo que dirían hoy los papeles.
    const respaldos = new Map<string, RespaldoAlAprobar>();
    for (const { entrada } of alAprobar) {
      const { propuestaId, respaldo } = (entrada ?? {}) as { propuestaId?: string; respaldo?: RespaldoAlAprobar };
      if (propuestaId && respaldo) respaldos.set(propuestaId, respaldo);
    }
    return (
      <Marco sesion={sesion} lienzo>
        <BandejaDeSanciones
          propuestas={propuestas}
          contratos={contratos}
          avisos={avisos}
          revisiones={revisiones}
          respaldos={respaldos}
          pedida={typeof sancion === "string" ? sancion : null}
          enJuego={enJuego}
          decide={decide}
          mensaje={mensaje}
        />
      </Marco>
    );
  }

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
        estado="Lo que la constructora aprobó para tus contratos. El agente las propone con su fundamento; las decide una persona."
      />

      {mensaje && (
        <Aviso tono="mal" className="mt-6">
          {mensaje}
        </Aviso>
      )}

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

      <div className="mt-4">
        <Tarjeta id="decididas" titulo="Aprobadas" cuenta={aprobadas.length}>
          {aprobadas.length === 0 ? (
            <p className="pb-3 text-texto-suave">
              Ninguna. Si la constructora aprueba una, aparece aquí con su fundamento.
            </p>
          ) : (
            <ul>
              {aprobadas.map((p) => {
                const periodo = p.tipo === "retencion" ? periodoDe(p.evento) : null;
                return (
                  <li key={p.id} className="border-b border-borde py-4 last:border-b-0">
                    <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-1">
                      <div className="min-w-0">
                        <h3 className="flex flex-wrap items-center gap-x-3 gap-y-1 font-medium">
                          {TIPO[p.tipo as Sancion].nombre}
                          <span className="inline-flex h-6 items-center rounded-full bg-mal px-2.5 text-13 font-medium text-white">Aprobada</span>
                        </h3>
                        <p className="mt-0.5 max-w-[72ch] text-15 text-texto-suave">
                          {origen(p)}{" "}
                          {p.decididaEn && `La aprobó ${p.decididaPor?.nombre ?? "la constructora"} el ${momentoCorto(p.decididaEn)}.`}
                        </p>
                      </div>
                      {p.monto != null && <p className="text-22 font-medium tabular-nums">{pesos(p.monto)}</p>}
                    </div>
                    {periodo && (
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
                        <Fundamento texto={p.fundamento} aprobado={p.monto} />
                      </div>
                    </details>
                  </li>
                );
              })}
            </ul>
          )}
        </Tarjeta>
      </div>
    </Marco>
  );
}
