import {
  BanknoteX,
  CalendarX,
  ChevronDown,
  ClipboardX,
  FileCheck,
  FileClock,
  FileUp,
  FileX,
  FolderOpen,
  Gavel,
  ScanText,
  UserCheck,
  UserX,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { cargarActividad, UltimoDelAgente } from "@/app/_ui/Actividad";
import { BarraConLeyenda } from "@/app/_ui/Barra";
import { Campos } from "@/app/_ui/CamposDeFicha";
import { boton, cx, enlace } from "@/app/_ui/estilos";
import { conMayuscula, cuantos, fechaCorta, hoyEnChile, momentoCorto } from "@/app/_ui/formato";
import { cargarGente, contarPor } from "@/app/_ui/Gente";
import { Marco } from "@/app/_ui/Marco";
import { Encabezado, Vacio } from "@/app/_ui/Pagina";
import { pagosDelMes } from "@/app/_ui/pagosDelMes";
import { TARJETA } from "@/app/_ui/Tarjeta";
import { aTarjeta } from "@/app/casos/tarjeta";
import { ParteDeLaManana } from "@/app/casos/Parte";
import { casosDe } from "@/lib/casos";
import { db } from "@/lib/db";
import { estadoDelDiaPorContrato } from "@/lib/dia";
import { periodoPedido } from "@/lib/mes";
import { alcance } from "@/lib/permisos";
import { fechaLarga, nombreDelMes, pesos } from "@/lib/reglas";
import type { SesionDeUsuario } from "@/lib/sesion";
import { Detenidos, EnRevision, Ficha, Grupo, PorAprobar, SinPapeles } from "./Detalle";

const TONO = { mal: "text-mal", ojo: "text-ojo", bien: "text-bien", neutro: "text-texto-tenue" } as const;

const SANCION = { amonestacion: "Amonestación", multa: "Multa", retencion: "Retención del estado de pago" } as const;

type Asunto = {
  clave: string;
  icono: LucideIcon;
  tono: keyof typeof TONO;
  cuantos: number;
  /** Dos o tres palabras: lo demás va en el detalle. */
  nombre: string;
  /** A quién se espera, cuando no le toca a quien mira. */
  espera?: string;
  /** Todo lo que hay que saber, en fichas. */
  detalle: ReactNode;
  /** La pantalla donde está el resto, si las fichas no llevan ya su propia acción. */
  ir?: { nombre: string; href: string };
};

/** Un asunto en una línea. Al tocarlo se abre con todos sus datos, ficha por ficha. */
function Fila({ asunto: { icono: Icono, tono, cuantos, nombre, espera, detalle, ir } }: { asunto: Asunto }) {
  return (
    <li className="border-b border-borde last:border-b-0">
      <details name="mi-lista" className="group/fila">
        <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3.5 px-5 py-2 hover:bg-hundido/60 [&::-webkit-details-marker]:hidden">
          <Icono aria-hidden size={20} strokeWidth={1.75} className={cx("shrink-0", TONO[tono])} />
          <span className="min-w-6 text-19 font-medium tabular-nums">{cuantos}</span>
          <span className="min-w-0 flex-1">{nombre}</span>
          {espera && <span className="text-13 text-texto-suave">{espera}</span>}
          <ChevronDown
            aria-hidden
            size={18}
            strokeWidth={1.75}
            className="shrink-0 text-texto-tenue transition-transform duration-150 group-open/fila:rotate-180"
          />
        </summary>
        {detalle}
        {ir && (
          <p className="border-t border-borde px-5 py-2">
            <Link href={ir.href} className={cx(enlace, "inline-flex min-h-9 items-center text-15 max-md:min-h-11")}>
              {ir.nombre}
            </Link>
          </p>
        )}
      </details>
    </li>
  );
}

function Seccion({ id, titulo, asuntos, vacio }: { id: string; titulo: string; asuntos: Asunto[]; vacio: string }) {
  return (
    <section aria-labelledby={id} className="mt-6">
      <h2 id={id} className="px-1 text-15 font-medium text-texto-suave">
        {titulo}
      </h2>
      <div className={cx(TARJETA, "mt-2 overflow-hidden")}>
        {asuntos.length === 0 ? (
          <p className="px-5 py-4 text-texto-suave">{vacio}</p>
        ) : (
          <ul>
            {asuntos.map((asunto) => (
              <Fila key={asunto.clave} asunto={asunto} />
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

/**
 * El inicio de las dos personas de la constructora: cuánta gente entra hoy, lo que le toca a quien
 * mira y lo que espera de otros. A la vista va cuántos son y de qué se trata; al tocar se abre todo lo
 * que hay detrás. El administrativo aprueba ingresos y sube la asistencia; las sanciones, la plata y
 * los contratos marco son del administrador.
 */
export async function MiLista({ sesion }: { sesion: SesionDeUsuario }) {
  const ver = alcance(sesion.quien);
  const administra = sesion.quien.rol === "administrador_obra";
  const periodo = periodoPedido(undefined);
  const { contratos, gente, avisos } = await cargarGente(ver);
  const [dia, sanciones, casos, pagos, hechos] = await Promise.all([
    estadoDelDiaPorContrato(ver),
    db.propuesta.findMany({
      where: { AND: [ver.propuestas, { estado: "pendiente", tipo: { in: ["amonestacion", "multa", "retencion"] } }] },
      orderBy: { creadaEn: "asc" },
      select: {
        id: true,
        tipo: true,
        monto: true,
        fundamento: true,
        creadaEn: true,
        contratoMarco: { select: { contratista: { select: { razonSocial: true } }, obra: { select: { nombre: true } } } },
        asignacion: { select: { id: true, trabajador: { select: { nombre: true } } } },
        caso: { select: { id: true } },
      },
    }),
    casosDe(sesion.quien),
    pagosDelMes(ver, contratos, periodo),
    administra ? [] : cargarActividad(ver, 150),
  ]);

  const mes = nombreDelMes(periodo);
  const cuenta = contarPor(gente);
  const de = (...cuales: (typeof gente)[number]["consecuencia"][]) => gente.filter(({ consecuencia }) => cuales.includes(consecuencia));

  // Un caso que trae una sanción ya se cuenta como sanción: no se pide dos veces la misma decisión.
  const conSancion = new Set(sanciones.flatMap(({ caso }) => (caso ? [caso.id] : [])));
  const tarjetas = await Promise.all(casos.filter(({ id }) => !conSancion.has(id)).map((caso) => aTarjeta(caso, ver)));
  const porDecidir = tarjetas.filter(({ propuesta }) => propuesta?.decide);

  const noSeCursan = pagos.filter(({ estado }) => estado.tono === "mal");
  const detenidos = noSeCursan.filter(({ vencido }) => vencido);
  const aTiempo = noSeCursan.filter(({ vencido }) => !vencido);
  const enRevision = pagos.filter(({ estado }) => estado.tono === "espera");

  const sinDocumento = contratos.filter(({ documentos }) => documentos.length === 0);
  const leidos = contratos.filter(({ documentos }) => documentos[0]?.leidoEn);
  const sinConfirmar = leidos.filter((c) => !c.reglasConfirmadasPorMandanteEn);
  const confirmaElContratista = leidos.filter((c) => c.reglasConfirmadasPorMandanteEn && !c.reglasConfirmadasPorContratistaEn);

  const seEsperan = dia.filter(({ seEspera }) => seEspera);
  const sinAsistencia = seEsperan.filter(({ asistenciaSubida }) => !asistenciaSubida);
  const sinFicha = seEsperan.filter(({ fichaCerradaEn }) => !fichaCerradaEn);

  // Solo lo que se le escribió al contratista: lo que el agente le escala a la constructora no es un aviso a él.
  const contratistaDe = new Map(contratos.map(({ id, contratistaId }) => [id, contratistaId]));
  const avisosDe = (persona: (typeof gente)[number]) =>
    avisos
      .filter(({ asignacionId, paraEmpresaId }) => asignacionId === persona.id && paraEmpresaId === contratistaDe.get(persona.contratoMarcoId))
      .map(({ creadoEn }) => creadoEn);
  const noEntran = de("no_entra");
  const lesFalta = de("falta");
  const listos = de("por_aprobar");
  const sinPapeles = de("sin_documentos");
  const leyendo = de("en_revision");

  const accion = (nombre: string, href: string, variante: "principal" | "secundario" = "secundario") => (
    <Link href={href} className={boton(variante, "chico")}>
      {nombre}
    </Link>
  );
  const fichas = (hijos: ReactNode) => <ul className="border-t border-borde">{hijos}</ul>;

  const fichaDePago = (pago: (typeof pagos)[number]) => {
    const sinCotizar = pago.personas.filter((p) => p.diasCotizados != null && p.diasCotizados < p.diasTrabajados);
    return (
      <Ficha key={pago.id} titulo={pago.contratista} bajo={pago.obra} accion={accion("Ver el cierre", pago.href)}>
        <Campos
          campos={[
            { rotulo: "Mes", valor: `${conMayuscula(mes)}.` },
            pago.faltan.length > 0 && { rotulo: "Papeles que faltan", valor: `${pago.faltan.join(", ")}.` },
            pago.papeles.length > 0 && { rotulo: "Papeles recibidos", valor: `${pago.papeles.map(({ nombre }) => nombre).join(", ")}.` },
            { rotulo: "Plazo de entrega", valor: `${pago.vencido ? "Venció" : "Vence"} el ${fechaLarga(pago.limite)}.` },
            {
              rotulo: "Días sin cotizar",
              valor:
                pago.personas.length === 0
                  ? "Nadie registra días trabajados ese mes."
                  : sinCotizar.length === 0
                    ? `Ninguno, de ${cuantos(pago.personas.length, "persona", "personas")} que trabajaron.`
                    : sinCotizar.map((p) => (
                        <span key={p.asignacionId} className="block">
                          {p.nombre}: trabajó {cuantos(p.diasTrabajados, "día", "días")} y tiene {p.diasCotizados} cotizados.
                        </span>
                      )),
            },
            administra && pago.estado.tono !== "espera" && { rotulo: "Retención", valor: pago.estado.retiene },
            pago.estado.tono === "mal" && {
              rotulo: "Para poder pagar",
              valor: `${pago.contratista} tiene que entregar ${[
                ...pago.faltan.map((papel) => (papel === "Certificado F30-1" ? "el certificado F30-1" : `la ${papel.toLowerCase()}`)),
                ...(sinCotizar.length > 0 ? ["las cotizaciones de los días que faltan"] : []),
              ]
                .join(", ")
                .replace(/, ([^,]*)$/, " y $1")}. El agente vuelve a cruzar el mes y una persona decide.`,
            },
          ]}
        />
      </Ficha>
    );
  };

  const fichaDeContrato = (contrato: (typeof contratos)[number], falta: string, ir: ReactNode) => {
    const yo = administra ? "ti" : "el administrador";
    const { reglasConfirmadasPorMandanteEn: tuya, reglasConfirmadasPorContratistaEn: suya } = contrato;
    const cargados = gente.filter(({ contratoMarcoId }) => contratoMarcoId === contrato.id).length;
    return (
      <Ficha key={contrato.id} titulo={contrato.contratista.razonSocial} bajo={contrato.obra.nombre} accion={ir}>
        <Campos
          campos={[
            { rotulo: "Qué falta", valor: falta },
            { rotulo: "Faena", valor: contrato.faena ? `${conMayuscula(contrato.faena)}.` : "Se sabrá al leer el contrato marco." },
            {
              rotulo: "Plazo",
              valor: contrato.fechaInicio
                ? `Del ${fechaCorta(contrato.fechaInicio)} al ${fechaCorta(contrato.fechaTermino)}.`
                : "Se sabrá al leer el contrato marco.",
            },
            {
              rotulo: "Reglas",
              valor:
                tuya && suya
                  ? "Confirmadas por las dos partes."
                  : tuya
                    ? `Confirmadas por ${yo}. Falta el contratista.`
                    : suya
                      ? `Confirmadas por el contratista. ${administra ? "Faltas tú" : "Falta el administrador"}.`
                      : contrato.documentos.length > 0
                        ? "Leídas por el agente. Falta que confirmen las dos partes."
                        : "Todavía no hay. Sin ellas el agente no puede revisar a su gente.",
            },
            { rotulo: "Trabajadores", valor: cargados === 0 ? "Ninguno cargado todavía." : `${cuantos(cargados, "cargado", "cargados")}.` },
          ]}
        />
      </Ficha>
    );
  };

  const fichaDelDia = (unDia: (typeof dia)[number], falta: string) => (
    <Ficha key={unDia.contratoMarcoId} titulo={unDia.contratista} bajo={unDia.obra} accion={accion("Ver el día", `/asistencia?obra=${unDia.obraId}`)}>
      <Campos
        campos={[
          { rotulo: "Qué falta", valor: falta },
          { rotulo: "Se esperan", valor: `${cuantos(unDia.habilitados, "trabajador con ingreso aprobado", "trabajadores con ingreso aprobado")}.` },
        ]}
      />
    </Ficha>
  );

  const asuntos: (Asunto & { tuyo: boolean })[] = [
    {
      clave: "sanciones",
      icono: Gavel,
      tono: "mal",
      cuantos: sanciones.length,
      nombre: sanciones.length === 1 ? "Sanción por decidir" : "Sanciones por decidir",
      espera: "Administrador",
      tuyo: administra,
      detalle: fichas(
        sanciones.map(({ id, tipo, monto, fundamento, creadaEn, contratoMarco, asignacion }) => {
          const [razon, calculo] = fundamento.split(/\n+Cálculo:\s*\n?/);
          return (
            <Ficha
              key={id}
              titulo={`${SANCION[tipo as keyof typeof SANCION]}${contratoMarco ? ` a ${contratoMarco.contratista.razonSocial}` : ""}`}
              bajo={contratoMarco?.obra.nombre}
              accion={administra ? accion("Decidir", "/propuestas", "principal") : accion("Ver", "/propuestas")}
            >
              <Campos
                campos={[
                  asignacion && {
                    rotulo: "Trabajador",
                    valor: (
                      <Link href={`/legajo/${asignacion.id}`} className={enlace}>
                        {asignacion.trabajador.nombre}
                      </Link>
                    ),
                  },
                  // Lo económico lo ve solo quien decide la sanción.
                  (administra || tipo === "amonestacion") && { rotulo: "Por qué", valor: razon?.trim() },
                  administra && { rotulo: "Monto", valor: monto == null ? "No lleva monto." : `${pesos(monto)}.` },
                  administra &&
                    calculo !== undefined && { rotulo: "Cómo se calculó", valor: calculo.trim() },
                  { rotulo: "La propuso", valor: `El agente, el ${momentoCorto(creadaEn)}.` },
                  { rotulo: administra ? "Si no decides" : "Si no se decide", valor: "No se aplica nada." },
                ]}
              />
            </Ficha>
          );
        }),
      ),
    },
    {
      clave: "casos",
      icono: FolderOpen,
      tono: "mal",
      cuantos: porDecidir.length,
      nombre: porDecidir.length === 1 ? "Caso por decidir" : "Casos por decidir",
      tuyo: true,
      detalle: fichas(
        porDecidir.map((caso) => (
          <Ficha key={caso.id} titulo={caso.titulo} accion={accion("Decidir", `/casos?caso=${caso.id}`, "principal")}>
            <Campos
              campos={[
                { rotulo: "Qué pasa", valor: caso.detalle },
                { rotulo: "Consecuencia", valor: caso.consecuencia },
                caso.propuesta && { rotulo: "Qué propone", valor: caso.propuesta.texto },
                { rotulo: "Si no respondes", valor: caso.siNoRespondes },
              ]}
            />
          </Ficha>
        )),
      ),
    },
    {
      clave: "pagos",
      icono: BanknoteX,
      tono: "mal",
      cuantos: detenidos.length,
      nombre: detenidos.length === 1 ? "Pago detenido" : "Pagos detenidos",
      espera: "Contratista",
      tuyo: administra,
      detalle: fichas(detenidos.map(fichaDePago)),
    },
    {
      clave: "marcos",
      icono: FileUp,
      tono: "ojo",
      cuantos: sinDocumento.length,
      nombre: sinDocumento.length === 1 ? "Contrato marco por subir" : "Contratos marco por subir",
      espera: "Administrador",
      tuyo: administra,
      detalle: fichas(
        sinDocumento.map((contrato) =>
          fichaDeContrato(
            contrato,
            contrato.reglasConfirmadasPorMandanteEn && contrato.reglasConfirmadasPorContratistaEn
              ? "Subir el documento del contrato marco."
              : "Subir el documento del contrato marco y después confirmar sus reglas.",
            administra ? accion("Subir contrato", `/administrador/contrato-marco/${contrato.id}`) : null,
          ),
        ),
      ),
    },
    {
      clave: "reglas",
      icono: FileCheck,
      tono: "ojo",
      cuantos: sinConfirmar.length,
      nombre: sinConfirmar.length === 1 ? "Contrato marco por confirmar" : "Contratos marco por confirmar",
      espera: "Administrador",
      tuyo: administra,
      detalle: fichas(
        sinConfirmar.map((contrato) =>
          fichaDeContrato(
            contrato,
            administra ? "Que confirmes las reglas que leyó el agente." : "Que el administrador confirme las reglas que leyó el agente.",
            accion(administra ? "Revisar y confirmar" : "Ver las reglas", `/contrato-marco/${contrato.id}`),
          ),
        ),
      ),
    },
    {
      clave: "detenidos",
      icono: UserX,
      tono: noEntran.length > 0 ? "mal" : "ojo",
      cuantos: noEntran.length + lesFalta.length,
      nombre: noEntran.length + lesFalta.length === 1 ? "Trabajador detenido" : "Trabajadores detenidos",
      espera: "Contratista",
      tuyo: false,
      detalle: (
        <>
          {noEntran.length > 0 && (
            <Grupo titulo={noEntran.length === 1 ? "No puede entrar" : "No pueden entrar"} cuenta={noEntran.length} punto="bg-mal">
              <Detenidos gente={noEntran} avisosDe={avisosDe} />
            </Grupo>
          )}
          {lesFalta.length > 0 && (
            <Grupo titulo={lesFalta.length === 1 ? "Le falta algo para entrar" : "Les falta algo para entrar"} cuenta={lesFalta.length} punto="bg-ojo">
              <Detenidos gente={lesFalta} avisosDe={avisosDe} />
            </Grupo>
          )}
        </>
      ),
      ir: { nombre: "Abrir Trabajadores", href: "/trabajadores" },
    },
    {
      clave: "sin_papeles",
      icono: FileX,
      tono: "neutro",
      cuantos: sinPapeles.length,
      nombre: "Sin papeles",
      espera: "Contratista",
      tuyo: false,
      detalle: <SinPapeles gente={sinPapeles} />,
      ir: { nombre: "Abrir Trabajadores", href: "/trabajadores?ver=sin_documentos" },
    },
    {
      clave: "por_aprobar",
      icono: UserCheck,
      tono: "bien",
      cuantos: listos.length,
      nombre: listos.length === 1 ? "Ingreso por aprobar" : "Ingresos por aprobar",
      espera: "Administrativo",
      tuyo: !administra,
      detalle: <PorAprobar gente={listos} decide={!administra} />,
    },
    {
      clave: "asistencia",
      icono: CalendarX,
      tono: "ojo",
      cuantos: sinAsistencia.length,
      nombre: "Sin asistencia de hoy",
      espera: "Administrativo",
      tuyo: !administra,
      detalle: fichas(sinAsistencia.map((unDia) => fichaDelDia(unDia, "Subir la asistencia de hoy. Sin ella no se cruza quién entró."))),
    },
    {
      clave: "ficha",
      icono: ClipboardX,
      tono: "ojo",
      cuantos: sinFicha.length,
      nombre: "Sin ficha de hoy",
      espera: "Contratista",
      tuyo: false,
      detalle: fichas(sinFicha.map((unDia) => fichaDelDia(unDia, "Cerrar la ficha de hoy: quién vino y en qué faena."))),
    },
    {
      clave: "papeles_del_mes",
      icono: FileClock,
      tono: "ojo",
      cuantos: aTiempo.length,
      nombre: "Sin papeles del mes",
      espera: "Contratista",
      tuyo: false,
      detalle: fichas(aTiempo.map(fichaDePago)),
    },
    {
      clave: "confirma_contratista",
      icono: FileCheck,
      tono: "ojo",
      cuantos: confirmaElContratista.length,
      nombre: confirmaElContratista.length === 1 ? "Contrato marco sin confirmar" : "Contratos marco sin confirmar",
      espera: "Contratista",
      tuyo: false,
      detalle: fichas(
        confirmaElContratista.map((contrato) =>
          fichaDeContrato(contrato, "Que el contratista confirme las reglas.", accion("Ver las reglas", `/contrato-marco/${contrato.id}`)),
        ),
      ),
    },
    {
      clave: "leyendo",
      icono: ScanText,
      tono: "neutro",
      cuantos: leyendo.length,
      nombre: leyendo.length === 1 ? "Trabajador en revisión" : "Trabajadores en revisión",
      espera: "Agente",
      tuyo: false,
      detalle: <EnRevision gente={leyendo} />,
    },
    {
      clave: "cierre_en_revision",
      icono: ScanText,
      tono: "neutro",
      cuantos: enRevision.length,
      nombre: enRevision.length === 1 ? "Cierre en revisión" : "Cierres en revisión",
      espera: "Agente",
      tuyo: false,
      detalle: fichas(enRevision.map(fichaDePago)),
    },
  ];

  // Lo que le toca a quien mira parte por lo que solo esa persona puede destrabar.
  const primero = administra ? [] : ["por_aprobar", "asistencia"];
  const hay = asuntos.filter(({ cuantos }) => cuantos > 0);
  const tuyos = hay
    .filter(({ tuyo }) => tuyo)
    .sort((a, b) => Number(primero.includes(b.clave)) - Number(primero.includes(a.clave)))
    .map((asunto) => ({ ...asunto, espera: undefined }));
  const ajenos = hay.filter(({ tuyo }) => !tuyo);
  const obras = [...new Set(contratos.map(({ obra }) => obra.nombre))];

  return (
    <Marco sesion={sesion} lienzo={contratos.length > 0}>
      <div className="max-w-3xl">
        <Encabezado titulo={obras.length === 1 ? obras[0] : "Tus obras"} estado={`${conMayuscula(hoyEnChile())}.`}>
          {administra && (
            <>
              <Link href="/administrador/obra" className={boton("secundario")}>
                Puesta en marcha
              </Link>
              <Link href="/administrador/contratista" className={boton("secundario")}>
                Agregar contratista
              </Link>
            </>
          )}
        </Encabezado>

        {contratos.length === 0 ? (
          <div className="mt-7">
            <Vacio>
              {administra ? "Agrega tu primer contratista. " : "Todavía no hay contratistas en tu obra. "}
              Aquí aparece cuánta gente entra y lo que te toca decidir.
            </Vacio>
          </div>
        ) : (
          <>
            <section aria-label="Quiénes entran hoy" className={cx(TARJETA, "mt-6 px-5 py-4")}>
              <p className="flex items-baseline gap-2">
                <span className="text-28 leading-none font-medium tabular-nums">{cuenta("en_obra")}</span>
                <span className="text-texto-suave">de {gente.length} entran hoy</span>
              </p>
              <div className="mt-3 text-15 text-texto-suave">
                <BarraConLeyenda cuenta={cuenta} />
              </div>
            </section>

            <Seccion id="te-toca" titulo="Te toca a ti" asuntos={tuyos} vacio="Nada por decidir hoy." />
            <Seccion id="esperando" titulo="Esperando a otros" asuntos={ajenos} vacio="No esperas a nadie." />
            {!administra && (
              <>
                <ParteDeLaManana quien={sesion.quien} className="mt-6" />
                <UltimoDelAgente hechos={hechos} className="mt-4" />
              </>
            )}
          </>
        )}
      </div>
    </Marco>
  );
}
