import { BotonDeEnvio } from "@/app/_ui/BotonDeEnvio";
import Link from "next/link";
import { areaDeTexto, boton, cx, enlace, rotulo } from "@/app/_ui/estilos";
import { momentoCorto } from "@/app/_ui/formato";
import { Marco } from "@/app/_ui/Marco";
import { Aviso } from "@/app/_ui/Pagina";
import { carpetaDelTrabajador, CONSENTIMIENTOS, mensajeDeFalla } from "@/lib/carpeta";
import { textoDe } from "@/app/legajo/[id]/datos";
import { db } from "@/lib/db";
import { alcance } from "@/lib/permisos";
import { exigirTrabajador } from "@/lib/sesion";
import { aceptar, firmar, firmarEnPapel, objetarDocumento } from "../acciones";

export default async function Firmar({ searchParams }: PageProps<"/trabajador/firmar">) {
  const sesion = await exigirTrabajador();
  const ver = alcance(sesion.quien);
  const carpeta = await carpetaDelTrabajador(ver);
  if (!carpeta) return null;
  const mensaje = mensajeDeFalla((await searchParams).falla);
  const acepto = Boolean(carpeta.aceptado.firma_electronica);
  const consentimiento = CONSENTIMIENTOS.firma_electronica;
  // El documento se lee en esta misma página: nadie firma algo que no tuvo a la vista.
  const documentos = await db.documento.findMany({
    where: { AND: [{ id: { in: carpeta.porFirmar.map((p) => p.documentoId) } }, ver.documentos] },
  });
  const textos = new Map(await Promise.all(documentos.map(async (d) => [d.id, await textoDe(d)] as const)));
  const firmados = carpeta.papeles.filter((p) => p.firmadoEn);

  return (
    <Marco sesion={sesion}>
      <Link href="/trabajador" className={`${enlace} inline-block py-2.5`}>
        Volver a mi carpeta
      </Link>
      <h1 className="mt-4 text-28 font-medium">Firmar</h1>
      {mensaje && (
        <Aviso tono="mal" className="mt-5">
          {mensaje}
        </Aviso>
      )}
      {carpeta.porFirmar.length === 0 ? (
        firmados.length > 0 ? (
          <p role="status" className="mt-5 flex gap-3 rounded-bloque bg-bien-suave px-4 py-4">
            <span aria-hidden className="mt-[0.45em] size-2 shrink-0 rounded-full bg-bien" />
            <span>
              <span className="block text-16 font-medium">Listo, firmaste todo</span>
              <span className="block text-15 text-texto-suave">Tu empleador ya lo sabe y el agente revisa tu carpeta.</span>
            </span>
          </p>
        ) : (
          <p className="mt-4 text-16 text-texto-suave">No tienes documentos por firmar.</p>
        )
      ) : (
        <ul className="mt-5 space-y-4">
          {carpeta.porFirmar.map((papel) => {
            const texto = textos.get(papel.documentoId);
            return (
              <li key={papel.documentoId} className="overflow-hidden rounded-bloque border border-borde bg-superficie">
                <div className="px-4 pt-4">
                  <h2 className="text-19 font-medium text-balance">{papel.nombre}</h2>
                  <p className="mt-1 text-15 text-texto-suave">
                    {papel.firmoElEmpleador ? `${carpeta.empleador} ya lo firmó. Falta tu firma.` : `Te lo envió ${carpeta.empleador}.`}
                  </p>
                </div>
                {texto ? (
                  <div
                    tabIndex={0}
                    role="region"
                    aria-label={`Texto de ${papel.nombre}`}
                    className="mx-4 mt-3 max-h-[42dvh] overflow-y-auto rounded-fila border border-borde bg-papel px-4 py-4 font-papel text-15 leading-[1.65] whitespace-pre-wrap"
                  >
                    {texto}
                  </div>
                ) : (
                  <Link href={`/trabajador/documento/${papel.documentoId}?de=firmar`} className={cx(boton("secundario"), "mx-4 mt-3")}>
                    Leer el documento
                  </Link>
                )}
                <div className="px-4 pt-4 pb-2">
                  {acepto ? (
                    <form action={firmar.bind(null, papel.documentoId)}>
                      <BotonDeEnvio className={cx(boton("principal"), "min-h-12 w-full text-16")}>Firmar</BotonDeEnvio>
                    </form>
                  ) : (
                    <>
                      <p className="text-16 font-medium">¿Quieres firmar desde tu teléfono?</p>
                      <p className="mt-1 text-15 text-texto-suave">No es obligatorio: también puedes firmar en papel.</p>
                      <form action={aceptar.bind(null, "firma_electronica", "firmar")} className="mt-3">
                        <BotonDeEnvio className={cx(boton("principal"), "min-h-12 w-full text-16")}>{consentimiento.aceptar}</BotonDeEnvio>
                      </form>
                      {carpeta.solicitud && carpeta.solicitud.modalidadFirma !== "papel" && (
                        <form action={firmarEnPapel} className="mt-2">
                          <button className={cx(boton("secundario"), "min-h-12 w-full")}>Prefiero firmar en papel</button>
                        </form>
                      )}
                      <details className="mt-1">
                        <summary className={`cursor-pointer py-2.5 ${enlace}`}>Qué significa aceptar</summary>
                        {consentimiento.parrafos.map((parrafo) => (
                          <p key={parrafo} className="mb-2 text-15">
                            {parrafo}
                          </p>
                        ))}
                      </details>
                    </>
                  )}
                  <details>
                    <summary className={`cursor-pointer py-2.5 ${enlace}`}>No estoy de acuerdo con este documento</summary>
                    <form action={objetarDocumento.bind(null, papel.documentoId)} className="mt-2 pb-3">
                      <label className={rotulo}>
                        Cuéntale a tu empleador qué no está bien
                        <textarea name="comentario" required minLength={5} rows={3} className={areaDeTexto} />
                      </label>
                      <button className={`${boton("secundario")} mt-2`}>Avisarle sin firmar</button>
                    </form>
                  </details>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {firmados.length > 0 && (
        <>
          <h2 className="mt-9 text-19 font-medium">Ya firmados</h2>
          <ul className="mt-2 border-t border-borde">
            {firmados.map((papel) => (
              <li key={papel.documentoId} className="border-b border-borde py-3">
                <Link href={`/trabajador/documento/${papel.documentoId}?de=firmar`} className={`text-16 ${enlace}`}>
                  {papel.nombre}
                </Link>
                <p className="text-15 text-texto-suave">
                  Firmado {momentoCorto(papel.firmadoEn!)}.
                  {papel.copiaEnviadaA ? ` Copia a ${papel.copiaEnviadaA}.` : ""}
                </p>
              </li>
            ))}
          </ul>
        </>
      )}
      <p className="mt-8 text-13 text-texto-tenue">
        En esta demostración la firma y el envío de la copia al correo son simulados.
      </p>
    </Marco>
  );
}
