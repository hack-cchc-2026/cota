import { randomUUID } from "node:crypto";
import Link from "next/link";
import { notFound } from "next/navigation";
import { archivo, boton, campo, cx, enlace, rotulo } from "@/app/_ui/estilos";
import { conMayuscula, rutConPuntos } from "@/app/_ui/formato";
import { Marco } from "@/app/_ui/Marco";
import { Aviso, Encabezado, Vacio } from "@/app/_ui/Pagina";
import { db } from "@/lib/db";
import { FALLAS, FORMATOS_ACEPTADOS, type Falla } from "@/lib/documentos";
import { alcance } from "@/lib/permisos";
import { PAPELES_EXIGIDOS } from "@/lib/reglas";
import { exigirUsuario } from "@/lib/sesion";
import { enviarDocumentos, invitarTrabajador, responderSolicitud } from "./acciones";

const opcional = <span className="font-normal text-texto-tenue"> (si tiene)</span>;

export default async function CargarTrabajador({ searchParams }: PageProps<"/contratista/cargar">) {
  const sesion = await exigirUsuario("contratista");
  const ver = alcance(sesion.quien);
  const { asignacion: asignacionId, falla, invitado } = await searchParams;

  const asignacion =
    typeof asignacionId === "string"
      ? await db.asignacion.findFirst({
          where: { AND: [{ id: asignacionId }, ver.asignaciones] },
          include: { trabajador: true, contratoMarco: { include: { obra: true } } },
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
  const faena = (contrato: { faena: string | null }) => (contrato.faena ? conMayuscula(contrato.faena) : "Faena sin leer todavía");

  return (
    <Marco sesion={sesion}>
      <Encabezado
        volver={
          asignacion
            ? { href: `/legajo/${asignacion.id}`, nombre: asignacion.trabajador.nombre }
            : { href: "/contratista", nombre: "Mi gente" }
        }
        titulo={asignacion ? `Agregar documentos de ${asignacion.trabajador.nombre}` : "Cargar trabajador"}
        estado={
          asignacion
            ? `${faena(asignacion.contratoMarco)} en ${asignacion.contratoMarco.obra.nombre}. El agente vuelve a revisar el legajo completo con lo que subas.`
            : "Sube su contrato y sus papeles, escaneados o en foto. El agente los revisa contra el contrato marco y deja su veredicto."
        }
      />
      {mensaje && (
        <Aviso tono="mal" className="mt-7">
          {mensaje}
        </Aviso>
      )}

      {!asignacion && contratos.length === 0 ? (
        <div className="mt-7">
          <Vacio>Para cargar un trabajador necesitas un contrato marco con una constructora. Todavía no tienes ninguno.</Vacio>
        </div>
      ) : (
        <form action={enviarDocumentos} className="mt-7 max-w-xl space-y-7">
          <input type="hidden" name="envio" value={randomUUID()} />
          {asignacion ? (
            <input type="hidden" name="asignacionId" value={asignacion.id} />
          ) : (
            <fieldset className="space-y-5">
              <legend className="text-16 font-medium">El trabajador</legend>
              <label className={rotulo}>
                Contrato marco
                <select name="contratoMarcoId" className={campo} required>
                  {contratos.map((contrato) => (
                    <option key={contrato.id} value={contrato.id}>
                      {contrato.obra.nombre}, {faena(contrato).toLowerCase()}
                    </option>
                  ))}
                </select>
              </label>
              <div className="grid gap-5 @lg:grid-cols-2">
                <label className={rotulo}>
                  Nombre completo
                  <input name="nombre" className={campo} required autoComplete="off" />
                </label>
                <label className={rotulo}>
                  RUT
                  <input name="rut" className={campo} required placeholder="12.345.678-5" autoComplete="off" />
                </label>
              </div>
            </fieldset>
          )}

          <fieldset className="space-y-5">
            <legend className="text-16 font-medium">{asignacion ? "Documentos nuevos" : "Sus documentos"}</legend>
            <p className="-mt-3 text-texto-suave">PDF o foto JPG, PNG o WebP. Hasta 10 MB por archivo.</p>
            <label className={rotulo}>
              Contrato de trabajo
              <input type="file" name="contrato" accept={FORMATOS_ACEPTADOS} required={!asignacion} className={archivo} />
            </label>
            <label className={rotulo}>
              Anexos{opcional}
              <input type="file" name="anexo" accept={FORMATOS_ACEPTADOS} multiple className={archivo} />
            </label>
            {PAPELES_EXIGIDOS.map((papel, indice) => (
              <label key={papel.nombre} className={rotulo}>
                {papel.nombre}
                <input type="file" name={`papel-${indice}`} accept={FORMATOS_ACEPTADOS} className={archivo} />
              </label>
            ))}
          </fieldset>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
            <button className={boton("principal")}>Enviar a revisión</button>
            <Link href={asignacion ? `/legajo/${asignacion.id}` : "/contratista"} className={boton("fantasma")}>
              Cancelar
            </Link>
          </div>
          <p className="max-w-[72ch] text-13 text-texto-suave">
            El ingreso a la obra lo aprueba una persona de la constructora, no el agente.
          </p>
        </form>
      )}

      {!asignacion && contratos.length > 0 && (
        <section className="mt-12 max-w-xl border-t border-borde pt-7">
          <h2 className="text-19 font-medium">O invítalo por enlace</h2>
          <p className="mt-1 max-w-[72ch] text-texto-suave">
            Si todavía no tienes sus papeles, anota su nombre. Se crea un enlace personal para que complete sus datos y
            firme desde su teléfono, sin crear una cuenta. Si no tiene teléfono, abre tú el enlace con él presente.
          </p>
          <form action={invitarTrabajador} className="mt-5 space-y-5">
            {contratos.length > 1 ? (
              <label className={rotulo}>
                Contrato marco
                <select name="contratoMarcoId" className={campo} required>
                  {contratos.map((contrato) => (
                    <option key={contrato.id} value={contrato.id}>
                      {contrato.obra.nombre}, {faena(contrato)}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <input type="hidden" name="contratoMarcoId" value={contratos[0]!.id} />
            )}
            <label className={rotulo}>
              Nombre completo
              <input name="nombre" required maxLength={120} className={campo} />
            </label>
            <label className={rotulo}>
              Teléfono{opcional}
              <input name="telefono" type="tel" maxLength={30} className={campo} />
            </label>
            <button className={boton("secundario")}>Crear su enlace</button>
          </form>

          {porResponder.length > 0 && (
            <>
              <h3 className="mt-8 font-medium">Solicitudes por responder</h3>
              <ul className="mt-2 border-t border-borde">
                {porResponder.map(({ id, trabajador }) => (
                  <li key={id} className="border-b border-borde py-3">
                    <p className="font-medium">{trabajador.nombre}</p>
                    <p className="text-15 text-texto-suave">
                      {[trabajador.rut && `RUT ${rutConPuntos(trabajador.rut)}`, trabajador.telefono, trabajador.email]
                        .filter(Boolean)
                        .join(", ")}
                    </p>
                    <div className="mt-2 flex flex-wrap items-start gap-3">
                      <form action={responderSolicitud.bind(null, id, "aceptada")}>
                        <button className={boton("principal", "chico")}>Aceptar la solicitud</button>
                      </form>
                      <details>
                        <summary className={cx(enlace, "cursor-pointer")}>No sigue</summary>
                        <form action={responderSolicitud.bind(null, id, "rechazada")} className="mt-2 max-w-md">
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
              </ul>
              <p className="mt-2 text-13 text-texto-suave">
                Aceptar la solicitud no deja entrar a nadie a la obra: después cargas su contrato y el agente lo revisa.
              </p>
            </>
          )}
          {porContratar.length > 0 && (
            <>
              <h3 className="mt-8 font-medium">Aceptados, falta cargar su contrato</h3>
              <ul className="mt-2 border-t border-borde">
                {porContratar.map(({ id, trabajador }) => {
                  const datos = trabajador.datosContratacion;
                  return (
                    <li key={id} className="border-b border-borde py-3">
                      <p className="font-medium">{trabajador.nombre}</p>
                      <p className="text-15 text-texto-suave">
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
                      <Link href={`/contratista/cargar?asignacion=${id}`} className={cx(enlace, "mt-1 inline-block")}>
                        Cargar su contrato
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
          {invitados.length > 0 && (
            <>
              <h3 className="mt-8 font-medium">Invitados que todavía no responden</h3>
              <ul className="mt-2 border-t border-borde">
                {invitados.map(({ id, trabajador }) => (
                  <li key={id} className="border-b border-borde py-3">
                    <p className={id === invitado ? "font-medium" : undefined}>{trabajador.nombre}</p>
                    <p className="break-all text-15 text-texto-suave">Su enlace: /t/{trabajador.enlace}</p>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-13 text-texto-suave">
                En esta demostración el enlace no se manda por mensaje: cópialo después de la dirección de la plataforma y
                pásaselo tú.
              </p>
            </>
          )}
        </section>
      )}
    </Marco>
  );
}
