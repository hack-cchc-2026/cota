import Link from "next/link";
import { Fragment } from "react";
import { FilaDeCaso, TarjetaDeCaso } from "@/app/_ui/Caso";
import { boton, cx, enlace } from "@/app/_ui/estilos";
import { Marco } from "@/app/_ui/Marco";
import { Aviso, Encabezado } from "@/app/_ui/Pagina";
import { Pildoras } from "@/app/_ui/Pildoras";
import { casosDe } from "@/lib/casos";
import { mensajeDeFalla } from "@/lib/casos/fallas";
import { db } from "@/lib/db";
import { alcance, puede } from "@/lib/permisos";
import { exigirUsuario } from "@/lib/sesion";
import { aprobarCaso, observar, pedirParte, rechazarCaso } from "./acciones";
import { LoQueHaceSolo, OfertasDelAgente } from "./Autonomia";
import { casosDeEjemplo } from "./ejemplos";
import { aTarjeta } from "./tarjeta";

export default async function Casos({ searchParams }: PageProps<"/casos">) {
  const sesion = await exigirUsuario("administrador_obra", "administrativo_obra", "contratista");
  const esContratista = sesion.quien.rol === "contratista";
  const consulta = await searchParams;

  const [guardados, obras] = await Promise.all([
    casosDe(sesion.quien),
    // El parte lo pide la constructora, por obra. El servidor vuelve a comprobar el permiso al pedirlo.
    puede(sesion.quien, "pedir_parte")
      ? db.obra.findMany({ where: alcance(sesion.quien).obras, orderBy: { nombre: "asc" }, select: { id: true, nombre: true } })
      : [],
  ]);
  // Simulado: mientras la obra no tenga casos guardados se muestran unos de ejemplo, y la pantalla lo dice.
  const deEjemplo = guardados.length === 0;
  const casos = deEjemplo
    ? casosDeEjemplo(esContratista ? "contratista" : "constructora")
    : await Promise.all(guardados.map((caso) => aTarjeta(caso, alcance(sesion.quien))));
  // Un caso que se pidió por su dirección y ya no está abierto es uno que acaba de cerrarse, por
  // ejemplo al aprobar su propuesta: se dice cómo terminó en vez de hacerlo desaparecer sin más.
  const pedido = typeof consulta.caso === "string" && !deEjemplo && !casos.some(({ id }) => id === consulta.caso) ? consulta.caso : null;
  const recienCerrado = pedido ? (await casosDe(sesion.quien, { cerrados: true, id: pedido }))[0] ?? null : null;
  const abierto = casos.find(({ id }) => id === consulta.caso) ?? casos.find(({ propuesta }) => propuesta?.decide) ?? casos[0];
  const documento = abierto?.documentos.find(({ id }) => id === consulta.doc) ?? null;
  const porResponder = casos.filter(({ propuesta }) => propuesta?.decide).length;
  const mensaje = mensajeDeFalla(consulta.falla);
  // El servidor vuelve a comprobar este permiso al recibir la observación.
  const puedeObservar = !deEjemplo && puede(sesion.quien, "observar_caso");
  const contratistaDe = new Map(guardados.map(({ id, contratista }) => [id, contratista]));
  const ver = (caso: string, doc?: string) => `/casos?caso=${caso}${doc ? `&doc=${doc}` : ""}`;

  // En pantallas angostas el documento va justo debajo de su caso, no al final de la lista.
  const panelDelDocumento =
    documento && abierto ? (
            <aside aria-label="Lo que dejó redactado el agente" className="min-w-0 @4xl:sticky @4xl:top-6 @4xl:self-start">
              <div className="flex flex-col rounded-bloque border border-borde bg-superficie p-3 @xl:p-4 @4xl:max-h-[calc(100dvh-3rem)]">
                <div className="flex items-center justify-between gap-4 px-1">
                  <h2 className="text-16 font-medium">
                    Lo que dejé redactado{" "}
                    {abierto.documentos.length > 1 && (
                      <span className="text-13 font-normal text-texto-tenue tabular-nums">{abierto.documentos.length}</span>
                    )}
                  </h2>
                  <Link
                    href={ver(abierto.id)}
                    scroll={false}
                    className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-2 text-13 text-texto-suave hover:text-texto"
                  >
                    Cerrar
                  </Link>
                </div>
                <div className="mt-1">
                  <Pildoras
                    rotulo="Documentos redactados"
                    forma="archivo"
                    activa={documento.id}
                    opciones={abierto.documentos.map(({ id, nombre }) => ({ clave: id, href: ver(abierto.id, id), nombre, nota: "Borrador" }))}
                  />
                </div>
                <p className="mt-2 px-1 text-13 text-texto-suave">Borrador redactado por el agente. Todavía no está firmado.</p>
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
        estado={`${casos.length} casos abiertos, ${porResponder === 1 ? "1 espera" : `${porResponder} esperan`} tu respuesta. El agente se hace cargo de cada uno: dice qué hizo y qué propone. Tú decides.`}
      >
        {obras.map((obra) => (
          <form key={obra.id} action={pedirParte.bind(null, obra.id)}>
            <button type="submit" className={boton("secundario")}>
              {obras.length === 1 ? "Pedir el parte ahora" : `Pedir el parte de ${obra.nombre}`}
            </button>
          </form>
        ))}
      </Encabezado>

      {recienCerrado && !mensaje && (
        <Aviso tono="bien" className="mt-6">
          <span className="font-medium">Listo: {recienCerrado.titulo}.</span> {recienCerrado.cierre ?? "El caso quedó cerrado."}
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
      {deEjemplo && (
        <Aviso className={mensaje || consulta.parte === "pedido" || consulta.desvinculacion === "pedida" ? "mt-3" : "mt-6"}>
          Estos casos son de ejemplo, para ver la forma de la tarjeta: la obra todavía no tiene casos guardados. Los botones
          de estas tarjetas no hacen nada.
        </Aviso>
      )}

      {abierto && (
        <div className={cx(deEjemplo || mensaje || consulta.parte === "pedido" || consulta.desvinculacion === "pedida" ? "mt-4" : "mt-6", documento && "grid gap-4 @4xl:grid-cols-[minmax(0,1fr)_minmax(0,30rem)]")}>
          <div className="grid min-w-0 content-start gap-3">
            {casos.map((caso) =>
              caso.id === abierto.id ? (
                <Fragment key={caso.id}>
                <TarjetaDeCaso
                  caso={caso}
                  verDocumento={(doc) => ver(caso.id, doc)}
                  // Los casos de ejemplo no existen en la base: sus botones quedan apagados.
                  decidir={deEjemplo ? undefined : { aprobar: aprobarCaso.bind(null, caso.id), rechazar: rechazarCaso.bind(null, caso.id) }}
                  observar={
                    puedeObservar
                      ? { enviar: observar.bind(null, caso.id), para: contratistaDe.get(caso.id) ?? "el contratista" }
                      : undefined
                  }
                />
                {documento && <div className="@4xl:hidden">{panelDelDocumento}</div>}
                </Fragment>
              ) : (
                <FilaDeCaso key={caso.id} caso={caso} href={ver(caso.id)} />
              ),
            )}
          </div>

          {documento && <div className="hidden @4xl:block">{panelDelDocumento}</div>}
        </div>
      )}

      <LoQueHaceSolo sesion={sesion} consulta={consulta} />
    </Marco>
  );
}
