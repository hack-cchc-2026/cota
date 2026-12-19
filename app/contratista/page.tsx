import { Building2, CalendarCheck, ListChecks, Mail, ReceiptText, TriangleAlert, UserCheck, Users } from "lucide-react";
import Link from "next/link";
import { BarraConLeyenda } from "@/app/_ui/Barra";
import { CONSECUENCIA, ORDEN, type Consecuencia } from "@/app/_ui/consecuencia";
import { boton, cx, enlace } from "@/app/_ui/estilos";
import { conMayuscula, cuantos, fechaCorta, hoyEnChile, momentoCorto, nombreDeRegla } from "@/app/_ui/formato";
import { marcarAvisoLeido } from "@/app/avisos/acciones";
import { ParteDeLaManana } from "@/app/casos/Parte";
import { cargarGente, contarPor, type Persona } from "@/app/_ui/Gente";
import { CuentaDeCasos } from "@/app/_ui/CuentaDeCasos";
import { Marco } from "@/app/_ui/Marco";
import { Encabezado, enumerar, Vacio } from "@/app/_ui/Pagina";
import { alertasDe } from "@/app/_ui/Tablero";
import { Indicador, Iniciales, Pildora, Tarjeta } from "@/app/_ui/Tarjeta";
import { Estado } from "@/app/_ui/Veredicto";
import { db } from "@/lib/db";
import { estadoDelDiaPorContrato } from "@/lib/dia";
import { alcance } from "@/lib/permisos";
import { pesos } from "@/lib/reglas";
import { exigirUsuario } from "@/lib/sesion";

const POR_CORREGIR: Consecuencia[] = ["no_entra", "falta", "sin_documentos"];
const FILAS_DE_GENTE = 8;
const AVISOS_A_LA_VISTA = 4;

const SIN_FALTAS: Record<Consecuencia, string> = {
  no_entra: "Abre su carpeta para ver el problema",
  falta: "Abre su carpeta para ver qué falta",
  sin_documentos: "Su contrato y sus papeles",
  en_revision: "El agente lo está revisando",
  por_aprobar: "Nada: espera la aprobación de la constructora",
  rechazado: "La constructora rechazó su ingreso",
  en_obra: "Nada",
};

/** Lo que le falta a una persona en pocas palabras: los nombres de las reglas que falló. */
function queFalta(persona: Persona): string {
  const reglas = [...new Set(persona.hallazgos.map(({ regla }) => nombreDeRegla(regla)))];
  if (reglas.length === 0 || persona.consecuencia === "en_obra") return SIN_FALTAS[persona.consecuencia];
  return conMayuscula(reglas.join(", ").toLowerCase());
}

const GENTE = "@xl:grid-cols-[minmax(0,1.25fr)_9.5rem_minmax(0,1.2fr)]";

export default async function InicioDeContratista() {
  const sesion = await exigirUsuario("contratista");
  const miAlcance = alcance(sesion.quien);
  const [{ contratos, gente, avisos }, dia, retenciones] = await Promise.all([
    cargarGente(miAlcance),
    estadoDelDiaPorContrato(miAlcance),
    db.propuesta.findMany({
      where: { AND: [miAlcance.propuestas, { tipo: "retencion", estado: "aprobada" }] },
      select: { monto: true },
    }),
  ]);
  const obras = [...new Set(contratos.map(({ obra }) => obra.nombre))];

  const cargar = (principal: boolean) => (
    <Link href="/contratista/cargar" className={boton(principal ? "principal" : "secundario")}>
      Cargar trabajador
    </Link>
  );

  if (contratos.length === 0 || gente.length === 0) {
    return (
      <Marco sesion={sesion}>
        <Encabezado titulo={sesion.empresa} estado={contratos.length === 0 ? "Todavía no estás en ninguna obra." : `${enumerar(obras)}, ${hoyEnChile()}.`} />
        <div className="mt-7">
          {contratos.length === 0 ? (
            <Vacio>Aquí aparecen tus contratos marco y tus trabajadores cuando la constructora te agregue a una obra.</Vacio>
          ) : (
            <Vacio accion={cargar(true)}>
              Aquí se ve cuántos de tus trabajadores pueden entrar y qué le falta a cada uno. Carga el primero con su
              contrato y sus papeles.
            </Vacio>
          )}
        </div>
      </Marco>
    );
  }

  const cuenta = contarPor(gente);
  const porCorregir = POR_CORREGIR.reduce((suma, una) => suma + cuenta(una), 0);
  const desglose = POR_CORREGIR.filter((una) => cuenta(una) > 0).map((una) => `${cuenta(una)} ${CONSECUENCIA[una].titulo.toLowerCase()}`);

  const esperadas = dia.filter(({ seEspera }) => seEspera);
  const cerradas = esperadas.filter(({ fichaCerradaEn }) => fichaCerradaEn);
  const fichaLista = esperadas.length > 0 && cerradas.length === esperadas.length;

  const retenido = retenciones.reduce((suma, { monto }) => suma + (monto ?? 0), 0);

  const alertas = alertasDe(gente, contratos, dia, 0, "contratista");
  const orden = ORDEN.contratista;
  const enOrden = [...gente].sort((a, b) => orden.indexOf(a.consecuencia) - orden.indexOf(b.consecuencia));
  const [recientes, anteriores] = [avisos.slice(0, AVISOS_A_LA_VISTA), avisos.slice(AVISOS_A_LA_VISTA)];
  const sinLeer = avisos.filter(({ leidoEn }) => !leidoEn).length;

  const aviso = (unAviso: (typeof avisos)[number]) => (
    <li key={unAviso.id} className="border-b border-borde last:border-b-0">
      <details className="group">
        <summary className="flex min-h-12 cursor-pointer list-none items-center gap-3 py-2 [&::-webkit-details-marker]:hidden">
          {!unAviso.leidoEn && <span aria-hidden className="size-2 shrink-0 rounded-full bg-primario" />}
          <span className="min-w-0 flex-1">
            <span className={cx("block text-15", !unAviso.leidoEn && "font-medium")}>
              {unAviso.asunto}
              {!unAviso.leidoEn && <span className="sr-only"> (sin leer)</span>}
            </span>
            <span className="block text-13 text-texto-tenue tabular-nums">{momentoCorto(unAviso.creadoEn)}</span>
          </span>
          <span className={cx(enlace, "text-13 group-open:hidden")}>Leer</span>
          <span className={cx(enlace, "hidden text-13 group-open:inline")}>Cerrar</span>
        </summary>
        <div className="pb-3 text-15">
          <p className="whitespace-pre-line text-texto-suave">{unAviso.texto}</p>
          {unAviso.asignacionId && (
            <p className="mt-2">
              <Link href={`/legajo/${unAviso.asignacionId}`} className={enlace}>
                Abrir la carpeta{unAviso.asignacion ? ` de ${unAviso.asignacion.trabajador.nombre}` : ""}
              </Link>
            </p>
          )}
          {!unAviso.leidoEn && (
            <form action={marcarAvisoLeido.bind(null, unAviso.id)} className="mt-2">
              <button className={boton("secundario", "chico")}>Marcar como leído</button>
            </form>
          )}
        </div>
      </details>
    </li>
  );

  return (
    <Marco sesion={sesion} lienzo>
      <Encabezado titulo={sesion.empresa} estado={`${enumerar(obras)}, ${hoyEnChile()}.`}>
        <Link href="/vencimientos" className={boton("fantasma")}>
          Lo que vence
        </Link>
        {cargar(false)}
      </Encabezado>

      <CuentaDeCasos quien={sesion.quien} className="mt-6" />

      <div className="mt-4 grid gap-4 @lg:grid-cols-2 @6xl:grid-cols-4">
        <Indicador rotulo="Pueden entrar hoy" icono={UserCheck} valor={String(cuenta("en_obra"))} sufijo={`de ${cuantos(gente.length, "trabajador", "trabajadores")}`}>
          <BarraConLeyenda cuenta={cuenta} />
        </Indicador>
        <Indicador rotulo="Con algo por corregir" icono={TriangleAlert} valor={String(porCorregir)} sufijo={porCorregir === 1 ? "trabajador" : "trabajadores"}>
          {porCorregir === 0 ? "Nadie tiene pendientes." : `${conMayuscula(enumerar(desglose))}.`}
        </Indicador>
        <Indicador
          rotulo="Ficha de hoy"
          icono={CalendarCheck}
          valor={esperadas.length === 0 ? "No hace falta" : fichaLista ? "Cerrada" : "Sin cerrar"}
        >
          {esperadas.length === 0 ? (
            dia.some(({ seTrabaja }) => seTrabaja) ? (
              "Hoy nadie tiene el ingreso aprobado."
            ) : (
              "Según el contrato marco, la obra no abre hoy."
            )
          ) : fichaLista ? (
            <Link href="/contratista/ficha" className={enlace}>
              Ver el cruce con la asistencia
            </Link>
          ) : (
            <>
              Se cierra antes de las 10:00.{" "}
              <Link href="/contratista/ficha" className={enlace}>
                Marcar quién vino
              </Link>
            </>
          )}
        </Indicador>
        <Indicador rotulo="Retención aprobada" icono={ReceiptText} valor={pesos(retenido)}>
          {retenciones.length === 0 ? (
            "No tienes retenciones del estado de pago."
          ) : (
            <>
              {cuantos(retenciones.length, "retención", "retenciones")} del estado de pago.{" "}
              <Link href="/propuestas" className={enlace}>
                Ver el fundamento
              </Link>
            </>
          )}
        </Indicador>
      </div>

      <div className="mt-4 grid items-start gap-4 @5xl:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)]">
        <div className="grid min-w-0 gap-4">
          <Tarjeta id="alertas" titulo="Para hacer hoy" icono={ListChecks} cuenta={alertas.length}>
            {alertas.length === 0 ? (
              <p className="pb-3 text-texto-suave">Nada te espera hoy. Lo que haga falta aparece aquí.</p>
            ) : (
              <ul>
                {alertas.map((alerta) => (
                  <li key={alerta.clave} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-borde py-3 last:border-b-0">
                    <span aria-hidden className={cx("size-2 shrink-0 self-start rounded-full mt-[0.5em]", alerta.punto)} />
                    <div className="min-w-0 flex-1 basis-64">
                      <p className="font-medium text-pretty">{alerta.titulo}</p>
                      <p className="text-13 text-texto-suave">{alerta.detalle}</p>
                    </div>
                    {alerta.accion && (
                      <Link
                        href={alerta.accion.href}
                        className={cx(boton(alerta.accion.principal ? "principal" : "secundario"), "ml-6 w-44 @2xl:ml-0")}
                      >
                        {alerta.accion.nombre}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Tarjeta>

          <Tarjeta
            id="gente"
            titulo="Mi gente"
            icono={Users}
            cuenta={gente.length}
            accion={
              <Link href="/trabajadores" className={cx(enlace, "text-15")}>
                Ver todos
              </Link>
            }
          >
            <div className={cx("hidden gap-x-4 border-b border-borde pb-2 text-13 text-texto-tenue @xl:grid", GENTE)}>
              <span>Trabajador</span>
              <span>Estado</span>
              <span>Qué falta</span>
            </div>
            <ul>
              {enOrden.slice(0, FILAS_DE_GENTE).map((persona) => (
                <li
                  key={persona.id}
                  className={cx(
                    "relative grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 border-b border-borde py-2 last:border-b-0",
                    GENTE,
                  )}
                >
                  <Link
                    href={`/legajo/${persona.id}`}
                    className="flex min-h-10 min-w-0 items-center gap-3 font-medium after:absolute after:inset-0 hover:text-primario"
                  >
                    <Iniciales nombre={persona.trabajador.nombre} />
                    <span className="truncate">{persona.trabajador.nombre}</span>
                  </Link>
                  <span>
                    <Pildora consecuencia={persona.consecuencia} />
                  </span>
                  <p className="col-span-2 truncate pb-1.5 pl-11 text-15 text-texto-suave @xl:col-span-1 @xl:pb-0 @xl:pl-0" title={queFalta(persona)}>
                    {queFalta(persona)}
                  </p>
                </li>
              ))}
            </ul>
            {gente.length > FILAS_DE_GENTE && (
              <p className="border-t border-borde py-2.5 text-13 text-texto-suave">
                Se muestran {FILAS_DE_GENTE} de {gente.length}, primero los que tienen algo por corregir.
              </p>
            )}
          </Tarjeta>
        </div>

        <div className="grid min-w-0 gap-4">
          <ParteDeLaManana quien={sesion.quien} />
          <Tarjeta
            id="avisos"
            titulo="Avisos del agente"
            icono={Mail}
            cuenta={avisos.length}
            detalle={sinLeer === 0 ? undefined : sinLeer === 1 ? "1 sin leer." : `${sinLeer} sin leer.`}
          >
            {avisos.length === 0 ? (
              <p className="pb-3 text-texto-suave">El agente todavía no te ha escrito.</p>
            ) : (
              <>
                <ul>{recientes.map(aviso)}</ul>
                {anteriores.length > 0 && (
                  <details className="group/mas border-t border-borde">
                    <summary className={cx(enlace, "flex min-h-11 cursor-pointer list-none items-center text-15 [&::-webkit-details-marker]:hidden")}>
                      <span className="group-open/mas:hidden">Ver {cuantos(anteriores.length, "aviso anterior", "avisos anteriores")}</span>
                      <span className="hidden group-open/mas:inline">Ocultar los anteriores</span>
                    </summary>
                    <ul className="border-t border-borde">{anteriores.map(aviso)}</ul>
                  </details>
                )}
              </>
            )}
          </Tarjeta>

          <Tarjeta id="obras" titulo={contratos.length === 1 ? "Mi obra" : "Mis obras"} icono={Building2}>
            <ul>
              {contratos.map((contrato) => {
                const confirmadas = contrato.reglasConfirmadasPorMandanteEn && contrato.reglasConfirmadasPorContratistaEn;
                const leyendo = contrato.documentos[0] && !contrato.documentos[0].leidoEn;
                return (
                  <li key={contrato.id} className="border-b border-borde py-3 last:border-b-0">
                    <p className="font-medium">{contrato.obra.nombre}</p>
                    <p className="text-13 text-texto-suave">
                      {contrato.faena ? conMayuscula(contrato.faena) : "Faena sin leer todavía"}
                      {contrato.fechaInicio
                        ? `, del ${fechaCorta(contrato.fechaInicio)} al ${fechaCorta(contrato.fechaTermino)}`
                        : ", plazo sin leer todavía"}
                    </p>
                    <p className="mt-1.5 text-15">
                      {contrato.documentos.length === 0 ? (
                        <Estado punto="bg-ojo">Falta el contrato marco</Estado>
                      ) : leyendo ? (
                        <Estado punto="border-[1.5px] border-texto-tenue border-r-transparent">El agente lo está leyendo</Estado>
                      ) : confirmadas ? (
                        <Estado punto="bg-bien">Reglas del contrato marco confirmadas</Estado>
                      ) : (
                        <Estado punto="bg-ojo">Reglas del contrato marco sin confirmar</Estado>
                      )}
                    </p>
                    {contrato.documentos.length > 0 && !leyendo && (
                      <p className="mt-1 text-15">
                        <Link href={`/contrato-marco/${contrato.id}`} className={enlace}>
                          {confirmadas ? "Ver las reglas" : "Revisar y confirmar"}
                        </Link>
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          </Tarjeta>
        </div>
      </div>
    </Marco>
  );
}
