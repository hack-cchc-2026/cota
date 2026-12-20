import Link from "next/link";
import { FilaDeCaso, TarjetaDeCaso } from "@/app/_ui/Caso";
import { boton, cx, enlace } from "@/app/_ui/estilos";
import { Marco } from "@/app/_ui/Marco";
import { Aviso, Encabezado, Vacio } from "@/app/_ui/Pagina";
import { Pildoras } from "@/app/_ui/Pildoras";
import { TARJETA } from "@/app/_ui/Tarjeta";
import { casosDe } from "@/lib/casos";
import { mensajeDeFalla } from "@/lib/casos/fallas";
import { db } from "@/lib/db";
import { alcance, puede } from "@/lib/permisos";
import { exigirUsuario } from "@/lib/sesion";
import { adelantarUnDia, aprobarCaso, observar, pedirParte, rechazarCaso } from "./acciones";
import { LoQueHaceSolo, OfertasDelAgente } from "./Autonomia";
import { CerradosPorElAgente } from "./Cerrados";
import { aTarjeta } from "./tarjeta";

export default async function Casos({ searchParams }: PageProps<"/casos">) {
  const sesion = await exigirUsuario("administrador_obra", "administrativo_obra", "contratista");
  const consulta = await searchParams;

  const [guardados, cerrados, obras] = await Promise.all([
    casosDe(sesion.quien),
    casosDe(sesion.quien, { cerrados: true }),
    // El parte lo pide la constructora, por obra. El servidor vuelve a comprobar el permiso al pedirlo.
    puede(sesion.quien, "pedir_parte")
      ? db.obra.findMany({ where: alcance(sesion.quien).obras, orderBy: { nombre: "asc" }, select: { id: true, nombre: true } })
      : [],
  ]);
  const ver = (caso: string, doc?: string) => `/casos?caso=${caso}${doc ? `&doc=${doc}` : ""}`;
  // Para la lista no hace falta leer los documentos redactados: se leen solo los del caso elegido.
  const casos = await Promise.all(guardados.map((caso) => aTarjeta(caso)));
  // Un caso que se pide por su dirección puede ser uno que acaba de cerrarse al aprobar su propuesta:
  // se abre igual, con cómo terminó.
  const pedido = typeof consulta.caso === "string" ? consulta.caso : null;
  const elegido =
    [...guardados, ...cerrados].find(({ id }) => id === pedido) ??
    (pedido ? (await casosDe(sesion.quien, { cerrados: true, id: pedido }))[0] : undefined);
  // En el teléfono se ve la lista o el caso, no los dos: sin un caso pedido, la lista.
  const primero = casos.find(({ propuesta }) => propuesta?.decide) ?? casos[0];
  const enPantalla = elegido ?? guardados.find(({ id }) => id === primero?.id);
  const abierto = enPantalla && (await aTarjeta(enPantalla, alcance(sesion.quien)));
  const documento = abierto?.documentos.find(({ id }) => id === consulta.doc) ?? null;
  const tuyos = casos.filter(({ propuesta }) => propuesta?.decide);
  const escalados = casos.filter((caso) => !tuyos.includes(caso) && caso.sello === "Escalado");
  const enEspera = casos.filter((caso) => !tuyos.includes(caso) && !escalados.includes(caso));
  const mensaje = mensajeDeFalla(consulta.falla);
  const adelantados = typeof consulta.adelantado === "string" ? Number(consulta.adelantado) : null;
  // Solo para la demostración: el servidor vuelve a exigir administrador de obra.
  const adelanta = sesion.quien.rol === "administrador_obra";
  // El servidor vuelve a comprobar este permiso al recibir la observación.
  const puedeObservar = puede(sesion.quien, "observar_caso");

  // Con un borrador abierto la lista se retira: el caso queda a un lado y el documento al otro.
  const panelDelDocumento =
    documento && abierto ? (
            <aside aria-label="Lo que dejó redactado el agente" className="min-w-0 @4xl:sticky @4xl:top-6 @4xl:self-start">
              <div className="flex flex-col rounded-bloque border border-borde bg-superficie p-3 @xl:p-4 @4xl:max-h-[calc(100dvh-3rem)]">
                <div className="flex items-center justify-between gap-4 px-1">
                  <h2 className="text-16 font-medium">
                    Redactado por el agente{" "}
                    {abierto.documentos.length > 1 && (
                      <span className="text-13 font-normal text-texto-tenue tabular-nums">{abierto.documentos.length}</span>
                    )}
                  </h2>
                  <Link
                    href={ver(abierto.id)}
                    scroll={false}
                    className="inline-flex h-8 shrink-0 items-center max-md:h-10 gap-1.5 rounded-full px-2 text-13 text-texto-suave hover:text-texto"
                  >
                    Cerrar
                  </Link>
                </div>
                <div className="mt-1">
                  <Pildoras
                    rotulo="Documentos redactados"
                    forma="archivo"
                    activa={documento.id}
                    opciones={abierto.documentos.map(({ id, nombre, firmas }) => ({
                      clave: id,
                      href: ver(abierto.id, id),
                      nombre,
                      nota: firmas.length === 0 ? "Borrador" : undefined,
                    }))}
                  />
                </div>
                <p className="mt-2 px-1 text-13 text-texto-suave">
                  {documento.firmas.length === 0 ? "Todavía no está firmado." : `Firmado por ${documento.firmas.join(" y ")}.`}
                </p>
                {documento.texto === null && (
                  <p className="mt-2 px-1 text-15">
                    <a href={`/documentos/${documento.id}`} target="_blank" rel="noreferrer" className={enlace}>
                      Abrir el documento aparte
                    </a>
                  </p>
                )}
                {documento.texto !== null && (
                  <div className="mt-2 flex min-h-0 flex-1 flex-col rounded-fila bg-hundido p-2 @xl:p-3">
                    <div className="min-h-0 flex-1 overflow-y-auto rounded-chico border border-borde bg-papel @max-4xl:max-h-[70dvh]">
                      <div className="mx-auto max-w-[44rem] px-6 py-7 font-papel text-16 leading-[1.7] whitespace-pre-wrap text-texto @xl:px-9 @xl:py-8">
                        {documento.texto}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </aside>
    ) : null;

  return (
    <Marco sesion={sesion} lienzo>
      <Encabezado
        titulo="Casos"
        estado={
          casos.length === 0
            ? "Ningún caso abierto."
            : `${casos.length === 1 ? "1 caso abierto" : `${casos.length} casos abiertos`}, ${tuyos.length === 0 ? "ninguno espera" : tuyos.length === 1 ? "1 espera" : `${tuyos.length} esperan`} tu respuesta.`
        }
      >
        {obras.map((obra) => (
          <form key={obra.id} action={pedirParte.bind(null, obra.id)}>
            <button type="submit" className={boton("secundario")}>
              {obras.length === 1 ? "Pedir el parte ahora" : `Pedir el parte de ${obra.nombre}`}
            </button>
          </form>
        ))}
      </Encabezado>

      {adelantados !== null && !mensaje && (
        <Aviso tono="bien" className="mt-6">
          <span className="font-medium">Pasó un día.</span>{" "}
          {adelantados === 0
            ? "Ningún caso tenía un plazo que correr."
            : `${adelantados === 1 ? "1 caso corrió su plazo" : `${adelantados} casos corrieron su plazo`}: recuerdo a quien no respondió y escalo lo que ya venció. Lo verás aquí en un momento.`}{" "}
          Es una demostración: los plazos se simulan.
        </Aviso>
      )}

      {consulta.desvinculacion === "pedida" && !mensaje && (
        <Aviso tono="bien" className="mt-6">
          Estoy revisando la desvinculación. Tarda un par de minutos: el caso aparece en esta pantalla, con los riesgos que
          veo, lo que falta y la carta redactada. Mientras tanto no firmes nada.
        </Aviso>
      )}
      {consulta.parte === "pedido" && !mensaje && (
        <Aviso tono="bien" className="mt-6">
          El agente está preparando el parte de la mañana. Tarda unos minutos: los casos aparecen en esta pantalla y el
          resumen llega a tus avisos.
        </Aviso>
      )}

      <OfertasDelAgente sesion={sesion} />

      {mensaje && (
        <Aviso tono="mal" className="mt-6">
          {mensaje}
        </Aviso>
      )}
      {casos.length === 0 && (
        <div className={cx("mt-6", elegido && "@max-3xl:hidden")}>
          <Vacio>
            No hay casos abiertos. Cuando el agente vea algo que hay que resolver, como un contrato que vence o alguien que no
            pudo entrar, lo abre aquí con lo que propone.
          </Vacio>
        </div>
      )}

      {(casos.length > 0 || cerrados.length > 0) && (
        <div
          className={cx(
            "mt-6 grid items-start gap-4",
            documento ? "@4xl:grid-cols-[minmax(0,1fr)_minmax(0,30rem)]" : "@3xl:grid-cols-[18rem_minmax(0,1fr)]",
          )}
        >
          {!documento && (
            <nav aria-label="Lista de casos" className={cx(TARJETA, "min-w-0 overflow-hidden", elegido && "@max-3xl:hidden")}>
              {[
                { titulo: "Te toca a ti", suyos: tuyos },
                { titulo: "Escalados", suyos: escalados },
                { titulo: "Esperando a otros", suyos: enEspera },
              ]
                .filter(({ suyos }) => suyos.length > 0)
                .map(({ titulo, suyos }) => (
                  <section key={titulo} aria-label={titulo}>
                    <h2 className="flex min-h-11 items-center justify-between gap-2 bg-hundido px-4 text-15 font-medium">
                      {titulo} <span className="tabular-nums">{suyos.length}</span>
                    </h2>
                    <ul>
                      {suyos.map((caso) => (
                        <FilaDeCaso key={caso.id} caso={caso} href={ver(caso.id)} elegido={caso.id === abierto?.id} />
                      ))}
                    </ul>
                  </section>
                ))}
              <CerradosPorElAgente cerrados={cerrados} elegido={elegido?.id} ver={ver} />
            </nav>
          )}

          {abierto && (
            <div className={cx("min-w-0", !elegido && "@max-3xl:hidden")}>
              {elegido && (
                <Link href="/casos" className={cx(enlace, "mb-2 inline-flex min-h-11 items-center text-15", !documento && "@3xl:hidden")}>
                  Volver a la lista
                </Link>
              )}
              <TarjetaDeCaso
                caso={abierto}
                verDocumento={(doc) => ver(abierto.id, doc)}
                decidir={{ aprobar: aprobarCaso.bind(null, abierto.id), rechazar: rechazarCaso.bind(null, abierto.id) }}
                observar={
                  puedeObservar && !abierto.cierre
                    ? { enviar: observar.bind(null, abierto.id), para: enPantalla.contratista ?? "el contratista" }
                    : undefined
                }
              />
            </div>
          )}

          {panelDelDocumento}
        </div>
      )}

      <LoQueHaceSolo sesion={sesion} consulta={consulta} />

      {adelanta && obras.length > 0 && (
        <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-2 text-13 text-texto-suave">
          <span>
            <span className="font-medium text-texto">Demostración:</span> simula que pasó un día.
          </span>
          {obras.map((obra) => (
            <form key={obra.id} action={adelantarUnDia.bind(null, obra.id)}>
              <button type="submit" className={boton("secundario", "chico")}>
                {obras.length === 1 ? "Adelantar un día" : `Adelantar un día en ${obra.nombre}`}
              </button>
            </form>
          ))}
        </div>
      )}
    </Marco>
  );
}
