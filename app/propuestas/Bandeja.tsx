import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { BotonDeEnvio } from "@/app/_ui/BotonDeEnvio";
import { Campos } from "@/app/_ui/CamposDeFicha";
import { Dialogo } from "@/app/_ui/Dialogo";
import { areaDeTexto, boton, cx, enlace, rotulo } from "@/app/_ui/estilos";
import { cuantos, diaCorto, momentoCorto } from "@/app/_ui/formato";
import { Aviso, Encabezado, enumerar } from "@/app/_ui/Pagina";
import { TARJETA } from "@/app/_ui/Tarjeta";
import type { Prisma } from "@/prisma/generated/client";
import type { RevisionConOrigen } from "@/lib/mes/respaldo";
import { leerCalculo, pesos, type RevisionDelMonto } from "@/lib/reglas";
import { aproximado, type EnJuego } from "@/lib/reglas/no-retener";
import { Aplicar } from "./Aplicar";
import { decidirSancion } from "./acciones";
import { Calculo, Respaldo } from "./Respaldo";
import { Fundamento, SANCIONES, TIPO, type Sancion } from "./sancion";

type Propuesta = Prisma.PropuestaGetPayload<{
  include: { contratoMarco: { include: { contratista: true } }; asignacion: { include: { trabajador: true } }; decididaPor: { select: { nombre: true } } };
}>;
type Contrato = Prisma.ContratoMarcoGetPayload<{ include: { contratista: true; obra: { select: { nombre: true } } } }>;
type AvisoEnviado = { id: string; paraEmpresaId: string | null; obraId: string | null; asignacionId: string | null; asunto: string; creadoEn: Date };

export type RespaldoAlAprobar = Pick<RevisionDelMonto, "estado" | "titulo" | "que" | "tope" | "puntos">;

const ESTADO = {
  pendiente: { nombre: "Por decidir", punto: "bg-ojo", sello: "bg-ojo-suave text-texto", barra: "before:bg-ojo" },
  aprobada: { nombre: "Aprobada", punto: "bg-mal", sello: "bg-mal text-white", barra: "before:bg-mal" },
  rechazada: { nombre: "Rechazada", punto: "border-[1.5px] border-texto-tenue", sello: "bg-hundido text-texto", barra: "before:bg-borde-fuerte" },
} as const;

/** Lo que acumula un contratista en una obra, de menos a más grave: lo que tiene y, junto al final, lo que no. */
function acumulado(contrato: Contrato, propuestas: Propuesta[], avisos: AvisoEnviado[]) {
  const enviados = avisos.filter(({ paraEmpresaId, obraId }) => paraEmpresaId === contrato.contratistaId && obraId === contrato.obraId).length;
  const tiene = enviados > 0 ? [cuantos(enviados, "aviso del agente", "avisos del agente")] : [];
  const noTiene = enviados === 0 ? ["avisos"] : [];
  for (const tipo of SANCIONES) {
    const deEste = propuestas.filter((p) => p.contratoMarcoId === contrato.id && p.tipo === tipo && p.estado !== "rechazada");
    const varias = TIPO[tipo].varias.toLowerCase();
    if (deEste.length === 0) {
      noTiene.push(varias);
      continue;
    }
    const porDecidir = deEste.filter(({ estado }) => estado === "pendiente").length;
    const monto = deEste.reduce((suma, p) => suma + (p.estado === "aprobada" ? (p.monto ?? 0) : 0), 0);
    tiene.push(
      `${cuantos(deEste.length, tipo === "retencion" ? "retención" : TIPO[tipo].nombre.toLowerCase(), varias)}${
        monto > 0 ? ` por ${pesos(monto)}` : ""
      }${porDecidir > 0 ? ` (${porDecidir === deEste.length ? "por decidir" : `${porDecidir} por decidir`})` : ""}`,
    );
  }
  return {
    cuantas: tiene.length,
    texto: [
      tiene.length > 0 && `${enumerar(tiene, tiene.length)}.`,
      noTiene.length > 0 && `Sin ${noTiene.join(", ").replace(/, ([^,]*)$/, " ni $1")}.`,
    ]
      .filter(Boolean)
      .join(" "),
  };
}

function Decidir({ p, aQuien, volver, revision }: { p: Propuesta; aQuien: string; volver: string; revision?: RevisionConOrigen }) {
  const { la } = TIPO[p.tipo as Sancion];
  const conMonto = p.tipo !== "amonestacion" && revision?.limite != null;
  const frenada = p.tipo !== "amonestacion" && !conMonto;
  const aprobar = decidirSancion.bind(null, p.id, "aprobada");
  return (
    <div className="space-y-3 border-t border-borde px-5 pt-4">
      {conMonto && <Aplicar aprobar={aprobar} volver={volver} tope={revision.tope} limite={revision.limite!} propuesto={p.monto ?? 0} la={la} />}
      {frenada && <p className="max-w-[72ch] font-medium">No se puede aprobar mientras no se corrija lo que falta.</p>}
      <div className="flex flex-wrap items-center gap-2">
        {!conMonto && !frenada && (
          <Dialogo
            abrir="Aprobar"
            variante="principal"
            titulo={`Aprobar ${la} a ${aQuien}`}
            descripcion="Se anota quién decidió y cuándo, y el contratista la ve de inmediato. La plataforma no descuenta ni paga nada: eso se hace fuera."
          >
            <form action={aprobar}>
              <input type="hidden" name="volver" value={volver} />
              <BotonDeEnvio className={boton("principal")}>Aprobar {la}</BotonDeEnvio>
            </form>
          </Dialogo>
        )}
        <Dialogo
          abrir="Rechazar"
          titulo={`Rechazar ${la} a ${aQuien}`}
          descripcion="El motivo queda en la bitácora. El contratista no ve las propuestas rechazadas."
        >
          <form action={decidirSancion.bind(null, p.id, "rechazada")} className="space-y-5">
            <input type="hidden" name="volver" value={volver} />
            <label className={rotulo}>
              Por qué la rechazas
              <textarea name="motivo" required minLength={15} rows={3} className={areaDeTexto} />
            </label>
            <BotonDeEnvio className={boton("peligro")}>Rechazar {la}</BotonDeEnvio>
          </form>
        </Dialogo>
      </div>
      {conMonto && (
        <p className="text-13 text-texto-suave">Al aprobar, el contratista la ve de inmediato. La plataforma no descuenta ni paga: eso se hace fuera.</p>
      )}
    </div>
  );
}

/** Las tres cifras de una retención y lo que obliga a hacer. El detalle está en /riesgo. */
function LoQueEstaEnJuego({ cuenta, analisis, aprobada }: { cuenta: EnJuego; analisis: string; aprobada: boolean }) {
  const filas = [
    { nombre: "Si no retienes, arriesgas hasta", monto: cuenta.arriesga, color: "text-mal" },
    { nombre: "Si retienes y pagas, pones de tu bolsillo (si alcanza lo que le debes)", monto: cuenta.sinCubrir, color: "" },
    { nombre: "Te ahorras hasta", monto: cuenta.ahorra, color: "text-bien" },
  ];
  return (
    <section aria-label="La plata que está en juego" className="border-t border-borde px-5 py-4">
      <h3 className="text-13 font-medium text-texto-suave">La plata que está en juego (estimación)</h3>
      <dl className="mt-1">
        {filas.map(({ nombre, monto, color }) => (
          <div key={nombre} className="flex justify-between gap-4 border-b border-borde py-2">
            <dt>{nombre}</dt>
            <dd className={cx("shrink-0 font-medium tabular-nums", color)}>{aproximado(monto)}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 max-w-[72ch]">
        <span className="font-medium">{aprobada ? "Ahora hay que pagar." : "Si retienes, tienes que pagar."}</span> Esa plata es para los sueldos y las
        cotizaciones que debe el contratista: a cada trabajador y a sus instituciones previsionales, con comprobante.
      </p>
      <Link href={analisis} className={cx(enlace, "mt-1 inline-flex min-h-9 items-center text-15")}>
        Ver el cálculo y los juicios parecidos
      </Link>
    </section>
  );
}

/** Las sanciones para la constructora: la lista a un lado y, al otro, la elegida con todo lo que hace falta para decidirla. */
export function BandejaDeSanciones({
  propuestas,
  contratos,
  avisos,
  revisiones,
  respaldos,
  enJuego,
  pedida,
  decide,
  mensaje,
}: {
  propuestas: Propuesta[];
  contratos: Contrato[];
  avisos: AvisoEnviado[];
  /** Lo que respalda hoy a cada una por decidir. */
  revisiones: Map<string, RevisionConOrigen>;
  /** Lo que respaldaba a cada una cuando se aprobó. */
  respaldos: Map<string, RespaldoAlAprobar>;
  /** Cuánto se arriesga y cuánto se ahorra con cada retención. Solo para quien decide. */
  enJuego: Map<string, EnJuego>;
  pedida: string | null;
  decide: boolean;
  mensaje: string | null;
}) {
  const ver = (id: string) => `/propuestas?sancion=${id}`;
  const pendientes = propuestas.filter(({ estado }) => estado === "pendiente");
  const decididas = propuestas.filter(({ estado }) => estado !== "pendiente");
  // En el teléfono se ve la lista o la sanción, no las dos: sin una pedida, la lista.
  const elegida = propuestas.find(({ id }) => id === pedida);
  const abierta = elegida ?? pendientes[0];
  const contratoDe = (p: Propuesta) => contratos.find(({ id }) => id === p.contratoMarcoId);
  const lugarDe = (p: Propuesta) => [p.contratoMarco?.contratista.razonSocial, contratoDe(p)?.obra.nombre].filter(Boolean).join(", ");
  const porContratista = contratos
    .map((contrato) => ({ contrato, ...acumulado(contrato, propuestas, avisos) }))
    .toSorted((a, b) => b.cuantas - a.cuantas);

  const cabecera = "flex min-h-11 items-center justify-between gap-2 bg-hundido px-4 text-15 font-medium";
  const fila = (p: Propuesta) => (
    <li key={p.id} className="border-t border-borde first:border-t-0">
      <Link
        href={ver(p.id)}
        aria-current={p.id === abierta?.id ? "true" : undefined}
        className={cx("block px-4 py-3 transition-colors duration-150", p.id === abierta?.id ? "bg-primario-suave" : "hover:bg-hundido/60")}
      >
        <span className="flex items-baseline justify-between gap-3 font-medium">
          {TIPO[p.tipo as Sancion].nombre}
          {p.monto != null && <span className="tabular-nums">{pesos(p.monto)}</span>}
        </span>
        <span className="mt-0.5 block text-13 text-texto-suave">{lugarDe(p)}</span>
        <span className="mt-1.5 flex items-center gap-2 text-13">
          <span aria-hidden className={cx("size-2 shrink-0 rounded-full", ESTADO[p.estado].punto)} />
          {ESTADO[p.estado].nombre}
        </span>
      </Link>
    </li>
  );

  const detalle = (p: Propuesta) => {
    const aQuien = p.contratoMarco?.contratista.razonSocial ?? "el contratista";
    const contrato = contratoDe(p);
    const previos = p.asignacionId
      ? avisos
          .filter((a) => a.asignacionId === p.asignacionId && a.paraEmpresaId === p.contratoMarco?.contratistaId && a.creadoEn < p.creadaEn)
          .toSorted((a, b) => a.creadoEn.getTime() - b.creadoEn.getTime())
      : [];
    const revision = revisiones.get(p.id);
    const analisis = decide && p.tipo === "retencion" && p.contratoMarcoId ? `/riesgo?contrato=${p.contratoMarcoId}` : null;
    const alAprobar = respaldos.get(p.id);
    const { propuesto } = leerCalculo(p.fundamento);
    const { sello, nombre, barra } = ESTADO[p.estado];
    return (
      <article
        aria-labelledby="sancion-abierta"
        className={cx(TARJETA, barra, "relative overflow-hidden pb-5 before:absolute before:inset-y-0 before:left-0 before:w-[3px]")}
      >
        <header className="flex flex-wrap items-start justify-between gap-x-8 gap-y-2 px-5 pt-4">
          <div className="min-w-0">
            <span className={cx("inline-flex h-6 items-center rounded-full px-2.5 text-13 font-medium", sello)}>{nombre}</span>
            <h2 id="sancion-abierta" className="mt-2 text-22 font-medium text-balance">
              {TIPO[p.tipo as Sancion].nombre} a {aQuien}
            </h2>
            {contrato && <p className="mt-0.5 text-15 text-texto-suave">{contrato.obra.nombre}</p>}
          </div>
          {p.monto != null && (
            <p className="text-28 font-medium tabular-nums">
              {pesos(p.monto)}
              <span className="block text-13 font-normal text-texto-suave">{p.estado === "aprobada" ? "Aprobado" : "Propuesto por el agente"}</span>
            </p>
          )}
        </header>
        <div className="mt-4 border-t border-borde px-5 py-4">
          <Campos
            campos={[
              p.asignacion && {
                rotulo: "Por quién",
                valor: (
                  <Link href={`/legajo/${p.asignacion.id}`} className={enlace}>
                    {p.asignacion.trabajador.nombre}
                  </Link>
                ),
              },
              { rotulo: "Por qué", valor: <Fundamento texto={p.fundamento.replace(/\n*(Respaldo: |Lo permite ).*/g, "")} sinCalculo={revision !== undefined || p.estado === "aprobada"} /> },
              previos.length > 0 && {
                rotulo: "Avisos previos",
                valor: (
                  <ol className="space-y-1.5">
                    {previos.map((aviso) => (
                      <li key={aviso.id} className="grid grid-cols-[3.75rem_minmax(0,1fr)] gap-x-2">
                        <span className="text-13 leading-6 text-texto-tenue tabular-nums">{diaCorto(aviso.creadoEn)}</span>
                        <span>{aviso.asunto}</span>
                      </li>
                    ))}
                  </ol>
                ),
              },
              contrato && { rotulo: "Lo que acumula", valor: acumulado(contrato, propuestas, avisos).texto },
              { rotulo: "La propuso", valor: `El agente, el ${momentoCorto(p.creadaEn)}.` },
              p.decididaEn && {
                rotulo: p.estado === "aprobada" ? "La aprobó" : "La rechazó",
                valor: `${p.decididaPor?.nombre ?? "La constructora"}, el ${momentoCorto(p.decididaEn)}.`,
              },
              p.motivoDecision !== null && { rotulo: "Lo que escribió", valor: `«${p.motivoDecision}»` },
              p.estado === "pendiente" && !decide && { rotulo: "Quién decide", valor: "El administrador de obra." },
            ]}
          />
        </div>
        {analisis && enJuego.has(p.id) && <LoQueEstaEnJuego cuenta={enJuego.get(p.id)!} analisis={analisis} aprobada={p.estado === "aprobada"} />}
        {revision && <Calculo fundamento={p.fundamento} propuesto={propuesto} tope={revision.tope} origen={revision.origen} />}
        {revision && <Respaldo revision={revision} contrato={revision.origen.contrato} analisis={analisis} />}
        {p.estado === "aprobada" && <Calculo fundamento={p.fundamento} propuesto={propuesto} tope={null} aprobado={p.monto} origen={null} />}
        {alAprobar && <Respaldo revision={alAprobar} contrato={null} analisis={analisis} />}
        {p.estado === "pendiente" && decide && <Decidir key={p.id} p={p} aQuien={aQuien} volver={ver(p.id)} revision={revision} />}
      </article>
    );
  };

  return (
    <>
      <Encabezado
        titulo="Sanciones"
        estado={
          pendientes.length === 0
            ? "Ninguna por decidir."
            : `${cuantos(pendientes.length, "sanción espera", "sanciones esperan")} ${decide ? "tu decisión" : "la decisión del administrador de obra"}.`
        }
      />
      {mensaje && (
        <Aviso tono="mal" className="mt-6">
          {mensaje}
        </Aviso>
      )}
      <div className="mt-6 grid items-start gap-4 @3xl:grid-cols-[18rem_minmax(0,1fr)]">
        <nav aria-label="Lista de sanciones" className={cx(TARJETA, "min-w-0 overflow-hidden", elegida && "@max-3xl:hidden")}>
          {[
            { titulo: decide ? "Te toca decidir" : "Por decidir", suyas: pendientes },
            { titulo: "Ya decididas", suyas: decididas },
          ].map(({ titulo, suyas }) => (
            <section key={titulo} aria-label={titulo}>
              <h2 className={cabecera}>
                {titulo} <span className="tabular-nums">{suyas.length}</span>
              </h2>
              {suyas.length > 0 && <ul>{suyas.map(fila)}</ul>}
            </section>
          ))}
          {porContratista.length > 0 && (
            <details className="group/acumula border-t border-borde">
              <summary className={cx(cabecera, "cursor-pointer list-none [&::-webkit-details-marker]:hidden")}>
                Lo que acumula cada contratista
                <ChevronDown
                  aria-hidden
                  size={18}
                  strokeWidth={1.75}
                  className="shrink-0 text-texto-tenue transition-transform duration-150 group-open/acumula:rotate-180"
                />
              </summary>
              <ul>
                {porContratista.map(({ contrato, texto }) => (
                  <li key={contrato.id} className="border-t border-borde px-4 py-3 first:border-t-0">
                    <p className="font-medium">{contrato.contratista.razonSocial}</p>
                    <p className="text-13 text-texto-suave">{contrato.obra.nombre}</p>
                    <p className="mt-1 text-15">{texto}</p>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </nav>

        <div className={cx("min-w-0", !elegida && "@max-3xl:hidden")}>
          {elegida && (
            <Link href="/propuestas" className={cx(enlace, "mb-2 inline-flex min-h-11 items-center text-15 @3xl:hidden")}>
              Volver a la lista
            </Link>
          )}
          {abierta ? (
            detalle(abierta)
          ) : (
            <p className={cx(TARJETA, "px-5 py-4 text-texto-suave")}>
              No hay nada que decidir. Cuando el agente proponga una sanción, aparece aquí con su fundamento. Nada se aplica solo.
            </p>
          )}
        </div>
      </div>
    </>
  );
}
