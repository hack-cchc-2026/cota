import { randomUUID } from "node:crypto";
import { CalendarRange, Link2, MapPin, PaintRoller, PenLine } from "lucide-react";
import { BotonDeEnvio } from "@/app/_ui/BotonDeEnvio";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Copiar } from "@/app/_ui/Copiar";
import { boton, campo, cx, enlace, rotulo } from "@/app/_ui/estilos";
import { conMayuscula, fechaCorta, haceDias, rutConPuntos } from "@/app/_ui/formato";
import { Marco } from "@/app/_ui/Marco";
import { Aviso, Encabezado, Vacio } from "@/app/_ui/Pagina";
import { Plegable } from "@/app/_ui/Plegable";
import { Tarjeta } from "@/app/_ui/Tarjeta";
import { documentosPedidos, FilasDeDocumentos, FORMATOS } from "@/app/legajo/[id]/Subir";
import { db } from "@/lib/db";
import { FALLAS, type Falla } from "@/lib/documentos";
import { alcance } from "@/lib/permisos";
import { exigirUsuario } from "@/lib/sesion";
import { enviarDocumentos, invitarTrabajador, responderSolicitud } from "./acciones";

// Lo que pasa con un trabajador desde que se cargan sus documentos hasta que entra a la obra.
const PASOS = [
  ["Subes su contrato y sus papeles", "Escaneados o en foto. Puedes agregar lo que falte después."],
  ["El agente los revisa", "Los compara con el contrato marco y te dice qué corregir, con la cita del documento."],
  ["La constructora aprueba el ingreso", "Lo decide una persona, no el agente. Recién ahí puede entrar a la obra."],
] as const;

export default async function CargarTrabajador({ searchParams }: PageProps<"/contratista/cargar">) {
  const sesion = await exigirUsuario("contratista");
  const ver = alcance(sesion.quien);
  const { asignacion: asignacionId, falla, invitado } = await searchParams;

  const asignacion =
    typeof asignacionId === "string"
      ? await db.asignacion.findFirst({
          where: { AND: [{ id: asignacionId }, ver.asignaciones] },
          include: {
            trabajador: true,
            contratoMarco: { include: { obra: true } },
            documentos: { where: ver.documentos },
          },
        })
      : null;
  if (asignacionId && !asignacion) notFound();
  const contratos = await db.contratoMarco.findMany({
    where: ver.contratosMarco,
    orderBy: { creadoEn: "asc" },
    include: { obra: true },
  });
  const mensaje = typeof falla === "string" && falla in FALLAS ? FALLAS[falla as Falla] : null;
  // Los invitados por enlace: los que todavía no mandan sus datos (con su enlace para volver a
  // pasárselo), los que ya los mandaron y esperan respuesta, y los aceptados sin contrato cargado.
  const conSolicitud = asignacion
    ? []
    : await db.asignacion.findMany({
        where: {
          AND: [
            ver.asignaciones,
            {
              OR: [
                { solicitud: { estado: { in: ["invitada", "enviada"] } } },
                { solicitud: { estado: "aceptada" }, documentos: { none: { origen: "subido" } } },
              ],
            },
          ],
        },
        orderBy: { creadaEn: "desc" },
        include: { trabajador: { include: { datosContratacion: true } }, solicitud: true },
      });
  const invitados = conSolicitud.filter((a) => a.solicitud?.estado === "invitada");
  const porResponder = conSolicitud.filter((a) => a.solicitud?.estado === "enviada");
  const porContratar = conSolicitud.filter((a) => a.solicitud?.estado === "aceptada");
  const recien = invitados.find(({ id }) => id === invitado);
  const faena = (contrato: { faena: string | null }) => (contrato.faena ? conMayuscula(contrato.faena) : "Faena sin leer todavía");
  const pedidos = documentosPedidos(asignacion?.documentos ?? [], asignacion?.id ?? null);
  // Lo que el agente compara: con un trabajador elegido, su contrato marco; si no, todos los del contratista.
  const marcos = asignacion ? [asignacion.contratoMarco] : contratos;

  if (!asignacion && contratos.length === 0) {
    return (
      <Marco sesion={sesion}>
        <Encabezado volver={{ href: "/trabajadores", nombre: "Mi gente" }} titulo="Cargar trabajador" />
        <div className="mt-7">
          <Vacio>Para cargar un trabajador necesitas un contrato marco con una constructora. Todavía no tienes ninguno.</Vacio>
        </div>
      </Marco>
    );
  }

  return (
    <Marco sesion={sesion} lienzo>
      <Encabezado
        volver={
          asignacion
            ? { href: `/legajo/${asignacion.id}`, nombre: asignacion.trabajador.nombre }
            : { href: "/trabajadores", nombre: "Mi gente" }
        }
        titulo={asignacion ? `Documentos de ${asignacion.trabajador.nombre}` : "Cargar trabajador"}
        estado={
          asignacion
            ? `${faena(asignacion.contratoMarco)} en ${asignacion.contratoMarco.obra.nombre}.`
            : "Sube su contrato y sus papeles. El agente los revisa y te dice si puede entrar o qué falta."
        }
      >
        {!asignacion && (
          <Link href="/contratista/carpeta" className={boton("secundario")}>
            Cargar una carpeta completa
          </Link>
        )}
      </Encabezado>
      {mensaje && (
        <Aviso tono="mal" className="mt-6">
          {mensaje}
        </Aviso>
      )}

      {recien && (
        <section className="relative mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 overflow-hidden rounded-bloque border border-borde bg-superficie px-5 py-4 before:absolute before:inset-y-0 before:left-0 before:w-[3px] before:bg-bien">
          <div className="min-w-0">
            <h2 className="text-19 font-medium">Enlace creado para {recien.trabajador.nombre}</h2>
            <p className="mt-0.5 text-texto-suave">
              Cópialo y pásaselo: con él completa sus datos y firma desde su teléfono, sin crear una cuenta.
            </p>
          </div>
          <Copiar ruta={`/t/${recien.trabajador.enlace}`} />
        </section>
      )}

      {(porResponder.length > 0 || porContratar.length > 0) && (
        <div className="mt-6">
          <Tarjeta
            id="solicitudes"
            titulo="Invitados que ya respondieron"
            punto="bg-ojo"
            cuenta={porResponder.length + porContratar.length}
            detalle="Aceptar una solicitud no deja entrar a nadie a la obra: después cargas su contrato y el agente lo revisa."
          >
            <ul>
              {porResponder.map(({ id, trabajador }) => (
                <li key={id} className="grid gap-x-6 gap-y-3 border-b border-borde py-3.5 last:border-b-0 @3xl:grid-cols-[minmax(0,1fr)_auto] @3xl:items-start">
                  <div className="min-w-0">
                    <p className="font-medium">{trabajador.nombre}</p>
                    <p className="text-15 text-texto-suave">
                      Mandó su solicitud y espera tu respuesta.{" "}
                      {[trabajador.rut && `RUT ${rutConPuntos(trabajador.rut)}`, trabajador.telefono, trabajador.email]
                        .filter(Boolean)
                        .join(", ")}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-start gap-3">
                    <form action={responderSolicitud.bind(null, id, "aceptada")}>
                      <BotonDeEnvio className={boton("principal", "chico")}>Aceptar la solicitud</BotonDeEnvio>
                    </form>
                    <details className="min-w-0">
                      <summary className={cx(enlace, "flex min-h-9 cursor-pointer list-none items-center text-15 [&::-webkit-details-marker]:hidden")}>
                        No sigue
                      </summary>
                      <form action={responderSolicitud.bind(null, id, "rechazada")} className="mt-2 w-72 max-w-full">
                        <label className={rotulo}>
                          Por qué no sigue
                          <input name="motivo" required minLength={10} className={campo} />
                        </label>
                        <button className={cx(boton("secundario", "chico"), "mt-2")}>Rechazar la solicitud</button>
                      </form>
                    </details>
                  </div>
                </li>
              ))}
              {porContratar.map(({ id, trabajador }) => {
                const datos = trabajador.datosContratacion;
                return (
                  <li key={id} className="grid gap-x-6 gap-y-3 border-b border-borde py-3.5 last:border-b-0 @3xl:grid-cols-[minmax(0,1fr)_auto] @3xl:items-center">
                    <div className="min-w-0">
                      <p className="font-medium">{trabajador.nombre}</p>
                      <p className="text-15 text-texto-suave">
                        Solicitud aceptada: falta cargar su contrato.{" "}
                        {datos
                          ? [
                              datos.afp && `AFP ${datos.afp}`,
                              datos.salud,
                              datos.banco && [datos.banco, datos.tipoCuenta, datos.numeroCuenta].filter(Boolean).join(" "),
                            ]
                              .filter(Boolean)
                              .join(", ")
                          : "Todavía no completa sus datos para el contrato."}
                      </p>
                    </div>
                    <Link href={`/contratista/cargar?asignacion=${id}`} className={boton("secundario", "chico")}>
                      Cargar su contrato
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Tarjeta>
        </div>
      )}

      <div className="mt-4 grid items-start gap-4 @5xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <div className="grid min-w-0 gap-4">
        <form action={enviarDocumentos} className="grid min-w-0 gap-4">
          <input type="hidden" name="envio" value={randomUUID()} />
          {asignacion ? (
            <input type="hidden" name="asignacionId" value={asignacion.id} />
          ) : (
            <Tarjeta id="trabajador" titulo="El trabajador">
              <div className="grid gap-5 pb-3 @2xl:grid-cols-2">
                <label className={rotulo}>
                  Nombre completo
                  <input name="nombre" className={campo} required autoComplete="off" />
                </label>
                <label className={rotulo}>
                  RUT
                  <input name="rut" className={campo} required placeholder="12.345.678-5" autoComplete="off" />
                </label>
                {contratos.length > 1 ? (
                  <label className={`${rotulo} @2xl:col-span-2`}>
                    Obra y faena
                    <select name="contratoMarcoId" className={campo} required>
                      {contratos.map((contrato) => (
                        <option key={contrato.id} value={contrato.id}>
                          {contrato.obra.nombre}, {faena(contrato).toLowerCase()}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : (
                  <input type="hidden" name="contratoMarcoId" value={contratos[0]!.id} />
                )}
              </div>
            </Tarjeta>
          )}

          <Tarjeta
            id="documentos"
            titulo="Sus documentos"
            detalle={
              asignacion
                ? pedidos.faltan === 0
                  ? "No falta ninguno. Sube uno solo si cambió."
                  : `${pedidos.faltan === 1 ? "Falta 1 documento" : `Faltan ${pedidos.faltan} documentos`}. Lo que ya está cargado aparece en verde.`
                : "El contrato de trabajo es obligatorio. Los papeles de ingreso los puedes subir ahora o después."
            }
          >
            <div className="space-y-5 pt-1 pb-3">
              <FilasDeDocumentos pedidos={pedidos} />
              <p className="text-13 text-texto-suave">{FORMATOS}</p>
            </div>
          </Tarjeta>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-3">
            <BotonDeEnvio className={boton("principal", "grande")}>Enviar a revisión</BotonDeEnvio>
            <Link href={asignacion ? `/legajo/${asignacion.id}` : "/trabajadores"} className={boton("fantasma", "grande")}>
              Cancelar
            </Link>
          </div>
        </form>

        {!asignacion && (
          <Plegable
            icono={Link2}
            titulo="Invitar por enlace"
            resumen={
              invitados.length > 0
                ? `${invitados.length === 1 ? "1 invitado todavía no responde" : `${invitados.length} invitados todavía no responden`}.`
                : "Si todavía no tienes sus papeles."
            }
            abierto={Boolean(recien)}
          >
            <p className="pb-3 text-15 text-texto-suave">
              Con su enlace completa sus datos y firma desde su teléfono, sin crear una cuenta. Si no tiene teléfono, abre tú el
              enlace con él presente.
            </p>
            <form action={invitarTrabajador} className="grid items-end gap-x-5 gap-y-4 pt-1 pb-3 @2xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_auto]">
              <label className={rotulo}>
                Nombre completo
                <input name="nombre" required maxLength={120} className={campo} autoComplete="off" />
              </label>
              <label className={rotulo}>
                Teléfono <span className="font-normal text-texto-tenue">(si tiene)</span>
                <input name="telefono" type="tel" maxLength={30} className={campo} autoComplete="off" />
              </label>
              {contratos.length > 1 ? (
                <label className={`${rotulo} @2xl:col-span-2 @2xl:row-start-2`}>
                  Obra y faena
                  <select name="contratoMarcoId" className={campo} required>
                    {contratos.map((contrato) => (
                      <option key={contrato.id} value={contrato.id}>
                        {contrato.obra.nombre}, {faena(contrato).toLowerCase()}
                      </option>
                    ))}
                  </select>
                </label>
              ) : (
                <input type="hidden" name="contratoMarcoId" value={contratos[0]!.id} />
              )}
              <button className={boton("secundario")}>Crear su enlace</button>
            </form>

            {invitados.length > 0 && (
              <div className="border-t border-borde pt-3 pb-2">
                <h3 className="text-13 font-medium text-texto-suave">Invitados que todavía no responden</h3>
                <ul>
                  {invitados.map(({ id, trabajador, creadaEn }) => (
                    <li
                      key={id}
                      className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-borde py-3 last:border-b-0"
                    >
                      <div className="min-w-0">
                        <Link href={`/legajo/${id}`} className={cx("font-medium hover:underline", id === invitado && "text-primario")}>
                          {trabajador.nombre}
                        </Link>
                        <p className="text-13 break-all text-texto-suave">
                          {conMayuscula(haceDias(creadaEn))}. /t/{trabajador.enlace}
                        </p>
                      </div>
                      <Copiar ruta={`/t/${trabajador.enlace}`} />
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-13 text-texto-suave">
                  En esta demostración el enlace no se manda por mensaje: cópialo y pásaselo tú.
                </p>
              </div>
            )}
          </Plegable>
        )}
        </div>

        <div className="grid min-w-0 gap-4">
          {marcos.map((contrato) => (
            <Plegable key={contrato.id} titulo="Lo que el agente va a revisar" resumen="Lugar, faena, fechas y firmas.">
              <ul className="pb-2">
                {(
                  [
                    [MapPin, "Lugar de trabajo", contrato.obra.direccion ? `${contrato.obra.nombre}, ${contrato.obra.direccion}` : contrato.obra.nombre],
                    [PaintRoller, "Faena", faena(contrato)],
                    [
                      CalendarRange,
                      "Fechas",
                      contrato.fechaInicio && contrato.fechaTermino
                        ? `Dentro del plazo del contrato marco: del ${fechaCorta(contrato.fechaInicio)} al ${fechaCorta(contrato.fechaTermino)}`
                        : "Dentro del plazo del contrato marco",
                    ],
                    [PenLine, "Firmas", "La del trabajador y la de tu empresa"],
                  ] as const
                ).map(([Icono, nombre, valor]) => (
                  <li key={nombre} className="flex gap-3 border-b border-borde py-3 last:border-b-0">
                    <Icono aria-hidden size={18} strokeWidth={1.75} className="mt-0.5 shrink-0 text-texto-tenue" />
                    <span className="min-w-0">
                      <span className="block text-13 text-texto-suave">{nombre}</span>
                      <span className="block font-medium">{valor}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <p className="pb-3 text-15 text-texto-suave">Si el contrato de trabajo no calza con esto, no puede entrar.</p>
            </Plegable>
          ))}

          <Plegable titulo="Qué pasa después" resumen="El agente revisa y la constructora aprueba.">
            <ol className="pb-2">
              {PASOS.map(([paso, detalle], indice) => (
                <li key={paso} className="flex gap-3 border-b border-borde py-3 last:border-b-0">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-hundido text-13 font-medium tabular-nums">
                    {indice + 1}
                  </span>
                  <span className="min-w-0">
                    <span className="block font-medium">{paso}</span>
                    <span className="block text-15 text-texto-suave">{detalle}</span>
                  </span>
                </li>
              ))}
            </ol>
          </Plegable>
        </div>
      </div>
    </Marco>
  );
}
